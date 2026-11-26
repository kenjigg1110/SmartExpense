// Pruebas: no se permiten movimientos con fecha futura.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { validateTransaction } from '../utils/validators.js';
import { latestAllowedDate, toDateOnly } from '../utils/dates.js';

const base = { description: 'Despensa', amount: 500, type: 'gasto', category: 'Alimentación' };
const at = (iso) => new Date(iso);

function dateError(body, now) {
  try {
    validateTransaction(body, now);
    return null;
  } catch (err) {
    return err.details?.date ?? null;
  }
}

describe('latestAllowedDate', () => {
  test('es el "hoy" de UTC+14', () => {
    assert.equal(toDateOnly(latestAllowedDate(at('2026-11-26T09:00:00Z'))), '2026-11-26');
    assert.equal(toDateOnly(latestAllowedDate(at('2026-11-26T10:00:00Z'))), '2026-11-27');
  });
});

describe('validateTransaction - fechas', () => {
  // 26-nov-2026 15:00 en México (UTC-6) = 21:00 UTC
  const now = at('2026-11-26T21:00:00Z');

  test('acepta la fecha de hoy', () => {
    assert.equal(dateError({ ...base, date: '2026-11-26' }, now), null);
  });

  test('acepta fechas pasadas', () => {
    assert.equal(dateError({ ...base, date: '2025-01-15' }, now), null);
  });

  test('rechaza fechas claramente futuras', () => {
    assert.equal(dateError({ ...base, date: '2026-12-25' }, now), 'La fecha no puede ser futura.');
    assert.equal(dateError({ ...base, date: '2026-11-28' }, now), 'La fecha no puede ser futura.');
  });

  test('rechaza ingresos futuros también', () => {
    const income = { ...base, type: 'ingreso', category: 'Salario', date: '2027-01-01' };
    assert.equal(dateError(income, now), 'La fecha no puede ser futura.');
  });

  test('no rechaza el "hoy" de un usuario en zona adelantada (Tokio, UTC+9)', () => {
    // 27-nov 01:00 en Tokio = 26-nov 16:00 UTC
    assert.equal(dateError({ ...base, date: '2026-11-27' }, at('2026-11-26T16:00:00Z')), null);
  });

  test('sigue validando el formato', () => {
    assert.match(dateError({ ...base, date: '26/11/2026' }, now), /formato/);
  });

  test('devuelve la fecha normalizada a medianoche UTC', () => {
    const data = validateTransaction({ ...base, date: '2026-11-20' }, now);
    assert.equal(data.date.toISOString(), '2026-11-20T00:00:00.000Z');
  });
});
