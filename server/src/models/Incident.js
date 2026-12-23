const mongoose = require('mongoose');
const { isOverdue } = require('../utils/sla');

const STATUSES = ['Open', 'Investigating', 'Resolved', 'Closed'];
const SEVERITIES = ['SEV1', 'SEV2', 'SEV3'];

const TIMELINE_ACTIONS = [
  'INCIDENT_CREATED',
  'INCIDENT_ASSIGNED',
  'SEVERITY_CHANGED',
  'STATUS_CHANGED',
  'INCIDENT_REOPENED',
  'NOTE_ADDED',
];

// Timeline entries are appended by service functions only.
// There is no API that edits or deletes an existing entry.
const timelineSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      enum: TIMELINE_ACTIONS,
    },
    note: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title must be at most 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters'],
      maxlength: [5000, 'Description must be at most 5000 characters'],
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Service is required'],
    },
    severity: {
      type: String,
      enum: SEVERITIES,
      required: [true, 'Severity is required'],
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'Open',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    dueAt: {
      type: Date,
      required: true,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [timelineSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    // Optimistic concurrency: Mongoose adds __v to the update filter and increments it.
    // A save() based on stale data fails with VersionError instead of overwriting changes.
    optimisticConcurrency: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.id;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

// Overdue is calculated dynamically, never stored.
incidentSchema.virtual('isOverdue').get(function computeOverdue() {
  return isOverdue({ dueAt: this.dueAt, status: this.status });
});

// Indexes for the common list filters and sorts.
incidentSchema.index({ status: 1, createdAt: -1 });
incidentSchema.index({ severity: 1, createdAt: -1 });
incidentSchema.index({ service: 1 });
incidentSchema.index({ assignee: 1 });
incidentSchema.index({ dueAt: 1 });

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = Incident;
module.exports.STATUSES = STATUSES;
module.exports.SEVERITIES = SEVERITIES;
module.exports.TIMELINE_ACTIONS = TIMELINE_ACTIONS;
