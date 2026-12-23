const jwt = require('jsonwebtoken');

/**
 * Sign a JWT for a user. The subject is the user's database id.
 * The role is included for convenience, but the auth middleware always reads
 * the current role from the database, so a stale token cannot keep old permissions.
 */
function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined');
  }
  return jwt.sign({ sub: user._id.toString(), role: user.role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = { signToken, verifyToken };
