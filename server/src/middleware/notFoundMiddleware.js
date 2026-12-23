const AppError = require('../utils/AppError');

/** Any route that did not match reaches here and becomes a 404. */
function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

module.exports = notFound;
