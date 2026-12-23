/** Format an ISO date as a readable local date and time. */
export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' });
}

/** Short human duration, for example "2h 15m" or "3d 4h". */
export function formatDuration(ms) {
  const abs = Math.abs(ms);
  const minutes = Math.floor(abs / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

/** Describe the SLA state of an incident relative to now. */
export function describeSla(incident, now = new Date()) {
  if (!incident?.dueAt) return { label: 'No deadline', tone: 'neutral' };

  if (incident.status === 'Resolved' || incident.status === 'Closed') {
    const resolved = incident.resolvedAt ? formatDateTime(incident.resolvedAt) : null;
    return {
      label: incident.status === 'Closed' ? 'Closed' : resolved ? `Resolved ${resolved}` : 'Resolved',
      tone: 'done',
    };
  }

  const diff = new Date(incident.dueAt).getTime() - now.getTime();
  if (diff < 0) {
    return { label: `Overdue by ${formatDuration(diff)}`, tone: 'overdue' };
  }
  return { label: `Due in ${formatDuration(diff)}`, tone: 'ontime' };
}

/** Average resolution hours as readable text. */
export function formatHours(hours) {
  if (hours === null || hours === undefined) return '—';
  return `${Number(hours).toFixed(2)} h`;
}

/** Short display id for an incident. */
export function shortIncidentId(id) {
  if (!id) return '—';
  return `INC-${String(id).slice(-6).toUpperCase()}`;
}
