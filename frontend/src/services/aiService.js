import { api } from './api';
import { currentMonth } from '@/utils/format';

export const aiService = {
  /** Sugiere una categoría de gasto -> { category, source: 'ia' | 'reglas' } */
  classify: (description) => api.post('/ai/classify', { description }),
  /**
   * Análisis financiero de los últimos `months` meses (1, 3 o 6).
   * Envía el mes LOCAL del usuario (igual que el Dashboard) para que el servidor,
   * que trabaja en UTC, no tome otro mes cerca del cambio de mes.
   */
  analyze: (months) => api.post('/ai/analysis', { months, month: currentMonth() }),
};
