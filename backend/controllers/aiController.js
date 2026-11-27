import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { resolveCurrentMonthStart, startOfMonthUTC, toDateOnly } from '../utils/dates.js';
import { classifyByRules } from '../services/categoryRules.js';
import { analyzeFinances, classifyExpense, isAiConfigured } from '../services/geminiService.js';
import { getExpensesByCategory, getMonthlyTrend, getTotals, round2 } from '../services/statsService.js';

const ALLOWED_PERIODS = [1, 3, 6];
const MAX_EXPENSES_FOR_AI = 40;

// POST /api/ai/classify   { description }
// Siempre responde una categoría: primero intenta con Gemini y si falla usa reglas locales.
export async function classify(req, res) {
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  if (description.length < 2 || description.length > 120) {
    throw ApiError.badRequest('La descripción debe tener entre 2 y 120 caracteres.');
  }

  if (isAiConfigured()) {
    try {
      const category = await classifyExpense(description);
      return res.json({ category, source: 'ia' });
    } catch (err) {
      console.warn('[AVISO] Clasificación con Gemini falló, se usan reglas locales:', err.message);
    }
  }

  res.json({ category: classifyByRules(description), source: 'reglas' });
}

// POST /api/ai/analysis   { months: 1 | 3 | 6, month?: "AAAA-MM" (mes local del usuario) }
export async function analyze(req, res) {
  const months = ALLOWED_PERIODS.includes(Number(req.body?.months)) ? Number(req.body.months) : 3;
  // Mismo mes de referencia que el Dashboard (mes local del navegador).
  const currentMonthStart = resolveCurrentMonthStart(req.body?.month);
  const year = currentMonthStart.getUTCFullYear();
  const monthIndex = currentMonthStart.getUTCMonth();
  const start = startOfMonthUTC(year, monthIndex - (months - 1));
  const end = startOfMonthUTC(year, monthIndex + 1);
  const userId = req.user._id;
  const match = { user: userId, date: { $gte: start, $lt: end } };

  // 1) Cálculos hechos por el backend (nunca por la IA).
  const [totals, byCategory, trend, expenses] = await Promise.all([
    getTotals(match),
    getExpensesByCategory(match),
    getMonthlyTrend(userId, currentMonthStart, months),
    Transaction.find({ ...match, type: 'gasto' })
      .sort({ amount: -1 })
      .limit(MAX_EXPENSES_FOR_AI)
      .select('description amount category date -_id')
      .lean(),
  ]);

  const period = { months, startDate: toDateOnly(start), endDate: toDateOnly(new Date(end.getTime() - 1)) };
  const stats = { totals, byCategory, trend };
  const baseResponse = { period, stats, aiConfigured: isAiConfigured() };

  if (totals.expenseCount === 0) {
    return res.json({
      ...baseResponse,
      analysis: null,
      message: 'No hay gastos registrados en este periodo. Registra algunos movimientos para obtener un análisis.',
    });
  }

  if (!isAiConfigured()) {
    return res.json({
      ...baseResponse,
      analysis: null,
      message: 'El análisis con IA no está configurado en el servidor (falta GEMINI_API_KEY). Tus estadísticas siguen disponibles.',
    });
  }

  // 2) Resumen anónimo para Gemini: sin nombre, correo ni identificadores.
  const financialSummary = {
    periodo: period,
    moneda: 'MXN',
    totales: {
      ingresos: totals.income,
      gastos: totals.expenses,
      balance: totals.balance,
      porcentajeGastadoDeIngresos: totals.expenseRatio,
    },
    gastosPorCategoria: byCategory.map((c) => ({
      categoria: c.category,
      total: c.total,
      movimientos: c.count,
      porcentaje: c.percentage,
    })),
    tendenciaMensual: trend,
    gastosPrincipales: expenses.map((e) => ({
      descripcion: e.description.slice(0, 60),
      monto: e.amount,
      categoria: e.category,
      fecha: toDateOnly(e.date),
    })),
  };

  try {
    const raw = await analyzeFinances(financialSummary);
    res.json({ ...baseResponse, analysis: normalizeAnalysis(raw, byCategory) });
  } catch (err) {
    console.error('[AVISO] Análisis con Gemini falló:', err.message);
    res.json({
      ...baseResponse,
      analysis: null,
      message: 'El servicio de IA no está disponible en este momento. Intenta de nuevo más tarde; tus estadísticas siguen disponibles.',
    });
  }
}

/**
 * Limpia la respuesta de la IA y le agrega los montos REALES calculados
 * por el backend, para que la IA nunca sea la fuente de las cifras.
 */
function normalizeAnalysis(raw, byCategory) {
  const strings = (arr, max) =>
    (Array.isArray(arr) ? arr : []).filter((s) => typeof s === 'string' && s.trim()).slice(0, max);

  const topCategories = (Array.isArray(raw?.topCategories) ? raw.topCategories : [])
    .map((item) => {
      const stats = byCategory.find((c) => c.category === item?.category);
      if (!stats) return null; // la IA mencionó una categoría sin gastos: se descarta
      return { category: stats.category, total: stats.total, percentage: stats.percentage, comment: String(item.comment || '') };
    })
    .filter(Boolean)
    .slice(0, 3);

  const reducibleExpenses = (Array.isArray(raw?.reducibleExpenses) ? raw.reducibleExpenses : [])
    .filter((item) => item && typeof item.suggestion === 'string')
    .slice(0, 3)
    .map((item) => ({
      category: String(item.category || 'Otros'),
      suggestion: item.suggestion,
      estimatedMonthlySaving: Number.isFinite(item.estimatedMonthlySaving)
        ? Math.max(0, round2(item.estimatedMonthlySaving))
        : null,
    }));

  return {
    summary: typeof raw?.summary === 'string' ? raw.summary : '',
    topCategories,
    habits: strings(raw?.habits, 5),
    reducibleExpenses,
    recommendations: strings(raw?.recommendations, 6),
    savingTips: strings(raw?.savingTips, 6),
  };
}
