const Incident = require('../models/Incident');
const Service = require('../models/Service');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { calculateDueAt, isOverdue, overdueFilter, NON_OVERDUE_STATUSES } = require('../utils/sla');
const {
  SEVERITIES,
  STATUSES,
  requireString,
  requireEnum,
  requireObjectId,
  escapeRegex,
} = require('../utils/validators');

// The only status changes the lifecycle allows.
const ALLOWED_TRANSITIONS = Object.freeze({
  Open: ['Investigating'],
  Investigating: ['Resolved'],
  Resolved: ['Closed', 'Investigating'],
  Closed: [],
});

// Fields clients may sort by. Anything else is rejected.
const SORTABLE_FIELDS = Object.freeze(['createdAt', 'updatedAt', 'dueAt', 'severity', 'status', 'title']);
const MAX_PAGE_SIZE = 100;

const USER_POPULATE = { path: 'reportedBy assignee', select: 'name email role' };
const DETAIL_POPULATE = [
  { path: 'service', select: 'name description isActive' },
  { path: 'reportedBy', select: 'name email role' },
  { path: 'assignee', select: 'name email role' },
  { path: 'timeline.by', select: 'name email role' },
];

function populateForList(query) {
  return query
    .populate('service', 'name isActive')
    .populate(USER_POPULATE.path, USER_POPULATE.select);
}

function populateForDetail(query) {
  return DETAIL_POPULATE.reduce((q, option) => q.populate(option), query);
}

async function loadIncident(id) {
  const validId = requireObjectId(id, 'incident id');
  const incident = await Incident.findById(validId);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }
  return incident;
}

function assertNotClosed(incident) {
  if (incident.status === 'Closed') {
    throw new AppError('Closed incidents are read-only and cannot be modified', 409);
  }
}

/**
 * Save an incident and convert optimistic-concurrency failures into a 409 response.
 * With optimisticConcurrency enabled, Mongoose sends the loaded __v in the update filter.
 * If another request saved first, __v no longer matches and save() throws VersionError.
 */
async function saveIncident(incident) {
  try {
    await incident.save();
  } catch (err) {
    if (err && (err.name === 'VersionError' || err.name === 'DocumentNotFoundError')) {
      throw new AppError('Incident was changed by another request. Reload the incident and try again.', 409);
    }
    throw err;
  }
}

async function getIncidentDetail(id) {
  const validId = requireObjectId(id, 'incident id');
  const query = await populateForDetail(Incident.findById(validId));
  if (!query) {
    throw new AppError('Incident not found', 404);
  }
  return query;
}

/**
 * Parse and validate list query parameters. Unknown values are rejected with 400.
 */
function parseListQuery(raw = {}) {
  const page = raw.page === undefined ? 1 : Number(raw.page);
  if (!Number.isInteger(page) || page < 1) {
    throw new AppError('page must be a positive integer', 400);
  }

  const limit = raw.limit === undefined ? 10 : Number(raw.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
    throw new AppError(`limit must be an integer between 1 and ${MAX_PAGE_SIZE}`, 400);
  }

  const filters = [];

  if (raw.status !== undefined && raw.status !== '') {
    filters.push({ status: requireEnum(raw.status, 'status', STATUSES) });
  }

  if (raw.severity !== undefined && raw.severity !== '') {
    filters.push({ severity: requireEnum(raw.severity, 'severity', SEVERITIES) });
  }

  if (raw.service !== undefined && raw.service !== '') {
    filters.push({ service: requireObjectId(raw.service, 'service') });
  }

  if (raw.overdue !== undefined && raw.overdue !== '') {
    if (raw.overdue !== 'true' && raw.overdue !== 'false') {
      throw new AppError('overdue must be true or false', 400);
    }
    const now = new Date();
    if (raw.overdue === 'true') {
      filters.push(overdueFilter(now));
    } else {
      // "Not overdue" means resolved/closed, or still inside the deadline window.
      filters.push({
        $or: [{ status: { $in: [...NON_OVERDUE_STATUSES] } }, { dueAt: { $gte: now } }],
      });
    }
  }

  if (raw.q !== undefined && raw.q !== '') {
    if (typeof raw.q !== 'string') {
      throw new AppError('q must be text', 400);
    }
    const text = raw.q.trim();
    if (text.length > 100) {
      throw new AppError('q must be at most 100 characters', 400);
    }
    if (text.length > 0) {
      // Escape regex characters so user input is matched literally, not as a pattern.
      const safe = escapeRegex(text);
      filters.push({
        $or: [
          { title: { $regex: safe, $options: 'i' } },
          { description: { $regex: safe, $options: 'i' } },
        ],
      });
    }
  }

  const sortBy = raw.sortBy === undefined || raw.sortBy === '' ? 'createdAt' : raw.sortBy;
  if (!SORTABLE_FIELDS.includes(sortBy)) {
    throw new AppError(`sortBy must be one of: ${SORTABLE_FIELDS.join(', ')}`, 400);
  }

  const sortOrder = raw.sortOrder === undefined || raw.sortOrder === '' ? 'desc' : raw.sortOrder;
  if (sortOrder !== 'asc' && sortOrder !== 'desc') {
    throw new AppError('sortOrder must be asc or desc', 400);
  }

  return {
    page,
    limit,
    filter: filters.length ? { $and: filters } : {},
    sort: { [sortBy]: sortOrder === 'asc' ? 1 : -1, _id: -1 },
  };
}

