// Utilidades de fechas.
// Convención del proyecto: las fechas de las transacciones se guardan como
// medianoche UTC del día elegido ("2026-11-05" -> 2026-11-05T00:00:00.000Z).
// Así un movimiento nunca "cambia de día" por la zona horaria.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** "AAAA-MM-DD" -> Date (UTC) o null si no es válida. */
export function parseDateOnly(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

/** Date -> "AAAA-MM-DD" */
export function toDateOnly(date) {
  return date.toISOString().slice(0, 10);
}

// La zona horaria más adelantada del planeta es UTC+14 (Kiribati).
const MAX_UTC_OFFSET_MS = 14 * 60 * 60 * 1000;

/**
 * Última fecha ("AAAA-MM-DD" a medianoche UTC) que puede tener un movimiento.
 * El servidor no conoce la zona horaria del usuario, así que se toma el "hoy"
 * de la zona más adelantada: nunca se rechaza el día actual de nadie y aun así
 * se bloquean las fechas futuras. El frontend valida de forma estricta con la
 * fecha local del usuario.
 */
export function latestAllowedDate(now = new Date()) {
  return parseDateOnly(toDateOnly(new Date(now.getTime() + MAX_UTC_OFFSET_MS)));
}

/** Primer día (UTC) del mes indicado. monthIndex es 0-11 y puede desbordarse. */
export function startOfMonthUTC(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex, 1));
}

/**
 * Mes "actual" del usuario. El cliente envía su mes local ("AAAA-MM") para que
 * el servidor (en UTC) no se adelante o atrase un mes cerca del cambio de mes.
 * Como la diferencia por zona horaria es como máximo de un mes, solo se acepta
 * un valor a ±1 mes del mes UTC; si no llega o no es válido, se usa el mes UTC.
 * @returns {Date} primer día (UTC) del mes actual del usuario.
 */
export function resolveCurrentMonthStart(clientMonth, now = new Date()) {
  const utcMonthStart = startOfMonthUTC(now.getUTCFullYear(), now.getUTCMonth());
  const match = typeof clientMonth === 'string' ? clientMonth.match(MONTH_RE) : null;
  if (!match) return utcMonthStart;

  const clientStart = startOfMonthUTC(Number(match[1]), Number(match[2]) - 1);
  const diff =
    (clientStart.getUTCFullYear() - utcMonthStart.getUTCFullYear()) * 12 +
    (clientStart.getUTCMonth() - utcMonthStart.getUTCMonth());
  return Math.abs(diff) <= 1 ? clientStart : utcMonthStart;
}

/**
 * "AAAA-MM" -> { month, start, end } donde [start, end) cubre el mes.
 * Si no se envía o es inválido, usa el mes actual.
 */
export function parseMonth(value) {
  const match = typeof value === 'string' ? value.match(MONTH_RE) : null;
  const now = new Date();
  const year = match ? Number(match[1]) : now.getUTCFullYear();
  const monthIndex = match ? Number(match[2]) - 1 : now.getUTCMonth();
  const start = startOfMonthUTC(year, monthIndex);
  const end = startOfMonthUTC(year, monthIndex + 1);
  return { month: toDateOnly(start).slice(0, 7), start, end };
}
