const mongoose = require('mongoose');
const AppError = require('./AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_ROLES = Object.freeze(['admin', 'engineer']);
const SEVERITIES = Object.freeze(['SEV1', 'SEV2', 'SEV3']);
const STATUSES = Object.freeze(['Open', 'Investigating', 'Resolved', 'Closed']);

function isValidObjectId(value) {
  // Accept a real ObjectId instance (internal calls) or a 24-character hex string (HTTP input).
  if (value instanceof mongoose.Types.ObjectId) return true;
  if (typeof value !== 'string') return false;
  return mongoose.isValidObjectId(value) && String(new mongoose.Types.ObjectId(value)) === value;
}

/** Escape special regex characters so user search text is matched literally. */
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Normalized key for case-insensitive uniqueness checks (trim, lowercase, collapse spaces). */
function normalizeName(name) {
  return String(name).trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Throw 400 when a required string is missing, not a string, or outside its length range. */
function requireString(value, field, { min = 1, max = 5000 } = {}) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(`${field} is required`, 400);
  }
  const trimmed = value.trim();
  if (trimmed.length < min) {
    throw new AppError(`${field} must be at least ${min} characters`, 400);
  }
  if (trimmed.length > max) {
    throw new AppError(`${field} must be at most ${max} characters`, 400);
  }
  return trimmed;
}

function optionalString(value, field, { max = 500 } = {}) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw new AppError(`${field} must be a string`, 400);
  }
  const trimmed = value.trim();
  if (trimmed.length > max) {
    throw new AppError(`${field} must be at most ${max} characters`, 400);
  }
  return trimmed;
}

function requireEmail(value) {
  const email = requireString(value, 'Email', { min: 5, max: 254 }).toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new AppError('Please provide a valid email address', 400);
  }
  return email;
}

function requirePassword(value) {
  if (typeof value !== 'string' || value.length < 8) {
    throw new AppError('Password must be at least 8 characters', 400);
  }
  if (value.length > 128) {
    throw new AppError('Password must be at most 128 characters', 400);
  }
  return value;
}

function requireEnum(value, field, allowed) {
  if (!allowed.includes(value)) {
    throw new AppError(`${field} must be one of: ${allowed.join(', ')}`, 400);
  }
  return value;
}

function requireObjectId(value, field) {
  if (!isValidObjectId(value)) {
    throw new AppError(`Invalid ${field}`, 400);
  }
  return value;
}

module.exports = {
  USER_ROLES,
  SEVERITIES,
  STATUSES,
  isValidObjectId,
  escapeRegex,
  normalizeName,
  requireString,
  optionalString,
  requireEmail,
  requirePassword,
  requireEnum,
  requireObjectId,
};
