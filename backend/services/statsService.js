// Todos los cálculos financieros viven aquí (en el backend).
// Lo usan el dashboard, la lista de movimientos y el análisis con IA.
import { Transaction } from '../models/Transaction.js';
import { startOfMonthUTC } from '../utils/dates.js';

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Totales de ingresos, gastos, balance y % gastado para un filtro dado. */
export async function getTotals(match) {
  const rows = await Transaction.aggregate([
    { $match: match },
    { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);

  const income = rows.find((r) => r._id === 'ingreso');
  const expense = rows.find((r) => r._id === 'gasto');
  const totalIncome = round2(income?.total ?? 0);
  const totalExpenses = round2(expense?.total ?? 0);

  return {
    income: totalIncome,
    expenses: totalExpenses,
    balance: round2(totalIncome - totalExpenses),
    // null cuando no hay ingresos (no se puede dividir entre 0)
    expenseRatio: totalIncome > 0 ? round2((totalExpenses / totalIncome) * 100) : null,
    incomeCount: income?.count ?? 0,
    expenseCount: expense?.count ?? 0,
  };
}

/** Gastos agrupados por categoría, de mayor a menor, con su porcentaje. */
export async function getExpensesByCategory(match) {
  const rows = await Transaction.aggregate([
    { $match: { ...match, type: 'gasto' } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);

  const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);
  return rows.map((r) => ({
    category: r._id,
    total: round2(r.total),
    count: r.count,
    percentage: grandTotal > 0 ? round2((r.total / grandTotal) * 100) : 0,
  }));
}

/** Ingresos y gastos por mes para los últimos `months` meses que terminan en endMonthStart. */
export async function getMonthlyTrend(userId, endMonthStart, months = 6) {
  const year = endMonthStart.getUTCFullYear();
  const month = endMonthStart.getUTCMonth();
  const start = startOfMonthUTC(year, month - (months - 1));
  const end = startOfMonthUTC(year, month + 1);

  const rows = await Transaction.aggregate([
    { $match: { user: userId, date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: { y: { $year: '$date' }, m: { $month: '$date' }, type: '$type' },
        total: { $sum: '$amount' },
      },
    },
  ]);

  const result = [];
  for (let i = 0; i < months; i += 1) {
    const d = startOfMonthUTC(start.getUTCFullYear(), start.getUTCMonth() + i);
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const find = (type) =>
      rows.find((r) => r._id.y === y && r._id.m === m && r._id.type === type)?.total ?? 0;
    result.push({
      month: `${y}-${String(m).padStart(2, '0')}`,
      income: round2(find('ingreso')),
      expenses: round2(find('gasto')),
    });
  }
  return result;
}
