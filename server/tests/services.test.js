const request = require('supertest');
const { app, createAdmin, createEngineer, createService, auth } = require('./helpers');

describe('Services management', () => {
  test('admin creates a service', async () => {
    const { token } = await createAdmin();

    const res = await request(app)
      .post('/api/services')
      .set(auth(token))
      .send({ name: 'Authentication API', description: 'Login and tokens' });

    expect(res.status).toBe(201);
    expect(res.body.data.service.name).toBe('Authentication API');
    expect(res.body.data.service.nameKey).toBe('authentication api');
    expect(res.body.data.service.isActive).toBe(true);
  });

  test('engineer cannot create a service', async () => {
    const { token } = await createEngineer();

    const res = await request(app)
      .post('/api/services')
      .set(auth(token))
      .send({ name: 'Forbidden Service' });

    expect(res.status).toBe(403);
  });

  test('unauthenticated users cannot list services', async () => {
    const res = await request(app).get('/api/services');
    expect(res.status).toBe(401);
  });

  test('admin updates service name, description and activation status', async () => {
    const { token } = await createAdmin();
    const service = await createService({ name: 'Old Name' });

    const res = await request(app)
      .patch(`/api/services/${service._id}`)
      .set(auth(token))
      .send({ name: 'New Name', description: 'Updated description', isActive: false });

    expect(res.status).toBe(200);
    expect(res.body.data.service.name).toBe('New Name');
    expect(res.body.data.service.nameKey).toBe('new name');
    expect(res.body.data.service.description).toBe('Updated description');
    expect(res.body.data.service.isActive).toBe(false);
  });

  test('engineer cannot update a service', async () => {
    const { token } = await createEngineer();
    const service = await createService();

    const res = await request(app)
      .patch(`/api/services/${service._id}`)
      .set(auth(token))
      .send({ name: 'Hacked Name' });

    expect(res.status).toBe(403);
  });

  test('duplicate normalized service name is rejected with 409', async () => {
    const { token } = await createAdmin();
    await createService({ name: 'Payment Gateway' });

    const res = await request(app)
      .post('/api/services')
      .set(auth(token))
      .send({ name: '  payment   GATEWAY  ' });

    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already exists/i);
  });

  test('updating a service to a duplicate name is rejected with 409', async () => {
    const { token } = await createAdmin();
    await createService({ name: 'Notification Service' });
    const other = await createService({ name: 'Order API' });

    const res = await request(app)
      .patch(`/api/services/${other._id}`)
      .set(auth(token))
      .send({ name: 'notification service' });

    expect(res.status).toBe(409);
  });

  test('deactivated service is hidden from regular listing but visible to admin with includeInactive', async () => {
    const admin = await createAdmin();
    const engineer = await createEngineer();
    const active = await createService({ name: 'Active Service' });
    const inactive = await createService({ name: 'Inactive Service', isActive: false });

    const engineerList = await request(app).get('/api/services').set(auth(engineer.token));
    expect(engineerList.status).toBe(200);
    expect(engineerList.body.data.services.map((s) => s.name)).toEqual([active.name]);

    const adminDefault = await request(app).get('/api/services').set(auth(admin.token));
    expect(adminDefault.body.data.services).toHaveLength(1);

    const adminAll = await request(app)
      .get('/api/services?includeInactive=true')
      .set(auth(admin.token));
    expect(adminAll.status).toBe(200);
    expect(adminAll.body.data.services.map((s) => s.name).sort()).toEqual(
      [active.name, inactive.name].sort()
    );

    const engineerInactive = await request(app)
      .get('/api/services?includeInactive=true')
      .set(auth(engineer.token));
    expect(engineerInactive.status).toBe(403);
  });

  test('admin can reactivate a service', async () => {
    const { token } = await createAdmin();
    const service = await createService({ isActive: false });

    const res = await request(app)
      .patch(`/api/services/${service._id}`)
      .set(auth(token))
      .send({ isActive: true });

    expect(res.status).toBe(200);
    expect(res.body.data.service.isActive).toBe(true);
  });

  test('new incident cannot use an inactive service', async () => {
    const { token } = await createEngineer();
    const service = await createService({ isActive: false });

    const res = await request(app)
      .post('/api/incidents')
      .set(auth(token))
      .send({
        title: 'Cannot use inactive service',
        description: 'This should be rejected by the backend.',
        service: service._id.toString(),
        severity: 'SEV2',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/inactive/i);
  });

  test('existing incidents keep their reference after the service is deactivated', async () => {
    const { token: adminToken } = await createAdmin();
    const { token: engineerToken } = await createEngineer();
    const service = await createService({ name: 'Legacy Service' });

    const created = await request(app)
      .post('/api/incidents')
      .set(auth(engineerToken))
      .send({
        title: 'Incident on service',
        description: 'The service will be deactivated afterwards.',
        service: service._id.toString(),
        severity: 'SEV3',
      });
    expect(created.status).toBe(201);

    await request(app)
      .patch(`/api/services/${service._id}`)
      .set(auth(adminToken))
      .send({ isActive: false })
      .expect(200);

    const detail = await request(app)
      .get(`/api/incidents/${created.body.data.incident._id}`)
      .set(auth(engineerToken));

    expect(detail.status).toBe(200);
    expect(detail.body.data.incident.service._id).toBe(service._id.toString());
    expect(detail.body.data.incident.service.name).toBe('Legacy Service');
  });

  test('invalid and unknown service ids are handled', async () => {
    const { token } = await createAdmin();

    const invalid = await request(app)
      .patch('/api/services/not-an-id')
      .set(auth(token))
      .send({ name: 'Whatever' });
    expect(invalid.status).toBe(400);

    const missing = await request(app)
      .patch('/api/services/64b7f0c2f1a2b3c4d5e6f7a8')
      .set(auth(token))
      .send({ name: 'Whatever' });
    expect(missing.status).toBe(404);
  });
});
