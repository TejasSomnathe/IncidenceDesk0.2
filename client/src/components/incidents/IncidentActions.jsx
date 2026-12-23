import { useEffect, useState } from 'react';
import Button from '../common/Button';
import Select from '../common/Select';
import Modal from '../common/Modal';
import ConfirmDialog from '../common/ConfirmDialog';
import ErrorMessage from '../common/ErrorMessage';
import { getErrorMessage } from '../../api/axios';
import {
  assignIncident,
  changeIncidentSeverity,
  changeIncidentStatus,
  addIncidentNote,
} from '../../api/incidentApi';
import { SEVERITIES, SEVERITY_DESCRIPTIONS, STATUS_ACTION_LABELS } from '../../utils/constants';
import {
  isAdmin,
  canAssign,
  canChangeSeverity,
  canAddNote,
  availableNextStatuses,
  closedIncidentMessage,
} from '../../utils/permissions';

/**
 * All write actions for an incident. Every button calls the real API;
 * the backend re-checks role, ownership and the status lifecycle.
 */
export default function IncidentActions({ incident, user, engineers, onUpdated }) {
  const [selectedAssignee, setSelectedAssignee] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState(incident.severity);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenNote, setReopenNote] = useState('');
  const [reopenError, setReopenError] = useState('');
  const [closeOpen, setCloseOpen] = useState(false);

  // Reset the local selections when a different incident is loaded or the incident changes.
  useEffect(() => {
    setSelectedAssignee(incident.assignee?._id || '');
    setSelectedSeverity(incident.severity);
    setActionError('');
    setActionSuccess('');
  }, [incident._id, incident.assignee?._id, incident.severity]);

  const isClosed = incident.status === 'Closed';
  const admin = isAdmin(user);
  const nextStatuses = availableNextStatuses(user, incident);

  async function run(key, action, successMessage) {
    setBusy(key);
    setActionError('');
    setActionSuccess('');
    try {
      const updated = await action();
      onUpdated(updated);
      setActionSuccess(successMessage);
      return true;
    } catch (err) {
      setActionError(getErrorMessage(err));
      return false;
    } finally {
      setBusy(null);
    }
  }

  function handleStatusClick(nextStatus) {
    if (nextStatus === 'Investigating' && incident.status === 'Resolved') {
      // Reopening always needs an explanation note.
      setReopenNote('');
      setReopenError('');
      setReopenOpen(true);
      return;
    }
    if (nextStatus === 'Closed') {
      setCloseOpen(true);
      return;
    }
    run('status', () => changeIncidentStatus(incident._id, nextStatus), `Status changed to ${nextStatus}.`);
  }

  async function confirmReopen() {
    const trimmed = reopenNote.trim();
    if (!trimmed) {
      setReopenError('A reopening note is required.');
      return;
    }
    const ok = await run(
      'reopen',
      () => changeIncidentStatus(incident._id, 'Investigating', trimmed),
      'Incident reopened and moved to Investigating.'
    );
    if (ok) setReopenOpen(false);
  }

  async function confirmClose() {
    const ok = await run('close', () => changeIncidentStatus(incident._id, 'Closed'), 'Incident closed. It is now read-only.');
    if (ok) setCloseOpen(false);
  }

  function handleAddNote(event) {
    event.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) {
      setActionError('Write a note before submitting.');
      return;
    }
    run(
      'note',
      async () => {
        const updated = await addIncidentNote(incident._id, trimmed);
        setNote('');
        return updated;
      },
      'Note added to the timeline.'
    );
  }

  return (
    <section className="panel actions-panel" aria-labelledby="actions-heading">
      <div className="panel__header">
        <h2 id="actions-heading" className="panel__title">
          Actions
        </h2>
      </div>

      {isClosed && <p className="notice notice--info">{closedIncidentMessage()}</p>}
      {actionError && <ErrorMessage message={actionError} />}
      {actionSuccess && (
        <p className="notice notice--success" role="status">
          {actionSuccess}
        </p>
      )}

      {!isClosed && (
        <div className="action-groups">
          {canAssign(user) && (
            <div className="action-group">
              <h3 className="action-group__title">Assignment</h3>
              <div className="action-row">
                <Select
                  label="Engineer"
                  value={selectedAssignee}
                  onChange={(event) => setSelectedAssignee(event.target.value)}
                  options={engineers.map((engineer) => ({
                    value: engineer._id,
                    label: `${engineer.name} · ${engineer.email}`,
                  }))}
                  placeholder={engineers.length ? 'Select an engineer' : 'No engineer accounts yet'}
                  disabled={engineers.length === 0}
                  className="action-row__grow"
                />
                <Button
                  variant="secondary"
                  onClick={() =>
                    run('assign', () => assignIncident(incident._id, selectedAssignee), 'Incident assigned.')
                  }
                  loading={busy === 'assign'}
                  disabled={!selectedAssignee || selectedAssignee === (incident.assignee?._id || '')}
                >
                  {incident.assignee ? 'Reassign' : 'Assign'}
                </Button>
              </div>
              {engineers.length === 0 && (
                <p className="field__hint">Engineer accounts appear here after they register.</p>
              )}
            </div>
          )}

          {canChangeSeverity(user) && (
            <div className="action-group">
              <h3 className="action-group__title">Severity</h3>
              <div className="action-row">
                <Select
                  label="Severity level"
                  value={selectedSeverity}
                  onChange={(event) => setSelectedSeverity(event.target.value)}
                  options={SEVERITIES.map((severity) => ({
                    value: severity,
                    label: `${severity} — ${SEVERITY_DESCRIPTIONS[severity]}`,
                  }))}
                  className="action-row__grow"
                />
                <Button
                  variant="secondary"
                  onClick={() =>
                    run(
                      'severity',
                      () => changeIncidentSeverity(incident._id, selectedSeverity),
                      'Severity updated. The SLA deadline was recalculated from the creation time.'
                    )
                  }
                  loading={busy === 'severity'}
                  disabled={selectedSeverity === incident.severity}
                >
                  Update severity
                </Button>
              </div>
              <p className="field__hint">Changing severity recalculates the deadline from the original creation time.</p>
            </div>
          )}

          <div className="action-group">
            <h3 className="action-group__title">Status</h3>
            {nextStatuses.length > 0 ? (
              <div className="action-buttons">
                {nextStatuses.map((nextStatus) => {
                  const needsAssignee = nextStatus === 'Investigating' && incident.status === 'Open' && !incident.assignee;
                  const variant = nextStatus === 'Closed' ? 'danger' : nextStatus === 'Resolved' ? 'success' : 'primary';
                  const label =
                    nextStatus === 'Investigating' && incident.status === 'Resolved'
                      ? 'Reopen incident'
                      : STATUS_ACTION_LABELS[nextStatus];
                  return (
                    <Button
                      key={nextStatus}
                      variant={variant}
                      onClick={() => handleStatusClick(nextStatus)}
                      disabled={needsAssignee}
                      loading={busy === 'status' || busy === 'reopen' || busy === 'close'}
                      title={needsAssignee ? 'Assign an engineer before moving to Investigating' : undefined}
                    >
                      {label}
                    </Button>
                  );
                })}
              </div>
            ) : (
              <p className="field__hint">
                {admin
                  ? 'No status changes are available for this incident.'
                  : 'Only the assigned engineer or an admin can change the status. Only admins can close or reopen incidents.'}
              </p>
            )}
            {nextStatuses.includes('Investigating') && incident.status === 'Open' && !incident.assignee && (
              <p className="field__hint field__hint--warning">
                An incident must be assigned to an engineer before it can move to Investigating.
              </p>
            )}
            {incident.status === 'Resolved' && !admin && (
              <p className="field__hint">Only admins can close or reopen resolved incidents.</p>
            )}
          </div>

          {canAddNote(user, incident) && (
            <div className="action-group">
              <h3 className="action-group__title">Internal note</h3>
              <form onSubmit={handleAddNote}>
                <label htmlFor="incident-note" className="field__label">
                  Add a note to the timeline
                </label>
                <textarea
                  id="incident-note"
                  className="textarea"
                  rows={3}
                  maxLength={2000}
                  placeholder="Share findings, mitigation steps or updates for the team."
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
                <div className="action-row action-row--end">
                  <span className="field__hint">{note.trim().length} / 2000</span>
                  <Button type="submit" variant="secondary" loading={busy === 'note'} disabled={!note.trim()}>
                    Add note
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      <Modal
        open={reopenOpen}
        title="Reopen incident"
        onClose={busy === 'reopen' ? undefined : () => setReopenOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReopenOpen(false)} disabled={busy === 'reopen'}>
              Cancel
            </Button>
            <Button onClick={confirmReopen} loading={busy === 'reopen'}>
              Reopen incident
            </Button>
          </>
        }
      >
        <p className="confirm-message">
          Reopening moves the incident back to <strong>Investigating</strong> and clears its resolved time.
        </p>
        <div className="field">
          <label htmlFor="reopen-note" className="field__label">
            Reopening note<span className="field__required"> *</span>
          </label>
          <textarea
            id="reopen-note"
            className={`textarea ${reopenError ? 'is-invalid' : ''}`}
            rows={4}
            maxLength={2000}
            placeholder="Explain why the incident is being reopened."
            value={reopenNote}
            onChange={(event) => {
              setReopenNote(event.target.value);
              setReopenError('');
            }}
          />
          {reopenError && (
            <p className="field__error" role="alert">
              {reopenError}
            </p>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={closeOpen}
        title="Close incident"
        message="Closing makes the incident permanently read-only. No further status changes, assignments, severity changes or notes will be allowed."
        confirmLabel="Close incident"
        tone="danger"
        loading={busy === 'close'}
        onConfirm={confirmClose}
        onCancel={() => setCloseOpen(false)}
      />
    </section>
  );
}
