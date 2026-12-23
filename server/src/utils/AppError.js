/**
 * Application error with an HTTP status code.
 * Services throw AppError for expected failures (validation, permissions, conflicts).
 * The central error middleware turns it into the standard { error: { message } } response.
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

module.exports = AppError;
