import { Transaction } from '../models/Transaction.js';
import { CATEGORIES_BY_TYPE } from '../constants/categories.js';
import { ApiError } from '../utils/ApiError.js';
import { buildTransactionFilter, parsePagination, validateTransaction } from '../utils/validators.js';
import { getTotals } from '../services/statsService.js';

// Busca un movimiento SOLO entre los del usuario autenticado.
async function findOwnTransaction(req) {
  const transaction = await Transaction.findOne({ _id: req.params.id, user: req.user._id });
  if (!transaction) throw ApiError.notFound('Movimiento no encontrado.');
  return transaction;
}

// GET /api/transactions/categories
export function getCategories(_req, res) {
  res.json({ categories: CATEGORIES_BY_TYPE });
}

// GET /api/transactions?type=&category=&startDate=&endDate=&page=&limit=
export async function listTransactions(req, res) {
  const filter = buildTransactionFilter(req.user._id, req.query);
  const { page, limit, skip } = parsePagination(req.query);

  const [items, total, totals] = await Promise.all([
    Transaction.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit),
    Transaction.countDocuments(filter),
    getTotals(filter),
  ]);

  res.json({
    items,
    totals,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
}

// GET /api/transactions/:id
export async function getTransaction(req, res) {
  res.json({ transaction: await findOwnTransaction(req) });
}

// POST /api/transactions
export async function createTransaction(req, res) {
  const data = validateTransaction(req.body);
  const transaction = await Transaction.create({ ...data, user: req.user._id });
  res.status(201).json({ transaction });
}

// PUT /api/transactions/:id
export async function updateTransaction(req, res) {
  const data = validateTransaction(req.body);
  const transaction = await findOwnTransaction(req);
  transaction.set(data);
  await transaction.save();
  res.json({ transaction });
}

// DELETE /api/transactions/:id
export async function deleteTransaction(req, res) {
  const transaction = await findOwnTransaction(req);
  await transaction.deleteOne();
  res.status(204).end();
}
