const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/token');

/**
 * Require a valid Bearer JWT. The user (and current role) is loaded from the database,
 * so permissions always reflect the stored account, not the token payload.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401);
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    throw new AppError('Authentication required', 401);
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Session expired. Please log in again.' : 'Invalid authentication token';
    throw new AppError(message, 401);
  }

  if (!payload || !payload.sub) {
    throw new AppError('Invalid authentication token', 401);
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError('The account for this token no longer exists', 401);
  }

  req.user = user;
  next();
});

module.exports = { protect };
