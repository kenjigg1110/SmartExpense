import { api } from './api';

export const dashboardService = {
  /** month: "AAAA-MM" */
  getSummary: (month) => api.get('/dashboard/summary', { month }),
};
