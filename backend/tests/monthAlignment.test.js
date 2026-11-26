// Pruebas: el Análisis con IA y el Dashboard usan el mismo mes local.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMonth, resolveCurrentMonthStart, toDateOnly } from '../utils/dates.js';

const at = (iso) => new Date(iso);
const ym = (date) => toDateOnly(date).slice(0, 7);

describe('resolveCurrentMonthStart', () => {
  // 30-nov-2026 20:00 en México (UTC-6) = 1-dic-2026 02:00 UTC
  const mexicoEndOfMonth = at('2026-12-01T02:00:00Z');

  test('usa el mes local del cliente cuando el servidor (UTC) ya cambió de mes', () => {
    assert.equal(ym(resolveCurrentMonthStart('2026-11', mexicoEndOfMonth)), '2026-11');
  });

  test('coincide con el mes que muestra el Dashboard (parseMonth)', () => {
    const dashboard = parseMonth('2026-11');
    const aiStart = resolveCurrentMonthStart('2026-11', mexicoEndOfMonth);
    assert.equal(aiStart.getTime(), dashboard.start.getTime());
  });

  test('acepta el mes siguiente (zona adelantada respecto a UTC)', () => {
    // 1-dic 01:00 en Tokio = 30-nov 16:00 UTC
    assert.equal(ym(resolveCurrentMonthStart('2026-12', at('2026-11-30T16:00:00Z'))), '2026-12');
  });

  test('funciona en el cambio de año', () => {
    // 31-dic-2026 20:00 en México = 1-ene-2027 02:00 UTC
    assert.equal(ym(resolveCurrentMonthStart('2026-12', at('2027-01-01T02:00:00Z'))), '2026-12');
  });

  test('ignora meses a más de ±1 de distancia y usa el mes UTC', () => {
    assert.equal(ym(resolveCurrentMonthStart('2020-01', mexicoEndOfMonth)), '2026-12');
    assert.equal(ym(resolveCurrentMonthStart('2027-03', mexicoEndOfMonth)), '2026-12');
  });

  test('si no se envía mes o es inválido, usa el mes UTC (comportamiento anterior)', () => {
    assert.equal(ym(resolveCurrentMonthStart(undefined, mexicoEndOfMonth)), '2026-12');
    assert.equal(ym(resolveCurrentMonthStart('2026-13', mexicoEndOfMonth)), '2026-12');
    assert.equal(ym(resolveCurrentMonthStart(202611, mexicoEndOfMonth)), '2026-12');
  });
});
