const AppError = require('../utils/AppError');

/**
 * Allow the request only when req.user.role is in the allowed list.
 * Must run after the protect middleware.
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    return next();
  };
}

module.exports = { authorize };
