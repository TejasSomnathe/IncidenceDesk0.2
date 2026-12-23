import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listIncidents } from '../api/incidentApi';
import { listServices } from '../api/serviceApi';
import { getErrorMessage } from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { isAdmin } from '../utils/permissions';
import IncidentFilters from '../components/incidents/IncidentFilters';
import IncidentTable from '../components/incidents/IncidentTable';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import { DEFAULT_PAGE_SIZE } from '../utils/constants';

const FILTER_KEYS = ['q', 'status', 'severity', 'service', 'overdue', 'sortBy', 'sortOrder'];

export default function IncidentList() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ items: [], pagination: { page: 1, limit: DEFAULT_PAGE_SIZE, total: 0, totalPages: 0 } });
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const queryKey = searchParams.toString();

  const filters = {
    q: searchParams.get('q') || '',
    status: searchParams.get('status') || '',
    severity: searchParams.get('severity') || '',
    service: searchParams.get('service') || '',
    overdue: searchParams.get('overdue') || '',
    sortBy: searchParams.get('sortBy') || 'createdAt',
    sortOrder: searchParams.get('sortOrder') || 'desc',
    page: Math.max(1, Number(searchParams.get('page')) || 1),
  };

  const hasActiveFilters = FILTER_KEYS.some((key) => Boolean(filters[key] && !(key === 'sortBy' && filters[key] === 'createdAt')));

  // Services are loaded once for the filter dropdown.
  useEffect(() => {
    let cancelled = false;
    listServices({ includeInactive: isAdmin(user) })
      .then((list) => {
        if (!cancelled) setServices(list);
      })
      .catch(() => {
        // A failed service list only removes the service filter; the table can still load.
        if (!cancelled) setServices([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  // The URL is the single source of truth for filters, so it is easy to keep them
  // when navigating to an incident and back.
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams(queryKey);
      params.set('limit', String(DEFAULT_PAGE_SIZE));
      const result = await listIncidents(Object.fromEntries(params.entries()));
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load incidents.'));
    } finally {
      setLoading(false);
    }
  }, [queryKey]);

  useEffect(() => {
    load();
  }, [load]);

  function updateFilters(next) {
    const params = new URLSearchParams();
    const merged = { ...filters, ...next };

    if (merged.q) params.set('q', merged.q);
    if (merged.status) params.set('status', merged.status);
    if (merged.severity) params.set('severity', merged.severity);
    if (merged.service) params.set('service', merged.service);
    if (merged.overdue) params.set('overdue', merged.overdue);
    if (merged.sortBy && merged.sortBy !== 'createdAt') params.set('sortBy', merged.sortBy);
    if (merged.sortOrder && merged.sortOrder !== 'desc') params.set('sortOrder', merged.sortOrder);
    if (merged.page && merged.page > 1) params.set('page', String(merged.page));

    setSearchParams(params);
  }

  const { items, pagination } = data;

  return (
    <div className="page">
      <div className="page__intro page__intro--row">
        <div>
          <h2 className="page__heading">Incidents</h2>
          <p className="page__subheading">Search, filter and follow every incident across services.</p>
        </div>
        <Link to="/incidents/new" className="btn btn--primary">
          Create incident
        </Link>
      </div>

      <section className="panel panel--filters" aria-label="Incident filters">
        <IncidentFilters
          filters={filters}
          services={services}
          onChange={updateFilters}
          onClear={() => setSearchParams(new URLSearchParams())}
          hasActiveFilters={hasActiveFilters}
        />
      </section>

      <section className="panel panel--table" aria-label="Incident results">
        {loading ? (
          <Loader label="Loading incidents…" />
        ) : error ? (
          <ErrorMessage message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? 'No incidents match these filters' : 'No incidents yet'}
            description={
              hasActiveFilters
                ? 'Try a different search term or clear the filters.'
                : 'Create the first incident to start tracking it.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" onClick={() => setSearchParams(new URLSearchParams())}>
                  Clear filters
                </Button>
              ) : (
                <Link to="/incidents/new" className="btn btn--primary btn--sm">
                  Create incident
                </Link>
              )
            }
          />
        ) : (
          <>
            <IncidentTable incidents={items} />
            <div className="pagination">
              <p className="pagination__summary">
                Showing {(pagination.page - 1) * pagination.limit + 1}–
                {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} incidents
              </p>
              <div className="pagination__controls">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => updateFilters({ page: pagination.page - 1 })}
                  disabled={pagination.page <= 1}
                >
                  Previous
                </Button>
                <span className="pagination__page">
                  Page {pagination.page} of {Math.max(1, pagination.totalPages)}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => updateFilters({ page: pagination.page + 1 })}
                  disabled={pagination.page >= pagination.totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
