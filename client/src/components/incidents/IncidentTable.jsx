import { Link, useNavigate } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import SeverityBadge from '../common/SeverityBadge';
import SLABadge from './SLABadge';
import { formatDateTime, shortIncidentId } from '../../utils/formatDate';

export default function IncidentTable({ incidents }) {
  const navigate = useNavigate();

  function handleRowKeyDown(event, id) {
    if (event.key === 'Enter' && event.target === event.currentTarget) {
      navigate(`/incidents/${id}`);
    }
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Title</th>
            <th scope="col">Service</th>
            <th scope="col">Severity</th>
            <th scope="col">Status</th>
            <th scope="col">Reporter</th>
            <th scope="col">Assignee</th>
            <th scope="col">SLA</th>
            <th scope="col">Created</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr
              key={incident._id}
              className={`data-table__row ${incident.isOverdue ? 'is-overdue' : ''}`}
              onClick={(event) => {
                // Let links inside the row handle their own click.
                if (event.target.closest('a, button')) return;
                navigate(`/incidents/${incident._id}`);
              }}
              onKeyDown={(event) => handleRowKeyDown(event, incident._id)}
              tabIndex={0}
            >
              <td data-label="ID">
                <span className="mono id-chip">{shortIncidentId(incident._id)}</span>
              </td>
              <td data-label="Title" className="data-table__title">
                <Link to={`/incidents/${incident._id}`} className="link">
                  {incident.title}
                </Link>
              </td>
              <td data-label="Service">{incident.service?.name || '—'}</td>
              <td data-label="Severity">
                <SeverityBadge severity={incident.severity} />
              </td>
              <td data-label="Status">
                <StatusBadge status={incident.status} />
              </td>
              <td data-label="Reporter">{incident.reportedBy?.name || '—'}</td>
              <td data-label="Assignee">
                {incident.assignee?.name || <span className="muted">Unassigned</span>}
              </td>
              <td data-label="SLA">
                <SLABadge incident={incident} showDate={false} />
              </td>
              <td data-label="Created" className="nowrap">
                {formatDateTime(incident.createdAt)}
              </td>
              <td data-label="Actions" className="data-table__actions">
                <Link to={`/incidents/${incident._id}`} className="btn btn--ghost btn--sm">
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
