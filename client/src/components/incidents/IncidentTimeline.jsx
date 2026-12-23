import { TIMELINE_ACTION_LABELS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatDate';

/**
 * Vertical, chronological timeline. Entries are append-only on the server.
 */
export default function IncidentTimeline({ timeline = [] }) {
  const entries = [...timeline].sort((a, b) => new Date(a.at) - new Date(b.at));

  if (entries.length === 0) {
    return <p className="muted">No timeline entries yet.</p>;
  }

  return (
    <ol className="timeline">
      {entries.map((entry, index) => (
        <li key={`${entry.at}-${entry.action}-${index}`} className={`timeline__item timeline__item--${entry.action.toLowerCase()}`}>
          <span className="timeline__marker" aria-hidden="true" />
          <div className="timeline__content">
            <div className="timeline__head">
              <p className="timeline__action">{TIMELINE_ACTION_LABELS[entry.action] || entry.action}</p>
              <time className="timeline__time" dateTime={entry.at}>
                {formatDateTime(entry.at)}
              </time>
            </div>
            <p className="timeline__meta">by {entry.by?.name || 'Unknown user'}</p>
            {entry.note && <p className="timeline__note">{entry.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
