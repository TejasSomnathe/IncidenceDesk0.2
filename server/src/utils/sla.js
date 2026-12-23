const AppError = require('./AppError');

const HOUR_MS = 60 * 60 * 1000;

// SLA duration per severity level, in hours.
const SLA_HOURS = Object.freeze({
  SEV1: 4,
  SEV2: 24,
  SEV3: 72,
});

// Statuses that stop the overdue clock. Resolved and Closed incidents are never overdue.
const NON_OVERDUE_STATUSES = Object.freeze(['Resolved', 'Closed']);

/**
 * Compute the SLA deadline from the ORIGINAL incident creation time.
 * dueAt = createdAt + SLA duration for the severity. All math uses UTC epoch milliseconds.
 */
function calculateDueAt(createdAt, severity) {
  const hours = SLA_HOURS[severity];
  if (!hours) {
    throw new AppError(`Unknown severity: ${severity}`, 400);
  }
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) {
    throw new AppError('Invalid creation date for SLA calculation', 400);
  }
  return new Date(created.getTime() + hours * HOUR_MS);
}

/**
 * Application-level overdue check.
 * An incident is overdue when dueAt is in the past and it is not Resolved or Closed.
 */
function isOverdue(incident, now = new Date()) {
  if (!incident || !incident.dueAt) return false;
  if (NON_OVERDUE_STATUSES.includes(incident.status)) return false;
  return new Date(incident.dueAt).getTime() < new Date(now).getTime();
}

/**
 * Database-level equivalent of isOverdue(), used in list filters and dashboard counts.
 */
function overdueFilter(now = new Date()) {
  return {
    dueAt: { $lt: new Date(now) },
    status: { $nin: [...NON_OVERDUE_STATUSES] },
  };
}

module.exports = {
  SLA_HOURS,
  HOUR_MS,
  NON_OVERDUE_STATUSES,
  calculateDueAt,
  isOverdue,
  overdueFilter,
};
