// Pruebas del rate limiting en /api/auth/login y /api/auth/register.
// Usa la app real de Express; las peticiones tienen datos inválidos, así que
// fallan en la validación (400) antes de llegar a MongoDB.
import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:27017/smartexpense-test';
process.env.JWT_SECRET = 'f3a9c1e7b2d84a6f9e0c5b7a1d3e8f2c4b6a9d0e1f7c3b5a';

const { default: app } = await import('../app.js');
const { loginLimiter, registerLimiter } = await import('../middleware/rateLimit.js');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/auth`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

beforeEach(() => {
  loginLimiter.reset();
  registerLimiter.reset();
});

const post = (path, body = {}) =>
  fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('rate limiting de autenticación', () => {
  test('login: permite 10 intentos fallidos y bloquea el 11.º con 429', async () => {
    for (let i = 1; i <= 10; i += 1) {
      const res = await post('/login', {});
      assert.equal(res.status, 400, `intento ${i} debería llegar al validador`);
      assert.equal(res.headers.get('ratelimit-remaining'), String(10 - i));
    }
    const blocked = await post('/login', {});
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get('retry-after')) > 0);
    const body = await blocked.json();
    assert.match(body.message, /Demasiados intentos de inicio de sesión/);
  });

  test('registro: permite 5 intentos y bloquea el 6.º con 429', async () => {
    for (let i = 1; i <= 5; i += 1) {
      const res = await post('/register', {});
      assert.equal(res.status, 400);
    }
    const blocked = await post('/register', {});
    assert.equal(blocked.status, 429);
    assert.match((await blocked.json()).message, /registro/);
  });

  test('los límites de login y registro son independientes', async () => {
    for (let i = 0; i < 5; i += 1) await post('/register', {});
    assert.equal((await post('/register', {})).status, 429);
    assert.equal((await post('/login', {})).status, 400);
  });

  test('otras rutas no se ven afectadas', async () => {
    for (let i = 0; i < 11; i += 1) await post('/login', {});
    const res = await fetch(`${baseUrl.replace('/auth', '')}/health`);
    assert.equal(res.status, 200);
  });
});

describe('createRateLimiter con skipSuccessfulRequests', () => {
  test('las respuestas exitosas no consumen intentos', async () => {
    const { createRateLimiter } = await import('../middleware/rateLimit.js');
    const express = (await import('express')).default;
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2, skipSuccessfulRequests: true, message: 'Bloqueado.' });
    const mini = express();
    mini.get('/ok', limiter, (_req, res) => res.json({ ok: true }));
    mini.get('/fail', limiter, (_req, res) => res.status(401).json({}));
    mini.use((err, _req, res, _next) => res.status(err.statusCode || 500).json({ message: err.message }));

    const s = mini.listen(0);
    await new Promise((r) => s.once('listening', r));
    const url = `http://127.0.0.1:${s.address().port}`;
    try {
      for (let i = 0; i < 5; i += 1) assert.equal((await fetch(`${url}/ok`)).status, 200);
      assert.equal((await fetch(`${url}/fail`)).status, 401);
      assert.equal((await fetch(`${url}/fail`)).status, 401);
      assert.equal((await fetch(`${url}/fail`)).status, 429);
    } finally {
      s.closeAllConnections();
      s.close();
    }
  });
});
