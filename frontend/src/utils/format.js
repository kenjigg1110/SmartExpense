// Formatos reutilizables (moneda, fechas, meses).
// Las fechas de los movimientos llegan como "AAAA-MM-DD" (día en UTC),
// por eso se formatean con timeZone: 'UTC' para no desfasarse un día.

const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export const formatCurrency = (value) => currency.format(Number(value) || 0);

export function formatDate(isoDate, options = { day: '2-digit', month: 'short', year: 'numeric' }) {
  if (!isoDate) return '';
  return new Date(`${isoDate.slice(0, 10)}T00:00:00Z`).toLocaleDateString('es-MX', { ...options, timeZone: 'UTC' });
}

/** "2026-11" -> "noviembre 2026" */
export function formatMonth(month, style = 'long') {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('es-MX', {
    month: style,
    year: style === 'long' ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
}

const pad = (n) => String(n).padStart(2, '0');

/** Fecha local de hoy en formato "AAAA-MM-DD". */
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Mes local actual en formato "AAAA-MM". */
export const currentMonth = () => todayISO().slice(0, 7);

export const formatPercent = (value) => (value === null || value === undefined ? '—' : `${Number(value).toFixed(1)}%`);
