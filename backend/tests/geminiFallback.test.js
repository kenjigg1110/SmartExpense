// Pruebas del respaldo de modelo de Gemini (503 -> modelo alternativo).
// Usa un cliente simulado: no se hace ninguna llamada real a la API ni se usa la API Key real.
import { afterEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:27017/smartexpense-test';
process.env.JWT_SECRET = 'f3a9c1e7b2d84a6f9e0c5b7a1d3e8f2c4b6a9d0e1f7c3b5a';
process.env.GEMINI_API_KEY = 'clave-falsa-solo-para-pruebas';
process.env.GEMINI_MODEL = 'modelo-principal';
process.env.GEMINI_FALLBACK_MODEL = 'modelo-respaldo';

const gemini = await import('../services/geminiService.js');
const { classify } = await import('../controllers/aiController.js');
const { env } = await import('../config/env.js');

/** Error con la misma forma que el ApiError del SDK @google/genai. */
function apiError(status, message) {
  const err = new Error(message);
  err.name = 'ApiError';
  err.status = status;
  return err;
}

/** Cliente simulado: responde según el modelo pedido y registra las llamadas. */
function fakeClient(handlers) {
  const calls = [];
  return {
    calls,
    models: {
      async generateContent(req) {
        calls.push(req.model);
        const handler = handlers[req.model];
        if (!handler) throw new Error(`modelo no esperado: ${req.model}`);
        return handler(req);
      },
    },
  };
}

const ok = (obj) => () => ({ text: JSON.stringify(obj) });
const fail = (status, msg) => () => {
  throw apiError(status, msg);
};
const UNAVAILABLE = '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}';

const silenceWarn = (t) => t.mock.method(console, 'warn', () => {});

afterEach(() => gemini.setGeminiClientForTests(null));

describe('respaldo de modelo de Gemini', () => {
  test('usa el modelo principal si responde bien (sin reintento)', async () => {
    const client = fakeClient({ 'modelo-principal': ok({ category: 'Alimentación' }) });
    gemini.setGeminiClientForTests(client);

    assert.equal(await gemini.classifyExpense('tacos'), 'Alimentación');
    assert.deepEqual(client.calls, ['modelo-principal']);
  });

  test('si el principal devuelve 503, reintenta con el modelo de respaldo', async (t) => {
    const warn = silenceWarn(t);
    const analysis = { summary: 'ok', topCategories: [], habits: [], reducibleExpenses: [], recommendations: [], savingTips: [] };
    const client = fakeClient({
      'modelo-principal': fail(503, UNAVAILABLE),
      'modelo-respaldo': ok(analysis),
    });
    gemini.setGeminiClientForTests(client);

    assert.deepEqual(await gemini.analyzeFinances({ moneda: 'MXN' }), analysis);
    assert.deepEqual(client.calls, ['modelo-principal', 'modelo-respaldo']);

    // El aviso no debe incluir la API Key.
    const logged = warn.mock.calls.map((c) => c.arguments.join(' ')).join('\n');
    assert.ok(!logged.includes(process.env.GEMINI_API_KEY));
  });

  test('el respaldo también funciona para la clasificación de gastos', async (t) => {
    silenceWarn(t);
    const client = fakeClient({
      'modelo-principal': fail(503, UNAVAILABLE),
      'modelo-respaldo': ok({ category: 'Transporte' }),
    });
    gemini.setGeminiClientForTests(client);

    assert.equal(await gemini.classifyExpense('gasolina'), 'Transporte');
    assert.deepEqual(client.calls, ['modelo-principal', 'modelo-respaldo']);
  });

  test('errores distintos de 503 NO activan el respaldo', async () => {
    const client = fakeClient({
      'modelo-principal': fail(400, 'API key not valid'),
      'modelo-respaldo': ok({ category: 'Alimentación' }),
    });
    gemini.setGeminiClientForTests(client);

    await assert.rejects(gemini.classifyExpense('tacos'), /API key not valid/);
    assert.deepEqual(client.calls, ['modelo-principal']);
  });

  test('si ambos modelos fallan, se propaga el error del respaldo', async (t) => {
    silenceWarn(t);
    const client = fakeClient({
      'modelo-principal': fail(503, UNAVAILABLE),
      'modelo-respaldo': fail(503, 'respaldo saturado'),
    });
    gemini.setGeminiClientForTests(client);

    await assert.rejects(gemini.classifyExpense('tacos'), /respaldo saturado/);
    assert.deepEqual(client.calls, ['modelo-principal', 'modelo-respaldo']);
  });

  test('sin modelo de respaldo configurado no hay reintento', async (t) => {
    t.mock.property(env, 'geminiFallbackModel', '');
    const client = fakeClient({ 'modelo-principal': fail(503, UNAVAILABLE) });
    gemini.setGeminiClientForTests(client);

    await assert.rejects(gemini.classifyExpense('tacos'), /UNAVAILABLE/);
    assert.deepEqual(client.calls, ['modelo-principal']);
  });

  test('las reglas locales siguen funcionando si ambos modelos fallan', async (t) => {
    silenceWarn(t);
    gemini.setGeminiClientForTests(
      fakeClient({
        'modelo-principal': fail(503, UNAVAILABLE),
        'modelo-respaldo': fail(503, UNAVAILABLE),
      })
    );

    let body;
    await classify({ body: { description: 'Uber al trabajo' } }, { json: (b) => (body = b) });
    assert.equal(body.source, 'reglas');
    assert.equal(typeof body.category, 'string');
  });
});

describe('respaldo de modelo de Gemini por timeout', () => {
  const CLASSIFY_TIMEOUT_MS = 10_000;
  const ANALYSIS_TIMEOUT_MS = 45_000;
  // Simula un modelo saturado que nunca responde.
  const hang = () => new Promise(() => {});
  // Deja correr las promesas pendientes (setImmediate no está simulado).
  const flush = () => new Promise((resolve) => setImmediate(resolve));

  test('clasificación: si el principal excede 10 s, usa el modelo de respaldo', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const warn = silenceWarn(t);
    const client = fakeClient({
      'modelo-principal': hang,
      'modelo-respaldo': ok({ category: 'Transporte' }),
    });
    gemini.setGeminiClientForTests(client);

    const pending = gemini.classifyExpense('gasolina');
    t.mock.timers.tick(CLASSIFY_TIMEOUT_MS);

    assert.equal(await pending, 'Transporte');
    assert.deepEqual(client.calls, ['modelo-principal', 'modelo-respaldo']);
    assert.match(warn.mock.calls[0].arguments.join(' '), /sin respuesta a tiempo/);
  });

  test('análisis: si el principal excede 45 s, usa el modelo de respaldo', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    silenceWarn(t);
    const analysis = { summary: 'ok', topCategories: [], habits: [], reducibleExpenses: [], recommendations: [], savingTips: [] };
    const client = fakeClient({ 'modelo-principal': hang, 'modelo-respaldo': ok(analysis) });
    gemini.setGeminiClientForTests(client);

    const pending = gemini.analyzeFinances({ moneda: 'MXN' });
    t.mock.timers.tick(ANALYSIS_TIMEOUT_MS - 1);
    await flush();
    assert.deepEqual(client.calls, ['modelo-principal'], 'antes de los 45 s no debe reintentar');

    t.mock.timers.tick(1);
    assert.deepEqual(await pending, analysis);
    assert.deepEqual(client.calls, ['modelo-principal', 'modelo-respaldo']);
  });

  test('si el respaldo también excede el tiempo, se propaga el error de timeout', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    silenceWarn(t);
    const client = fakeClient({ 'modelo-principal': hang, 'modelo-respaldo': hang });
    gemini.setGeminiClientForTests(client);

    const pending = gemini.classifyExpense('tacos');
    t.mock.timers.tick(CLASSIFY_TIMEOUT_MS);
    await flush();
    t.mock.timers.tick(CLASSIFY_TIMEOUT_MS);

    await assert.rejects(pending, gemini.GeminiTimeoutError);
    assert.deepEqual(client.calls, ['modelo-principal', 'modelo-respaldo']);
  });

  test('sin modelo de respaldo configurado, el timeout no reintenta', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    t.mock.property(env, 'geminiFallbackModel', '');
    const client = fakeClient({ 'modelo-principal': hang });
    gemini.setGeminiClientForTests(client);

    const pending = gemini.classifyExpense('tacos');
    t.mock.timers.tick(CLASSIFY_TIMEOUT_MS);

    await assert.rejects(pending, /no respondió en 10s/);
    assert.deepEqual(client.calls, ['modelo-principal']);
  });

  test('las reglas locales siguen funcionando si ambos modelos exceden el tiempo', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    silenceWarn(t);
    gemini.setGeminiClientForTests(fakeClient({ 'modelo-principal': hang, 'modelo-respaldo': hang }));

    let body;
    const pending = classify({ body: { description: 'Uber al trabajo' } }, { json: (b) => (body = b) });
    t.mock.timers.tick(CLASSIFY_TIMEOUT_MS);
    await flush();
    t.mock.timers.tick(CLASSIFY_TIMEOUT_MS);
    await pending;

    assert.equal(body.source, 'reglas');
    assert.equal(typeof body.category, 'string');
  });
});

describe('isModelUnavailableError', () => {
  test('detecta 503 por status, code o mensaje', () => {
    assert.equal(gemini.isModelUnavailableError(apiError(503, 'x')), true);
    assert.equal(gemini.isModelUnavailableError({ code: 503 }), true);
    assert.equal(gemini.isModelUnavailableError(new Error(UNAVAILABLE)), true);
  });

  test('detecta el timeout del modelo', () => {
    assert.equal(gemini.isModelUnavailableError(new gemini.GeminiTimeoutError(10_000)), true);
  });

  test('no confunde otros errores', () => {
    assert.equal(gemini.isModelUnavailableError(apiError(429, 'RESOURCE_EXHAUSTED')), false);
    assert.equal(gemini.isModelUnavailableError(apiError(400, 'bad request')), false);
    assert.equal(gemini.isModelUnavailableError(new Error('fetch failed')), false);
    assert.equal(gemini.isModelUnavailableError(null), false);
  });
});
