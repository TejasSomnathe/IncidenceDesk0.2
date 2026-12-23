import { useCallback, useEffect, useState } from 'react';
import { listServices, createService, updateService } from '../api/serviceApi';
import { getErrorMessage } from '../api/axios';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { formatDateTime } from '../utils/formatDate';
import { validateService } from '../utils/validators';

const emptyForm = { name: '', description: '' };

export default function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');

  // Create / edit modal state.
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Activation toggle confirmation.
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Admins see inactive services too, so they can reactivate them.
      const list = await listServices({ includeInactive: true });
      setServices(list);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load services.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(service) {
    setEditing(service);
    setForm({ name: service.name, description: service.description || '' });
    setFormErrors({});
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(event) {
    event.preventDefault();
    const validation = validateService(form);
    setFormErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    setFormError('');
    const payload = { name: form.name.trim(), description: form.description.trim() };
    try {
      if (editing) {
        const updated = await updateService(editing._id, payload);
        setServices((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
        setNotice(`Service "${updated.name}" updated.`);
      } else {
        const created = await createService(payload);
        setServices((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
        setNotice(`Service "${created.name}" created.`);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not save the service.'));
    } finally {
      setSaving(false);
    }
  }

  async function confirmToggle() {
    if (!toggleTarget) return;
    setToggling(true);
    setError('');
    try {
      const updated = await updateService(toggleTarget._id, { isActive: !toggleTarget.isActive });
      setServices((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
      setNotice(`Service "${updated.name}" is now ${updated.isActive ? 'active' : 'inactive'}.`);
      setToggleTarget(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not change the service status.'));
      setToggleTarget(null);
    } finally {
      setToggling(false);
    }
  }

  const searchText = search.trim().toLowerCase();
  const visibleServices = services.filter(
    (service) =>
      !searchText ||
      service.name.toLowerCase().includes(searchText) ||
      (service.description || '').toLowerCase().includes(searchText)
  );

  return (
    <div className="page">
      <div className="page__intro page__intro--row">
        <div>
          <h2 className="page__heading">Services</h2>
          <p className="page__subheading">
            Manage the catalog of services that incidents can be reported against. Admin only.
          </p>
        </div>
        <Button onClick={openCreate}>Add service</Button>
      </div>

      {notice && (
        <p className="notice notice--success" role="status">
          {notice}
        </p>
      )}

      <section className="panel panel--table">
        <div className="services-toolbar">
          <Input
            label="Search services"
            type="search"
            placeholder="Search by name or description"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <p className="services-toolbar__count">
            {visibleServices.length} of {services.length} services
          </p>
        </div>

        {loading ? (
          <Loader label="Loading services…" />
        ) : error && services.length === 0 ? (
          <ErrorMessage message={error} onRetry={load} />
        ) : visibleServices.length === 0 ? (
          <EmptyState
            title={services.length === 0 ? 'No services yet' : 'No services match this search'}
            description={
              services.length === 0
                ? 'Add the first service so incidents can be reported against it.'
                : 'Try a different search term.'
            }
            action={services.length === 0 ? <Button onClick={openCreate}>Add service</Button> : null}
          />
        ) : (
          <>
            {error && <ErrorMessage message={error} />}
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Service</th>
                    <th scope="col">Description</th>
                    <th scope="col">Status</th>
                    <th scope="col">Last updated</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleServices.map((service) => (
                    <tr key={service._id} className="data-table__row data-table__row--static">
                      <td data-label="Service" className="data-table__title">
                        {service.name}
                      </td>
                      <td data-label="Description" className="data-table__description">
                        {service.description || <span className="muted">No description</span>}
                      </td>
                      <td data-label="Status">
                        <span className={`badge ${service.isActive ? 'badge--active' : 'badge--inactive'}`}>
                          <span className="badge__dot" aria-hidden="true" />
                          {service.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td data-label="Last updated" className="nowrap">
                        {formatDateTime(service.updatedAt)}
                      </td>
                      <td data-label="Actions" className="data-table__actions">
                        <div className="row-actions">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(service)}>
                            Edit
                          </Button>
                          <Button
                            variant={service.isActive ? 'ghost' : 'secondary'}
                            size="sm"
                            onClick={() => setToggleTarget(service)}
                          >
                            {service.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <Modal
        open={modalOpen}
        title={editing ? `Edit ${editing.name}` : 'Add service'}
        onClose={saving ? undefined : () => setModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="service-form" loading={saving}>
              {editing ? 'Save changes' : 'Create service'}
            </Button>
          </>
        }
      >
        {formError && <ErrorMessage message={formError} />}
        <form id="service-form" onSubmit={handleSave} noValidate className="service-form">
          <Input
            label="Service name"
            required
            value={form.name}
            onChange={(event) => {
              setForm((prev) => ({ ...prev, name: event.target.value }));
              setFormErrors((prev) => ({ ...prev, name: undefined }));
            }}
            error={formErrors.name}
            maxLength={80}
            placeholder="For example: Payment Gateway"
            autoFocus
          />
          <div className="field">
            <label htmlFor="service-description" className="field__label">
              Description
            </label>
            <textarea
              id="service-description"
              className={`textarea ${formErrors.description ? 'is-invalid' : ''}`}
              rows={4}
              maxLength={500}
              placeholder="What does this service do?"
              value={form.description}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, description: event.target.value }));
                setFormErrors((prev) => ({ ...prev, description: undefined }));
              }}
            />
            {formErrors.description && (
              <p className="field__error" role="alert">
                {formErrors.description}
              </p>
            )}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? 'Deactivate service' : 'Activate service'}
        message={
          toggleTarget?.isActive
            ? `Deactivate "${toggleTarget?.name}"? Engineers will no longer be able to select it for new incidents. Existing incidents keep their reference to it.`
            : `Activate "${toggleTarget?.name}"? It will be available for new incidents again.`
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate' : 'Activate'}
        tone={toggleTarget?.isActive ? 'danger' : 'primary'}
        loading={toggling}
        onConfirm={confirmToggle}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}