async function listIncidents(rawQuery = {}) {
  const { page, limit, filter, sort } = parseListQuery(rawQuery);

  const [items, total] = await Promise.all([
    populateForList(Incident.find(filter).sort(sort).skip((page - 1) * limit).limit(limit)),
    Incident.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

/**
 * Create an incident. Protected fields (status, reportedBy, dueAt, timeline, resolvedAt)
 * are generated here and never taken from the request body.
 */
async function createIncident(body = {}, actor) {
  const title = requireString(body.title, 'Title', { min: 3, max: 140 });
  const description = requireString(body.description, 'Description', { min: 5, max: 5000 });
  const severity = requireEnum(body.severity, 'Severity', SEVERITIES);
  const serviceId = requireObjectId(body.service, 'service');

  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Service not found', 404);
  }
  if (!service.isActive) {
    throw new AppError('This service is inactive and cannot be used for new incidents', 400);
  }

  let assignee = null;
  const hasAssignee = body.assigneeId !== undefined && body.assigneeId !== null && body.assigneeId !== '';
  if (hasAssignee) {
    if (actor.role !== 'admin') {
      throw new AppError('Only admins can assign incidents', 403);
    }
    assignee = await findEngineer(body.assigneeId);
  }

  const now = new Date();
  const timeline = [
    {
      action: 'INCIDENT_CREATED',
      note: `Incident created with severity ${severity}`,
      by: actor._id,
      at: now,
    },
  ];

  if (assignee) {
    timeline.push({
      action: 'INCIDENT_ASSIGNED',
      note: `Assigned to ${assignee.name}`,
      by: actor._id,
      at: now,
    });
  }

  const incident = await Incident.create({
    title,
    description,
    service: service._id,
    severity,
    status: 'Open',
    reportedBy: actor._id,
    assignee: assignee ? assignee._id : null,
    createdAt: now,
    dueAt: calculateDueAt(now, severity),
    resolvedAt: null,
    timeline,
  });

  return getIncidentDetail(incident._id);
}

async function findEngineer(assigneeId) {
  const validId = requireObjectId(assigneeId, 'assignee id');
  const user = await User.findById(validId);
  if (!user) {
    throw new AppError('Assignee not found', 404);
  }
  if (user.role !== 'engineer') {
    throw new AppError('Incidents can only be assigned to engineer accounts', 400);
  }
  return user;
}

async function assignIncident(id, assigneeId, actor) {
  const incident = await loadIncident(id);
  assertNotClosed(incident);

  const assignee = await findEngineer(assigneeId);

  if (incident.assignee && incident.assignee.toString() === assignee._id.toString()) {
    throw new AppError('Incident is already assigned to this engineer', 409);
  }

  incident.assignee = assignee._id;
  incident.timeline.push({
    action: 'INCIDENT_ASSIGNED',
    note: `Assigned to ${assignee.name}`,
    by: actor._id,
    at: new Date(),
  });

  await saveIncident(incident);
  return getIncidentDetail(incident._id);
}

async function changeSeverity(id, severity, actor) {
  const incident = await loadIncident(id);
  assertNotClosed(incident);

  const nextSeverity = requireEnum(severity, 'Severity', SEVERITIES);
  if (nextSeverity === incident.severity) {
    throw new AppError(`Incident already has severity ${nextSeverity}`, 409);
  }

  const previousSeverity = incident.severity;
  incident.severity = nextSeverity;
  // Recalculate from the original createdAt, never from the current time.
  incident.dueAt = calculateDueAt(incident.createdAt, nextSeverity);
  incident.timeline.push({
    action: 'SEVERITY_CHANGED',
    note: `Severity changed from ${previousSeverity} to ${nextSeverity}`,
    by: actor._id,
    at: new Date(),
  });

  await saveIncident(incident);
  return getIncidentDetail(incident._id);
}

/**
 * Status transition engine. Enforces:
 * - allowed transitions only
 * - assignment required before Investigating
 * - engineer ownership and limits (no reopen, no close)
 * - reopening note required, resolvedAt cleared on reopen, kept on close
 */
async function changeStatus(id, body = {}, actor) {
  const incident = await loadIncident(id);
  assertNotClosed(incident);

  const target = requireEnum(body.status, 'Status', STATUSES);
  const current = incident.status;

  if (target === current) {
    throw new AppError(`Incident is already ${current}`, 400);
  }

  const isReopen = current === 'Resolved' && target === 'Investigating';

  // Explicit role checks first, so engineers get a clear 403 rather than a generic error.
  if (target === 'Closed' && actor.role !== 'admin') {
    throw new AppError('Only admins can close incidents', 403);
  }
  if (isReopen && actor.role !== 'admin') {
    throw new AppError('Only admins can reopen resolved incidents', 403);
  }

  if (!ALLOWED_TRANSITIONS[current].includes(target)) {
    throw new AppError(`Invalid status transition from ${current} to ${target}`, 400);
  }

  if (actor.role !== 'admin') {
    const isAssignedToActor = incident.assignee && incident.assignee.toString() === actor._id.toString();
    if (!isAssignedToActor) {
      throw new AppError('You can only change the status of incidents assigned to you', 403);
    }
  }

  if (target === 'Investigating' && !incident.assignee) {
    throw new AppError('Assign an engineer before moving an incident to Investigating', 400);
  }

  const now = new Date();

  if (isReopen) {
    const note = requireString(body.note, 'A reopening note', { min: 1, max: 2000 });
    incident.status = 'Investigating';
    incident.resolvedAt = null;
    incident.timeline.push({
      action: 'INCIDENT_REOPENED',
      note,
      by: actor._id,
      at: now,
    });
  } else {
    const trimmedNote = typeof body.note === 'string' ? body.note.trim() : '';
    if (trimmedNote.length > 2000) {
      throw new AppError('Note must be at most 2000 characters', 400);
    }

    incident.status = target;

    if (target === 'Resolved') {
      incident.resolvedAt = now;
    }
    // Closing keeps the existing resolvedAt value. It is never cleared here.

    incident.timeline.push({
      action: 'STATUS_CHANGED',
      note: trimmedNote ? `Status changed from ${current} to ${target}: ${trimmedNote}` : `Status changed from ${current} to ${target}`,
      by: actor._id,
      at: now,
    });
  }

  await saveIncident(incident);
  return getIncidentDetail(incident._id);
}

async function addNote(id, body = {}, actor) {
  const incident = await loadIncident(id);
  assertNotClosed(incident);

  const note = requireString(body.note, 'Note', { min: 1, max: 2000 });

  incident.timeline.push({
    action: 'NOTE_ADDED',
    note,
    by: actor._id,
    at: new Date(),
  });

  await saveIncident(incident);
  return getIncidentDetail(incident._id);
}

module.exports = {
  ALLOWED_TRANSITIONS,
  SORTABLE_FIELDS,
  parseListQuery,
  listIncidents,
  createIncident,
  getIncidentDetail,
  assignIncident,
  changeSeverity,
  changeStatus,
  addNote,
  isOverdue,
};
