import { useEffect, useState } from 'react';
import { formatDateTime, describeSla } from '../../utils/formatDate';
import { ClockIcon } from '../common/Icons';

/**
 * Shows the SLA deadline and the time left or overdue amount.
 * Re-renders every minute so "Due in…" stays accurate while the page is open.
 */
export default function SLABadge({ incident, showDate = true }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const sla = describeSla(incident, now);

  return (
    <span className={`sla sla--${sla.tone}`} title={incident?.dueAt ? `Deadline: ${formatDateTime(incident.dueAt)}` : undefined}>
      <ClockIcon />
      <span className="sla__text">
        {showDate && incident?.dueAt && <span className="sla__date">{formatDateTime(incident.dueAt)}</span>}
        <span className="sla__status">{sla.label}</span>
      </span>
    </span>
  );
}
