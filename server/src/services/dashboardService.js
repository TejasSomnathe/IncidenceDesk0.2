const Incident = require('../models/Incident');
const { HOUR_MS, overdueFilter } = require('../utils/sla');
const { STATUSES, SEVERITIES } = require('../utils/validators');

/**
 * Build the dashboard summary from real MongoDB data.
 * Each aggregation pipeline is kept small and commented so it is easy to follow.
 */
async function getSummary() {
  const now = new Date();

  const [statusRows, severityRows, overdueCount, resolutionRows, recentIncidents] = await Promise.all([
    // Count incidents per status.
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),

    // Count incidents per severity across ALL incidents (including resolved and closed).
    Incident.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),

    // Overdue = dueAt in the past AND status not Resolved/Closed.
    Incident.countDocuments(overdueFilter(now)),

    // Average resolution time for incidents that have a resolvedAt value.
    // Reopened incidents have resolvedAt = null, so they are excluded automatically.
    Incident.aggregate([
      { $match: { resolvedAt: { $ne: null } } },
      {
        $project: {
          resolutionHours: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, HOUR_MS] },
        },
      },
      { $group: { _id: null, avgResolutionHours: { $avg: '$resolutionHours' } } },
    ]),

    Incident.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('service', 'name')
      .populate('reportedBy', 'name')
      .populate('assignee', 'name'),
  ]);

  const statusCounts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const row of statusRows) {
    if (row._id in statusCounts) statusCounts[row._id] = row.count;
  }

  const totalIncidents = STATUSES.reduce((sum, status) => sum + statusCounts[status], 0);

  const bySeverity = Object.fromEntries(SEVERITIES.map((severity) => [severity, 0]));
  for (const row of severityRows) {
    if (row._id in bySeverity) bySeverity[row._id] = row.count;
  }

  const rawAverage = resolutionRows.length ? resolutionRows[0].avgResolutionHours : null;
  const avgResolutionHours =
    rawAverage === null || rawAverage === undefined ? null : Math.round(rawAverage * 100) / 100;

  return {
    totalIncidents,
    // Active means still being worked on: Open + Investigating.
    activeCount: statusCounts.Open + statusCounts.Investigating,
    openCount: statusCounts.Open,
    investigatingCount: statusCounts.Investigating,
    resolvedCount: statusCounts.Resolved,
    closedCount: statusCounts.Closed,
    overdueCount,
    bySeverity,
    avgResolutionHours,
    recentIncidents,
  };
}

module.exports = { getSummary };
