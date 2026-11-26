// Reglas para decidir si JWT_SECRET es suficientemente seguro.
// Se usa en config/env.js: si hay problemas, el backend NO arranca.

export const MIN_JWT_SECRET_LENGTH = 32;
const MIN_UNIQUE_CHARS = 10;

// Valor de backend/.env.example y otros secretos de ejemplo muy comunes.
const KNOWN_INSECURE_SECRETS = new Set([
  'cambia_esto_por_una_cadena_larga_y_aleatoria',
  'secret',
  'secreto',
  'jwt_secret',
  'jwtsecret',
  'changeme',
  'your_jwt_secret',
  'supersecret',
  'mysecret',
]);

// Fragmentos que delatan un valor de ejemplo copiado sin cambiar.
const PLACEHOLDER_PATTERNS = [
  /cambia[_\s-]?esto/i,
  /change[_\s-]?me/i,
  /change[_\s-]?this/i,
  /your[_\s-]?(jwt[_\s-]?)?secret/i,
  /tu[_\s-]?secreto/i,
  /cadena[_\s-]?larga/i,
  /placeholder/i,
  /example|ejemplo/i,
];

/**
 * Devuelve la lista de problemas del secreto (vacía si es seguro).
 * @param {string | undefined} secret
 * @returns {string[]}
 */
export function getJwtSecretProblems(secret) {
  if (typeof secret !== 'string' || secret.length === 0) {
    return ['JWT_SECRET no está definido.'];
  }

  const problems = [];
  const normalized = secret.trim().toLowerCase();

  if (secret !== secret.trim()) {
    problems.push('JWT_SECRET tiene espacios al inicio o al final.');
  }
  if (KNOWN_INSECURE_SECRETS.has(normalized) || PLACEHOLDER_PATTERNS.some((re) => re.test(secret))) {
    problems.push('JWT_SECRET es un valor de ejemplo (p. ej. el de .env.example). Genera uno propio.');
  }
  if (secret.length < MIN_JWT_SECRET_LENGTH) {
    problems.push(`JWT_SECRET debe tener al menos ${MIN_JWT_SECRET_LENGTH} caracteres (tiene ${secret.length}).`);
  }
  if (new Set(secret).size < MIN_UNIQUE_CHARS) {
    problems.push('JWT_SECRET es demasiado repetitivo (pocos caracteres distintos). Usa una cadena aleatoria.');
  }

  return problems;
}
