// Pruebas de la validación de JWT_SECRET.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getJwtSecretProblems } from '../config/jwtSecret.js';

const backendDir = fileURLToPath(new URL('..', import.meta.url));
const SECURE = randomBytes(48).toString('hex');

describe('getJwtSecretProblems', () => {
  test('acepta un secreto aleatorio largo', () => {
    assert.deepEqual(getJwtSecretProblems(SECURE), []);
  });

  const insecure = {
    'el valor de .env.example': 'cambia_esto_por_una_cadena_larga_y_aleatoria',
    'un secreto corto': 'a1b2c3d4e5f6g7h8',
    'un secreto común': 'secret',
    'un secreto repetitivo de 40 caracteres': 'abababababababababababababababababababab',
    'un placeholder largo en inglés': 'please_change_me_to_something_random_1234567890',
    'un valor con espacios al final': `${SECURE} `,
    'un valor vacío': '',
    'undefined': undefined,
  };

  for (const [name, secret] of Object.entries(insecure)) {
    test(`rechaza ${name}`, () => {
      assert.ok(getJwtSecretProblems(secret).length > 0);
    });
  }
});

describe('arranque del backend (config/env.js)', () => {
  const loadEnv = (jwtSecret) =>
    spawnSync(process.execPath, ['--input-type=module', '-e', "await import('./config/env.js'); console.log('OK');"], {
      cwd: backendDir,
      env: { ...process.env, MONGODB_URI: 'mongodb://127.0.0.1:27017/x', JWT_SECRET: jwtSecret },
      encoding: 'utf8',
    });

  test('termina con código 1 si se usa el secreto de ejemplo', () => {
    const result = loadEnv('cambia_esto_por_una_cadena_larga_y_aleatoria');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /JWT_SECRET no es seguro/);
    assert.doesNotMatch(result.stdout, /OK/);
  });

  test('termina con código 1 si el secreto es corto', () => {
    const result = loadEnv('corto123');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /al menos 32 caracteres/);
  });

  test('arranca normalmente con un secreto seguro', () => {
    const result = loadEnv(SECURE);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /OK/);
  });
});
