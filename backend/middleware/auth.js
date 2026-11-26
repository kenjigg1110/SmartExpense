import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyToken } from '../utils/token.js';

// Protege rutas privadas: exige "Authorization: Bearer <token>"
// y deja al usuario autenticado en req.user.
export async function protect(req, _res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw ApiError.unauthorized('Debes iniciar sesión para continuar.');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw ApiError.unauthorized('Tu sesión expiró o no es válida. Inicia sesión de nuevo.');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('La cuenta ya no existe.');

  req.user = user;
  next();
}
