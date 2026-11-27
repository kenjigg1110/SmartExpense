import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export function notFound(req, _res, next) {
  next(ApiError.notFound(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
}

// Middleware final: convierte cualquier error en una respuesta JSON uniforme:
// { message: string, details?: { campo: mensaje } }
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = 500;
  let message = 'Ocurrió un error inesperado en el servidor.';
  let details;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Revisa los datos enviados.';
    details = Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 404;
    message = 'Recurso no encontrado.';
  } else if (err?.code === 11000) {
    status = 409;
    message = 'Ya existe un registro con esos datos.';
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'El cuerpo de la petición no es un JSON válido.';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    message = 'La petición es demasiado grande.';
  }

  if (status >= 500) {
    console.error('[ERROR] Error no controlado:', err);
    if (env.nodeEnv !== 'production' && err?.message) message = err.message;
  }

  res.status(status).json(details ? { message, details } : { message });
}
