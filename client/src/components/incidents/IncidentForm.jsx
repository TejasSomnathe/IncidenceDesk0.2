import { useState } from 'react';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import ErrorMessage from '../common/ErrorMessage';
import { SEVERITIES, SEVERITY_DESCRIPTIONS } from '../../utils/constants';
import { validateIncident } from '../../utils/validators';

/**
 * Controlled incident creation form.
 * The assignee field is only shown to admins and only contains engineer accounts.
 */
export default function IncidentForm({ services, engineers, isAdminUser, onSubmit, loading, serverError }) {
  const [values, setValues] = useState({
    title: '',
    description: '',
    service: '',
    severity: 'SEV2',
    assigneeId: '',
  });
  const [errors, setErrors] = useState({});

  function update(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateIncident(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      service: values.service,
      severity: values.severity,
    };
    if (isAdminUser && values.assigneeId) {
      payload.assigneeId = values.assigneeId;
    }
    onSubmit(payload);
  }

  const activeServices = services.filter((service) => service.isActive !== false);
  const descriptionLength = values.description.trim().length;

  return (
    <form className="form-card" onSubmit={handleSubmit} noValidate>
      {serverError && <ErrorMessage message={serverError} />}

      <Input
        label="Incident title"
        required
        placeholder="Short summary, for example: Payment gateway returns 500 errors"
        value={values.title}
        onChange={(event) => update('title', event.target.value)}
        error={errors.title}
        maxLength={140}
        autoFocus
      />

      <div className="field">
        <label htmlFor="incident-description" className="field__label">
          Description<span className="field__required"> *</span>
        </label>
        <textarea
          id="incident-description"
          className={`textarea ${errors.description ? 'is-invalid' : ''}`}
          rows={7}
          placeholder="Describe what happened, the impact, and any steps already taken."
          value={values.description}
          onChange={(event) => update('description', event.target.value)}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'incident-description-error' : 'incident-description-count'}
          maxLength={5000}
        />
        {errors.description ? (
          <p id="incident-description-error" className="field__error" role="alert">
            {errors.description}
          </p>
        ) : (
          <p id="incident-description-count" className="field__hint">
            {descriptionLength} / 5000 characters
          </p>
        )}
      </div>

      <div className="form-grid">
        <Select
          label="Service"
          required
          value={values.service}
          onChange={(event) => update('service', event.target.value)}
          options={activeServices.map((service) => ({ value: service._id, label: service.name }))}
          placeholder={activeServices.length ? 'Select the affected service' : 'No active services available'}
          error={errors.service}
          disabled={activeServices.length === 0}
        />
        <Select
          label="Severity"
          required
          value={values.severity}
          onChange={(event) => update('severity', event.target.value)}
          options={SEVERITIES.map((severity) => ({
            value: severity,
            label: `${severity} — ${SEVERITY_DESCRIPTIONS[severity]}`,
          }))}
          error={errors.severity}
          hint="The SLA deadline is calculated from creation time and severity."
        />
      </div>

      {isAdminUser && (
        <Select
          label="Assign to engineer (optional)"
          value={values.assigneeId}
          onChange={(event) => update('assigneeId', event.target.value)}
          options={engineers.map((engineer) => ({ value: engineer._id, label: `${engineer.name} · ${engineer.email}` }))}
          placeholder={engineers.length ? 'Leave unassigned' : 'No engineer accounts yet'}
          hint="Only admins can assign incidents. Engineers can view it unassigned."
          disabled={engineers.length === 0}
        />
      )}

      <div className="form-card__footer">
        <Button type="submit" loading={loading} disabled={loading}>
          {loading ? 'Creating incident…' : 'Create incident'}
        </Button>
        <p className="form-card__note">
          Status starts as <strong>Open</strong>. The deadline is calculated automatically.
        </p>
      </div>
    </form>
  );
}
