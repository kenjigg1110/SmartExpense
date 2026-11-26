// Error con código HTTP. Lánzalo desde cualquier controlador y el
// middleware errorHandler se encargará de responder al cliente.
export class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }

  static badRequest(message = 'Solicitud inválida.', details) {
    return new ApiError(400, message, details);
  }

  static unauthorized(message = 'No autorizado.') {
    return new ApiError(401, message);
  }

  static notFound(message = 'Recurso no encontrado.') {
    return new ApiError(404, message);
  }

  static conflict(message) {
    return new ApiError(409, message);
  }

  static tooManyRequests(message = 'Demasiadas solicitudes. Intenta de nuevo más tarde.') {
    return new ApiError(429, message);
  }
}
