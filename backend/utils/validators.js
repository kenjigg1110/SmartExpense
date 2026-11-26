// Validación y limpieza de los datos que llegan en las peticiones.
// Cada función devuelve los datos limpios o lanza un ApiError 400
// con un objeto { campo: mensaje } para mostrar en el formulario.
import { ApiError } from './ApiError.js';
import { latestAllowedDate, parseDateOnly } from './dates.js';
import { TRANSACTION_TYPES, isValidCategory } from '../constants/categories.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_AMOUNT = 100_000_000;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

function throwIfErrors(errors) {
  if (Object.keys(errors).length > 0) {
    throw ApiError.badRequest('Revisa los datos enviados.', errors);
  }
}

function validateName(name, errors) {
  if (name.length < 2 || name.length > 60) {
    errors.name = 'El nombre debe tener entre 2 y 60 caracteres.';
  }
}

export function validateRegister(body = {}) {
  const errors = {};
  const name = text(body.name);
  const email = text(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  validateName(name, errors);
  if (!EMAIL_RE.test(email) || email.length > 120) errors.email = 'Correo electrónico no válido.';
  // bcrypt solo considera los primeros 72 bytes, por eso el límite superior.
  if (password.length < 8 || password.length > 72) {
    errors.password = 'La contraseña debe tener entre 8 y 72 caracteres.';
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'La contraseña debe incluir al menos una letra y un número.';
  }

  throwIfErrors(errors);
  return { name, email, password };
}

export function validateLogin(body = {}) {
  const errors = {};
  const email = text(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) errors.email = 'El correo es obligatorio.';
  if (!password) errors.password = 'La contraseña es obligatoria.';

  throwIfErrors(errors);
  return { email, password };
}

export function validateProfileUpdate(body = {}) {
  const errors = {};
  const name = text(body.name);
  validateName(name, errors);
  throwIfErrors(errors);
  return { name };
}

export function validateTransaction(body = {}, now = new Date()) {
  const errors = {};
  const description = text(body.description);
  const type = text(body.type);
  const category = text(body.category);
  const amount = typeof body.amount === 'string' ? Number(body.amount) : body.amount;
  const date = parseDateOnly(body.date);

  if (description.length < 2 || description.length > 120) {
    errors.description = 'La descripción debe tener entre 2 y 120 caracteres.';
  }
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    errors.amount = 'La cantidad debe ser un número mayor a 0.';
  }
  if (!TRANSACTION_TYPES.includes(type)) {
    errors.type = 'El tipo debe ser "ingreso" o "gasto".';
  } else if (!isValidCategory(type, category)) {
    errors.category = `Selecciona una categoría válida para un ${type}.`;
  }
  if (!date) {
    errors.date = 'Fecha no válida (formato AAAA-MM-DD).';
  } else if (date > latestAllowedDate(now)) {
    errors.date = 'La fecha no puede ser futura.';
  }

  throwIfErrors(errors);
  return {
    description,
    amount: Math.round(amount * 100) / 100,
    type,
    category,
    date,
  };
}

/**
 * Convierte los filtros del query string en un filtro de MongoDB.
 * Siempre incluye el usuario para que nadie vea datos ajenos.
 */
export function buildTransactionFilter(userId, query = {}) {
  const filter = { user: userId };
  const type = text(query.type);
  const category = text(query.category);

  if (TRANSACTION_TYPES.includes(type)) filter.type = type;
  if (category) filter.category = category;

  const start = parseDateOnly(text(query.startDate));
  const end = parseDateOnly(text(query.endDate));
  if (start || end) {
    filter.date = {};
    if (start) filter.date.$gte = start;
    if (end) filter.date.$lte = end; // las fechas se guardan a las 00:00 UTC, así se incluye el día final
  }
  return filter;
}

export function parsePagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}
