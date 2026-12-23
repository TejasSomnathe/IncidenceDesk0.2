/**
 * Idempotent Admin seed script.
 * Reads ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD from server/.env.
 * If an account with that email already exists, it is left untouched
 * (the password is never silently overwritten).
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');

async function seedAdmin() {
  const name = process.env.ADMIN_NAME;
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin seed skipped: an account already exists for ${email} (role: ${existing.role}). Nothing was changed.`);
    return;
  }

  const rounds = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;
  const passwordHash = await bcrypt.hash(password, rounds);

  await User.create({ name: name.trim(), email, passwordHash, role: 'admin' });
  console.log(`Admin account created for ${email}.`);
}

connectDB()
  .then(seedAdmin)
  .catch((err) => {
    console.error('Admin seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
