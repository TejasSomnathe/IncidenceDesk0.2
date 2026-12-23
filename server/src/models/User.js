const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must be at most 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false, // Never load the hash unless a query explicitly asks for it.
    },
    role: {
      type: String,
      enum: ['admin', 'engineer'],
      default: 'engineer',
    },
  },
  {
    timestamps: true,
    toJSON: {
      // Defence in depth: remove the hash and internal fields from every API response.
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// The unique index on email is created from the `unique: true` option above.

module.exports = mongoose.model('User', userSchema);
