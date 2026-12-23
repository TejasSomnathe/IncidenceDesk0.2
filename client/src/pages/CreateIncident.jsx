import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import IncidentForm from '../components/incidents/IncidentForm';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import { listServices } from '../api/serviceApi';
import { listEngineers } from '../api/userApi';
import { createIncident } from '../api/incidentApi';
import { getErrorMessage } from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { isAdmin } from '../utils/permissions';

export default function CreateIncident() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const admin = isAdmin(user);

  const [services, setServices] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      setLoadingOptions(true);
      setOptionsError('');
      try {
        // Only active services can be selected for a new incident.
        const serviceList = await listServices();
        if (cancelled) return;
        setServices(serviceList);

        if (admin) {
          const engineerList = await listEngineers();
          if (cancelled) return;
          setEngineers(engineerList);
        }
      } catch (err) {
        if (!cancelled) setOptionsError(getErrorMessage(err, 'Could not load form options.'));
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    }

    loadOptions();
    return () => {
      cancelled = true;
    };
  }, [admin]);

  async function handleSubmit(payload) {
    setSubmitting(true);
    setServerError('');
    try {
      const incident = await createIncident(payload);
      navigate(`/incidents/${incident._id}`, { state: { created: true } });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Could not create the incident.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page page--narrow">
      <div className="page__intro">
        <p className="page__eyebrow">
          <Link to="/incidents" className="link">
            ← Back to incidents
          </Link>
        </p>
        <h2 className="page__heading">Report a new incident</h2>
        <p className="page__subheading">
          Describe the failure and choose the affected service. The SLA deadline is calculated automatically from
          the severity and creation time.
        </p>
      </div>

      {loadingOptions ? (
        <div className="panel">
          <Loader label="Loading services…" />
        </div>
      ) : optionsError ? (
        <ErrorMessage message={optionsError} onRetry={() => window.location.reload()} />
      ) : (
        <div className="panel panel--form">
          {services.length === 0 && (
            <p className="notice notice--info">
              No active services are available. {admin ? 'Add or activate a service on the Services page.' : 'Ask an administrator to activate a service.'}
            </p>
          )}
          <IncidentForm
            services={services}
            engineers={engineers}
            isAdminUser={admin}
            onSubmit={handleSubmit}
            loading={submitting}
            serverError={serverError}
          />
        </div>
      )}
    </div>
  );
}
