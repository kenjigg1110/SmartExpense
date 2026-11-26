// Límite de peticiones (rate limiting) sin dependencias externas.
// Ventana fija por IP: cuenta las peticiones de cada IP durante `windowMs`
// y responde 429 cuando se supera `max`.
//
// Nota: el contador vive en memoria del proceso. Es suficiente para una sola
// instancia (como en Render gratuito); con varias instancias habría que usar
// un almacén compartido (p. ej. Redis).
import { ApiError } from '../utils/ApiError.js';

const CLEANUP_INTERVAL_MS = 60 * 1000;

/**
 * @param {object} options
 * @param {number} options.windowMs  Duración de la ventana en milisegundos.
 * @param {number} options.max       Peticiones permitidas por IP en cada ventana.
 * @param {string} options.message   Mensaje que verá el usuario al ser bloqueado.
 * @param {boolean} [options.skipSuccessfulRequests]  Si es true, las respuestas
 *        exitosas (< 400) no cuentan: solo se limitan los intentos fallidos.
 */
export function createRateLimiter({ windowMs, max, message, skipSuccessfulRequests = false }) {
  const hits = new Map(); // ip -> { count, resetAt }

  // Limpia periódicamente las IPs cuya ventana ya expiró para no acumular memoria.
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, CLEANUP_INTERVAL_MS);
  cleanup.unref(); // no impide que el proceso termine

  function rateLimit(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'desconocida';

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Reset', String(retryAfterSeconds));

    if (entry.count >= max) {
      res.setHeader('RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(retryAfterSeconds));
      const minutes = Math.ceil(retryAfterSeconds / 60);
      return next(ApiError.tooManyRequests(`${message} Intenta de nuevo en ${minutes} minuto${minutes === 1 ? '' : 's'}.`));
    }

    entry.count += 1;
    res.setHeader('RateLimit-Remaining', String(max - entry.count));

    if (skipSuccessfulRequests) {
      const currentEntry = entry;
      res.on('finish', () => {
        // Si la petición salió bien, se "devuelve" el intento (solo cuentan los fallos).
        if (res.statusCode < 400 && hits.get(key) === currentEntry && currentEntry.count > 0) {
          currentEntry.count -= 1;
        }
      });
    }

    next();
  }

  // Útil para pruebas.
  rateLimit.reset = () => hits.clear();
  return rateLimit;
}

// Inicio de sesión: 10 intentos FALLIDOS por IP cada 15 minutos.
export const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  message: 'Demasiados intentos de inicio de sesión.',
});

// Registro: 5 cuentas (o intentos) por IP cada hora.
export const registerLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: 'Demasiados intentos de registro desde esta conexión.',
});
