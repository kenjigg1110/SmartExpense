import { Transaction } from '../models/Transaction.js';
import { parseMonth } from '../utils/dates.js';
import { getExpensesByCategory, getMonthlyTrend, getTotals } from '../services/statsService.js';

// GET /api/dashboard/summary?month=AAAA-MM
export async function getDashboardSummary(req, res) {
  const { month, start, end } = parseMonth(req.query.month);
  const userId = req.user._id;
  const monthMatch = { user: userId, date: { $gte: start, $lt: end } };

  const [totals, byCategory, trend, recent] = await Promise.all([
    getTotals(monthMatch),
    getExpensesByCategory(monthMatch),
    getMonthlyTrend(userId, start, 6),
    Transaction.find({ user: userId }).sort({ date: -1, createdAt: -1 }).limit(6),
  ]);

  res.json({ month, totals, byCategory, trend, recent });
}
