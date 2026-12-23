/**
 * Frontend permission helpers. They only control which controls are shown.
 * The backend enforces every rule again on each request.
 */
export const isAdmin = (user) => user?.role === 'admin';
export const isEngineer = (user) => user?.role === 'engineer';

export const canManageServices = (user) => isAdmin(user);
export const canAssign = (user) => isAdmin(user);
export const canChangeSeverity = (user) => isAdmin(user);
export const canClose = (user) => isAdmin(user);
export const canReopen = (user) => isAdmin(user);

export const canAddNote = (user, incident) => Boolean(user && incident && incident.status !== 'Closed');

/** Admin can change status of any non-closed incident. Engineer only on their own. */
export function canChangeStatus(user, incident) {
  if (!user || !incident || incident.status === 'Closed') return false;
  if (isAdmin(user)) return true;
  return Boolean(incident.assignee && incident.assignee._id === user.id);
}

/**
 * Valid next statuses for this user and incident.
 * Engineers cannot close or reopen, so those options are hidden for them.
 */
export function availableNextStatuses(user, incident) {
  if (!incident || incident.status === 'Closed') return [];
  const next = [];
  const { status } = incident;

  if (status === 'Open' && canChangeStatus(user, incident)) next.push('Investigating');
  if (status === 'Investigating' && canChangeStatus(user, incident)) next.push('Resolved');
  if (status === 'Resolved') {
    if (canClose(user)) next.push('Closed');
    if (canReopen(user)) next.push('Investigating');
  }
  return next;
}

/** Human explanation for why actions are disabled. */
export function closedIncidentMessage() {
  return 'This incident is closed and read-only. No assignments, severity changes, status changes or notes are allowed.';
}
