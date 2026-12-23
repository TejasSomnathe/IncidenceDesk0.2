import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import SeverityBadge from '../common/SeverityBadge';
import EmptyState from '../common/EmptyState';
import { formatDateTime, shortIncidentId } from '../../utils/formatDate';

export default function RecentIncidents({ incidents = [] }) {
  if (incidents.length === 0) {
    return (
      <EmptyState
        title="No incidents yet"
        description="Create the first incident to start tracking SLA deadlines and resolution time."
        action={
          <Link to="/incidents/new" className="btn btn--primary btn--sm">
            Create incident
          </Link>
        }
      />
    );
  }

  return (
    <ul className="recent-list">
      {incidents.map((incident) => (
        <li key={incident._id} className="recent-list__item">
          <div className="recent-list__main">
            <Link to={`/incidents/${incident._id}`} className="link recent-list__title">
              {incident.title}
            </Link>
            <p className="recent-list__meta">
              <span className="mono">{shortIncidentId(incident._id)}</span>
              <span aria-hidden="true">·</span>
              <span>{incident.service?.name || 'Unknown service'}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDateTime(incident.createdAt)}</span>
            </p>
          </div>
          <div className="recent-list__badges">
            {incident.isOverdue && <span className="badge badge--overdue">Overdue</span>}
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}
