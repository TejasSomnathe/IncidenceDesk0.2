const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [80, 'Service name must be at most 80 characters'],
    },
    // Normalized, unique key (trimmed, lowercase, single spaces) for case-insensitive uniqueness.
    nameKey: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description must be at most 500 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Keep nameKey in sync with the display name, even when services are created by scripts.
serviceSchema.pre('validate', function setNameKey(next) {
  if (this.isModified('name') || !this.nameKey) {
    this.nameKey = String(this.name || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }
  next();
});

module.exports = mongoose.model('Service', serviceSchema);
