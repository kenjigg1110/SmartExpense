import { api } from './api';

let categoriesPromise = null;

export const transactionService = {
  list: (filters = {}) => api.get('/transactions', filters),
  get: (id) => api.get(`/transactions/${id}`).then((r) => r.transaction),
  create: (data) => api.post('/transactions', data).then((r) => r.transaction),
  update: (id, data) => api.put(`/transactions/${id}`, data).then((r) => r.transaction),
  remove: (id) => api.delete(`/transactions/${id}`),

  /** { ingreso: [...], gasto: [...] } — se pide una sola vez y se reutiliza. */
  getCategories() {
    if (!categoriesPromise) {
      categoriesPromise = api.get('/transactions/categories').then((r) => r.categories);
      categoriesPromise.catch(() => {
        categoriesPromise = null; // permite reintentar si falló
      });
    }
    return categoriesPromise;
  },
};
