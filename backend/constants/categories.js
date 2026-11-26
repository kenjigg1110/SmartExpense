// Fuente única de verdad para tipos y categorías.
// El frontend las obtiene desde GET /api/transactions/categories.

export const TRANSACTION_TYPES = ['ingreso', 'gasto'];

export const EXPENSE_CATEGORIES = [
  'Alimentación',
  'Transporte',
  'Entretenimiento',
  'Servicios',
  'Educación',
  'Salud',
  'Compras',
  'Otros',
];

export const INCOME_CATEGORIES = ['Salario', 'Beca', 'Freelance', 'Ventas', 'Regalos', 'Otros'];

export const CATEGORIES_BY_TYPE = {
  ingreso: INCOME_CATEGORIES,
  gasto: EXPENSE_CATEGORIES,
};

export function isValidCategory(type, category) {
  return CATEGORIES_BY_TYPE[type]?.includes(category) ?? false;
}
