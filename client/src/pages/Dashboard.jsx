import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getDashboardSummary } from '../api/dashboardApi';
import { getIncident } from '../api/incidentApi';
import { getErrorMessage } from '../api/axios';
import StatCard from '../components/dashboard/StatCard';
import SeverityChart from '../components/dashboard/SeverityChart';
import StatusChart from '../components/dashboard/StatusChart';
import RecentIncidents from '../components/dashboard/RecentIncidents';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import { TIMELINE_ACTION_LABELS } from '../utils/constants';
import { formatDateTime, formatHours, shortIncidentId } from '../utils/formatDate';

const MAX_ACTIVITY = 6;

export default function Dashboard() {
  const location = useLocation();
  const [summary, setSummary] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDashboardSummary();
      setSummary(data);

      // Build "latest activity" from the real timelines of the recent incidents.
      const details = await Promise.allSettled(
        data.recentIncidents.map((incident) => getIncident(incident._id))
      );
      const entries = [];
      details.forEach((result) => {
        if (result.status !== 'fulfilled') return;
        const incident = result.value;
        incident.timeline.forEach((entry) => {
          entries.push({
            key: `${incident._id}-${entry.at}-${entry.action}`,
            action: entry.action,
            note: entry.note,
            at: entry.at,
            by: entry.by?.name || 'Unknown user',
            incidentId: incident._id,
            incidentTitle: incident.title,
          });
        });
      });
      entries.sort((a, b) => new Date(b.at) - new Date(a.at));
      setActivity(entries.slice(0, MAX_ACTIVITY));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load the dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="page">
        <div className="page__intro">
          <h2 className="page__heading">Operations overview</h2>
          <p className="page__subheading">Loading live incident metrics…</p>
        </div>
        <div className="stat-grid">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="stat-card skeleton" aria-hidden="true">
              <span className="skeleton__line skeleton__line--short" />
              <span className="skeleton__line skeleton__line--value" />
              <span className="skeleton__line" />
            </div>
          ))}
        </div>
        <Loader label="Loading dashboard data…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <ErrorMessage message={error} onRetry={load} />
      </div>
    );
  }

  if (!summary) return null;

  return (
    <div className="page">
      {location.state?.accessDenied && (
        <p className="notice notice--error" role="alert">
          Access denied. The Services management page is available to administrators only.
        </p>
      )}

      <div className="page__intro page__intro--row">
        <div>
          <h2 className="page__heading">Operations overview</h2>
          <p className="page__subheading">Live incident health, SLA pressure and resolution performance.</p>
        </div>
        <Link to="/incidents/new" className="btn btn--primary">
          Report new incident
        </Link>
      </div>

      <section className="stat-grid" aria-label="Key incident metrics">
        <StatCard label="Active incidents" value={summary.activeCount} hint="Open + Investigating" tone="active" accent />
        <StatCard label="Open" value={summary.openCount} hint="Waiting for triage" tone="open" accent />
        <StatCard label="Investigating" value={summary.investigatingCount} hint="Being worked on" tone="investigating" accent />
        <StatCard label="Overdue" value={summary.overdueCount} hint="Past SLA deadline and not resolved" tone="danger" accent />
        <StatCard label="Resolved" value={summary.resolvedCount} hint="Resolved, waiting to close" tone="resolved" accent />
        <StatCard label="Total incidents" value={summary.totalIncidents} hint={`${summary.closedCount} closed`} tone="neutral" accent />
      </section>

      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel__header">
            <h2 className="panel__title">Severity distribution</h2>
            <span className="panel__hint">All incidents</span>
          </div>
          <SeverityChart bySeverity={summary.bySeverity} />
        </article>

        <article className="panel">
          <div className="panel__header">
            <h2 className="panel__title">Status distribution</h2>
            <span className="panel__hint">Total: {summary.totalIncidents}</span>
          </div>
          <StatusChart summary={summary} />
          <div className="resolution-box">
            <p className="resolution-box__label">Average resolution time</p>
            <p className="resolution-box__value">{formatHours(summary.avgResolutionHours)}</p>
            <p className="resolution-box__hint">Measured from creation to resolution for resolved incidents with a resolution time.</p>
          </div>
        </article>

        <article className="panel panel--wide">
          <div className="panel__header">
            <h2 className="panel__title">Recent incidents</h2>
            <Link to="/incidents" className="link panel__link">
              View all incidents
            </Link>
          </div>
          <RecentIncidents incidents={summary.recentIncidents} />
        </article>

        <article className="panel panel--wide">
          <div className="panel__header">
            <h2 className="panel__title">Latest incident activity</h2>
            <span className="panel__hint">From incident timelines</span>
          </div>
          {activity.length === 0 ? (
            <p className="muted">No timeline activity yet. Create an incident to see updates here.</p>
          ) : (
            <ul className="activity-list">
              {activity.map((item) => (
                <li key={item.key} className="activity-list__item">
                  <div className="activity-list__main">
                    <p className="activity-list__action">
                      {TIMELINE_ACTION_LABELS[item.action] || item.action}
                      <span className="activity-list__by"> by {item.by}</span>
                    </p>
                    <Link to={`/incidents/${item.incidentId}`} className="link activity-list__incident">
                      <span className="mono">{shortIncidentId(item.incidentId)}</span> · {item.incidentTitle}
                    </Link>
                    {item.note && <p className="activity-list__note">{item.note}</p>}
                  </div>
                  <time className="activity-list__time" dateTime={item.at}>
                    {formatDateTime(item.at)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  );
}
