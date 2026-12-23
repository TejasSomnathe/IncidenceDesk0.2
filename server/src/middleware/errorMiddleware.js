/**
 * Central error handler. Converts known error types to the standard
 * { error: { message } } response with the correct HTTP status.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  let statusCode = 500;
  let message = 'Internal server error';

  if (err && err.name === 'AppError') {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err && err.name === 'ValidationError') {
    // Mongoose schema validation error: report the first field message.
    statusCode = 400;
    const first = Object.values(err.errors || {})[0];
    message = first ? first.message : 'Validation failed';
  } else if (err && err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path || 'request field'}`;
  } else if (err && err.name === 'VersionError') {
    statusCode = 409;
    message = 'The record was changed by another request. Reload and try again.';
  } else if (err && err.name === 'DocumentNotFoundError') {
    statusCode = 404;
    message = 'Resource not found';
  } else if (err && err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with this ${field} already exists`;
  } else if (err && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')) {
    statusCode = 401;
    message = 'Invalid or expired authentication token';
  } else if (err && err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON';
  } else if (err && err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  }

  if (statusCode >= 500) {
    // Log unexpected errors on the server only; never send stack traces to clients.
    console.error('[server error]', err);
  }

  if (res.headersSent) {
    return;
  }

  const body = { error: { message: process.env.NODE_ENV === 'production' && statusCode >= 500 ? 'Internal server error' : message } };
  res.status(statusCode).json(body);
}

module.exports = errorHandler;
