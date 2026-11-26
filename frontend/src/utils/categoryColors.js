// Color fijo por categoría para que las gráficas y etiquetas sean consistentes.
const COLORS = {
  Alimentación: '#16a34a',
  Transporte: '#0ea5e9',
  Entretenimiento: '#a855f7',
  Servicios: '#f59e0b',
  Educación: '#6366f1',
  Salud: '#ef4444',
  Compras: '#ec4899',
  Otros: '#64748b',
  Salario: '#0f766e',
  Beca: '#2563eb',
  Freelance: '#7c3aed',
  Ventas: '#ca8a04',
  Regalos: '#db2777',
};

export const categoryColor = (category) => COLORS[category] || '#64748b';
