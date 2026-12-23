export const SEVERITIES = ['SEV1', 'SEV2', 'SEV3'];
export const STATUSES = ['Open', 'Investigating', 'Resolved', 'Closed'];
export const ACTIVE_STATUSES = ['Open', 'Investigating'];

export const SEVERITY_LABELS = {
  SEV1: 'SEV1 · Critical',
  SEV2: 'SEV2 · High',
  SEV3: 'SEV3 · Normal',
};

export const SEVERITY_DESCRIPTIONS = {
  SEV1: 'Major outage · 4 hour SLA',
  SEV2: 'Degraded service · 24 hour SLA',
  SEV3: 'Minor issue · 72 hour SLA',
};

// Mirrors the backend lifecycle for showing valid actions. The backend is the authority.
export const NEXT_STATUSES = {
  Open: ['Investigating'],
  Investigating: ['Resolved'],
  Resolved: ['Closed', 'Investigating'],
  Closed: [],
};

export const STATUS_ACTION_LABELS = {
  Open: 'Reopen',
  Investigating: 'Start investigating',
  Resolved: 'Mark resolved',
  Closed: 'Close incident',
};

export const TIMELINE_ACTION_LABELS = {
  INCIDENT_CREATED: 'Incident created',
  INCIDENT_ASSIGNED: 'Incident assigned',
  SEVERITY_CHANGED: 'Severity changed',
  STATUS_CHANGED: 'Status changed',
  INCIDENT_REOPENED: 'Incident reopened',
  NOTE_ADDED: 'Note added',
};

export const DEFAULT_PAGE_SIZE = 10;
