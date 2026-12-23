import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getIncident } from '../api/incidentApi';
import { listEngineers } from '../api/userApi';
import { getErrorMessage } from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { isAdmin } from '../utils/permissions';
import StatusBadge from '../components/common/StatusBadge';
import SeverityBadge from '../components/common/SeverityBadge';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import IncidentActions from '../components/incidents/IncidentActions';
import IncidentTimeline from '../components/incidents/IncidentTimeline';
import SLABadge from '../components/incidents/SLABadge';
import { formatDateTime, shortIncidentId } from '../utils/formatDate';

export default function IncidentDetails() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const admin = isAdmin(user);

  const [incident, setIncident] = useState(null);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const [incidentData, engineerList] = await Promise.all([
        getIncident(id),
        admin ? listEngineers().catch(() => []) : Promise.resolve([]),
      ]);
      setIncident(incidentData);
      setEngineers(engineerList);
    } catch (err) {
      if (err?.response?.status === 404) {
        setNotFound(true);
      } else {
        setError(getErrorMessage(err, 'Could not load this incident.'));
      }
    } finally {
      setLoading(false);
    }
  }, [id, admin]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="page">
        <Loader label="Loading incident…" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="page">
        <div className="panel">
          <EmptyState
            title="Incident not found"
            description="This incident does not exist or the identifier is invalid."
            action={
              <Link to="/incidents" className="btn btn--primary btn--sm">
                Back to incidents
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (error || !incident) {
    return (
      <div className="page">
        <ErrorMessage message={error || 'Could not load this incident.'} onRetry={load} />
      </div>
    );
  }

  return (
    <div className="page">
      <p className="page__eyebrow">
        <Link to="/incidents" className="link">
          ← Back to incidents
        </Link>
      </p>

      {location.state?.created && (
        <p className="notice notice--success" role="status">
          Incident created successfully. You can assign it, change its status or add notes below.
        </p>
      )}

      <header className="incident-header panel">
        <div className="incident-header__main">
          <div className="incident-header__tags">
            <span className="mono id-chip">{shortIncidentId(incident._id)}</span>
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            {incident.isOverdue && <span className="badge badge--overdue">Overdue</span>}
          </div>
          <h2 className="incident-header__title">{incident.title}</h2>
          <p className="incident-header__description">{incident.description}</p>
        </div>
      </header>

      <div className="details-grid">
        <div className="details-grid__main">
          <section className="panel" aria-labelledby="details-heading">
            <div className="panel__header">
              <h2 id="details-heading" className="panel__title">
                Incident information
              </h2>
            </div>
            <dl className="meta-grid">
              <div className="meta-grid__item">
                <dt>Service</dt>
                <dd>
                  {incident.service?.name || '—'}
                  {incident.service?.isActive === false && <span className="badge badge--muted">Inactive</span>}
                </dd>
              </div>
              <div className="meta-grid__item">
                <dt>Reporter</dt>
                <dd>{incident.reportedBy?.name || '—'}</dd>
              </div>
              <div className="meta-grid__item">
                <dt>Assignee</dt>
                <dd>{incident.assignee?.name || <span className="muted">Unassigned</span>}</dd>
              </div>
              <div className="meta-grid__item">
                <dt>Severity</dt>
                <dd>
                  <SeverityBadge severity={incident.severity} />
                </dd>
              </div>
              <div className="meta-grid__item">
                <dt>Status</dt>
                <dd>
                  <StatusBadge status={incident.status} />
                </dd>
              </div>
              <div className="meta-grid__item">
                <dt>Full incident ID</dt>
                <dd className="mono meta-grid__id">{incident._id}</dd>
              </div>
              <div className="meta-grid__item">
                <dt>Created</dt>
                <dd>{formatDateTime(incident.createdAt)}</dd>
              </div>
              <div className="meta-grid__item">
                <dt>Last updated</dt>
                <dd>{formatDateTime(incident.updatedAt)}</dd>
              </div>
              <div className="meta-grid__item">
                <dt>Resolved at</dt>
                <dd>{incident.resolvedAt ? formatDateTime(incident.resolvedAt) : <span className="muted">Not resolved</span>}</dd>
              </div>
            </dl>
          </section>

          <section className="panel" aria-labelledby="sla-heading">
            <div className="panel__header">
              <h2 id="sla-heading" className="panel__title">
                SLA deadline
              </h2>
            </div>
            <div className="sla-panel">
              <div>
                <p className="sla-panel__label">Resolution deadline</p>
                <p className="sla-panel__value">{formatDateTime(incident.dueAt)}</p>
              </div>
              <SLABadge incident={incident} showDate={false} />
            </div>
            <p className="field__hint">
              SLA windows: SEV1 = 4 hours, SEV2 = 24 hours, SEV3 = 72 hours from creation. Resolved and closed
              incidents are never overdue.
            </p>
          </section>

          <section className="panel" aria-labelledby="timeline-heading">
            <div className="panel__header">
              <h2 id="timeline-heading" className="panel__title">
                Timeline
              </h2>
              <span className="panel__hint">{incident.timeline.length} entries · oldest first</span>
            </div>
            <IncidentTimeline timeline={incident.timeline} />
          </section>
        </div>

        <div className="details-grid__side">
          <IncidentActions incident={incident} user={user} engineers={engineers} onUpdated={setIncident} />
        </div>
      </div>
    </div>
  );
}
