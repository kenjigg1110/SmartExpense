// Clasificador de respaldo basado en palabras clave.
// Se usa cuando Gemini no está configurado o falla, para que la
// sugerencia de categoría siga funcionando sin IA.

const KEYWORDS = {
  Alimentación: [
    'comida', 'restaurante', 'mcdonald', 'mcdonalds', 'burger', 'pizza', 'taco', 'tacos', 'torta',
    'super', 'supermercado', 'walmart', 'soriana', 'chedraui', 'oxxo', 'seven', 'cafe', 'starbucks',
    'despensa', 'uber eats', 'didi food', 'rappi', 'mercado', 'fruta', 'pan', 'panaderia',
    'desayuno', 'almuerzo', 'comida corrida', 'cena', 'kfc', 'sushi', 'hamburguesa', 'abarrotes',
  ],
  Transporte: [
    'uber', 'didi', 'taxi', 'gasolina', 'camion', 'metro', 'autobus', 'pasaje', 'estacionamiento',
    'caseta', 'macrobus', 'mi macro', 'tren', 'vuelo', 'avion', 'boleto de autobus', 'mantenimiento auto',
    'llantas', 'bicicleta', 'mibici',
  ],
  Entretenimiento: [
    'cine', 'cinepolis', 'cinemex', 'netflix', 'spotify', 'disney', 'hbo', 'max', 'prime video',
    'concierto', 'videojuego', 'steam', 'xbox', 'playstation', 'nintendo', 'fiesta', 'bar', 'antro',
    'boliche', 'teatro', 'museo', 'futbol', 'partido', 'youtube premium',
  ],
  Servicios: [
    'luz', 'cfe', 'agua', 'siapa', 'internet', 'telefono', 'celular', 'telmex', 'izzi', 'totalplay',
    'megacable', 'renta', 'gas', 'recarga', 'telcel', 'att', 'movistar', 'lavanderia', 'predial',
  ],
  Educación: [
    'colegiatura', 'inscripcion', 'libro', 'libros', 'curso', 'escuela', 'universidad', 'udemy',
    'platzi', 'coursera', 'copias', 'impresiones', 'utiles', 'cuaderno', 'material escolar', 'examen',
  ],
  Salud: [
    'farmacia', 'medicina', 'medicamento', 'doctor', 'medico', 'consulta', 'dentista', 'hospital',
    'laboratorio', 'analisis clinicos', 'gimnasio', 'gym', 'seguro medico', 'optica', 'lentes',
    'psicologo', 'similares', 'guadalajara farmacia',
  ],
  Compras: [
    'ropa', 'zapatos', 'tenis', 'amazon', 'mercado libre', 'liverpool', 'shein', 'coppel', 'suburbia',
    'electronica', 'audifonos', 'celular nuevo', 'laptop', 'regalo', 'perfume', 'mueble', 'home depot',
  ],
};

const normalize = (str) =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // quita acentos
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Precompila las expresiones regulares por palabra completa.
const RULES = Object.entries(KEYWORDS).map(([category, words]) => ({
  category,
  patterns: words.map((w) => ({ weight: w.split(' ').length, re: new RegExp(`\\b${escapeRegex(normalize(w))}\\b`) })),
}));

/** Devuelve la categoría de gasto más probable según palabras clave, o "Otros". */
export function classifyByRules(description) {
  const text = normalize(description || '');
  let best = { category: 'Otros', score: 0 };

  for (const rule of RULES) {
    // Las frases de varias palabras ("uber eats") pesan más que palabras sueltas ("uber").
    const score = rule.patterns.reduce((sum, p) => (p.re.test(text) ? sum + p.weight : sum), 0);
    if (score > best.score) best = { category: rule.category, score };
  }
  return best.category;
}
