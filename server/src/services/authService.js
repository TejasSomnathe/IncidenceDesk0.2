const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/token');
const { requireString, requireEmail, requirePassword } = require('../utils/validators');

function saltRounds() {
  const parsed = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10);
  return Number.isFinite(parsed) ? parsed : 12;
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Register a new user. The role is ALWAYS "engineer"; any role in the request is ignored.
 */
async function registerUser({ name, email, password }) {
  const cleanName = requireString(name, 'Name', { min: 2, max: 80 });
  const cleanEmail = requireEmail(email);
  const cleanPassword = requirePassword(password);

  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(cleanPassword, saltRounds());

  try {
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      role: 'engineer',
    });
    return publicUser(user);
  } catch (err) {
    // Handles the race where two registrations with the same email arrive together.
    if (err && err.code === 11000) {
      throw new AppError('An account with this email already exists', 409);
    }
    throw err;
  }
}

/**
 * Verify credentials and return the public user plus a signed JWT.
 */
async function loginUser({ email, password }) {
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  // Same message for unknown email and wrong password so we do not reveal which accounts exist.
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken(user);
  return { user: publicUser(user), token };
}

async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return publicUser(user);
}

module.exports = { registerUser, loginUser, getCurrentUser, publicUser };
