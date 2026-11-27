// Carga y valida las variables de entorno en un solo lugar.
// El resto del código importa "env" en lugar de leer process.env directamente.
import 'dotenv/config';
import { getJwtSecretProblems } from './jwtSecret.js';

const REQUIRED = ['MONGODB_URI', 'JWT_SECRET'];
const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(
    `[ERROR] Faltan variables de entorno: ${missing.join(', ')}.\n` +
      '   Copia backend/.env.example como backend/.env y completa los valores.'
  );
  process.exit(1);
}

// Un JWT_SECRET débil o de ejemplo permitiría falsificar sesiones: no se arranca.
const jwtSecretProblems = getJwtSecretProblems(process.env.JWT_SECRET);
if (jwtSecretProblems.length > 0) {
  console.error(
    '[ERROR] JWT_SECRET no es seguro:\n' +
      jwtSecretProblems.map((p) => `   - ${p}`).join('\n') +
      '\n   Genera uno con:  node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"' +
      '\n   y colócalo en backend/.env (en Render, en las variables de entorno del servicio).'
  );
  process.exit(1);
}

/**
 * TRUST_PROXY: cuántos proxies hay delante del backend (Render = 1).
 * Vacío, "false" o "0" -> no se confía en proxies (desarrollo local).
 */
function parseTrustProxy(value) {
  const raw = (value || '').trim().toLowerCase();
  if (!raw || raw === 'false' || raw === '0') return false;
  if (raw === 'true') return true;
  if (/^\d+$/.test(raw)) return Number(raw);
  return value.trim(); // p. ej. "loopback" o una lista de IPs
}

/**
 * GEMINI_FALLBACK_MODEL: modelo alternativo usado solo si el principal responde 503.
 * Vacío -> gemini-3.5-flash-lite. "none", "false" o "0" -> sin reintento.
 */
function parseFallbackModel(value) {
  const raw = (value || '').trim();
  if (!raw) return 'gemini-3.5-flash-lite';
  if (['none', 'false', '0'].includes(raw.toLowerCase())) return '';
  return raw;
}

export const env = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim().replace(/\/$/, ''))
    .filter(Boolean),
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  geminiFallbackModel: parseFallbackModel(process.env.GEMINI_FALLBACK_MODEL),
};
