const request = require('supertest');
const mongoose = require('mongoose');
const { app, createAdmin, createEngineer, createService, createUser, auth } = require('./helpers');
const Incident = require('../src/models/Incident');
const { HOUR_MS } = require('../src/utils/sla');
const { makeIncident } = require('./helpers');

const validBody = (service) => ({
  title: 'Payment gateway returns 500',
  description: 'Customers cannot complete card payments.',
  service: service._id.toString(),
  severity: 'SEV1',
});

describe('Incident creation', () => {
  test('creates a valid incident with server-generated fields', async () => {
    const { user: engineer, token } = await createEngineer();
    const service = await createService();

    const before = Date.now();
    const res = await request(app).post('/api/incidents').set(auth(token)).send(validBody(service));
    const after = Date.now();

    expect(res.status).toBe(201);
    const incident = res.body.data.incident;
    expect(incident.status).toBe('Open');
    expect(incident.severity).toBe('SEV1');
    expect(incident.reportedBy._id).toBe(engineer._id.toString());
    expect(incident.assignee).toBeNull();
    expect(incident.resolvedAt).toBeNull();
    expect(incident.timeline).toHaveLength(1);
    expect(incident.timeline[0].action).toBe('INCIDENT_CREATED');
    expect(incident.timeline[0].by._id).toBe(engineer._id.toString());

    // SEV1 = 4 hours from createdAt.
    const createdAt = new Date(incident.createdAt).getTime();
    const dueAt = new Date(incident.dueAt).getTime();
    expect(dueAt - createdAt).toBe(4 * HOUR_MS);
    expect(createdAt).toBeGreaterThanOrEqual(before - 1000);
    expect(createdAt).toBeLessThanOrEqual(after + 1000);
  });

  test('ignores protected fields supplied by the client', async () => {
    const { user: admin, token: adminToken } = await createAdmin();
    const { user: engineer, token } = await createEngineer();
    const service = await createService();

    const res = await request(app)
      .post('/api/incidents')
      .set(auth(token))
      .send({
        ...validBody(service),
        status: 'Closed',
        reportedBy: admin._id.toString(),
        dueAt: '2000-01-01T00:00:00.000Z',
        resolvedAt: '2000-01-01T00:00:00.000Z',
        timeline: [{ action: 'NOTE_ADDED', note: 'Forged entry' }],
      });

    expect(res.status).toBe(201);
    const incident = res.body.data.incident;
    expect(incident.status).toBe('Open');
    expect(incident.reportedBy._id).toBe(engineer._id.toString());
    expect(incident.resolvedAt).toBeNull();
    expect(new Date(incident.dueAt).getFullYear()).not.toBe(2000);
    expect(incident.timeline).toHaveLength(1);
    expect(incident.timeline[0].action).toBe('INCIDENT_CREATED');
  });

  test('admin can supply an optional assignee and an assignment timeline entry is added', async () => {
    const { token: adminToken } = await createAdmin();
    const { user: engineer } = await createEngineer('Assigned Engineer');
    const service = await createService();

    const res = await request(app)
      .post('/api/incidents')
      .set(auth(adminToken))
      .send({ ...validBody(service), assigneeId: engineer._id.toString() });

    expect(res.status).toBe(201);
    const incident = res.body.data.incident;
    expect(incident.assignee._id).toBe(engineer._id.toString());
    expect(incident.timeline.map((e) => e.action)).toEqual(['INCIDENT_CREATED', 'INCIDENT_ASSIGNED']);
  });

  test('engineer cannot supply an assignee at creation', async () => {
    const { token } = await createEngineer();
    const { user: other } = await createEngineer('Other Engineer');
    const service = await createService();

    const res = await request(app)
      .post('/api/incidents')
      .set(auth(token))
      .send({ ...validBody(service), assigneeId: other._id.toString() });

    expect(res.status).toBe(403);
  });

  test('rejects a missing title', async () => {
    const { token } = await createEngineer();
    const service = await createService();
    const body = validBody(service);
    delete body.title;

    const res = await request(app).post('/api/incidents').set(auth(token)).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/title is required/i);
  });

  test('rejects an invalid severity', async () => {
    const { token } = await createEngineer();
    const service = await createService();

    const res = await request(app)
      .post('/api/incidents')
      .set(auth(token))
      .send({ ...validBody(service), severity: 'SEV4' });
    expect(res.status).toBe(400);
  });

  test('rejects an invalid service id', async () => {
    const { token } = await createEngineer();

    const res = await request(app)
      .post('/api/incidents')
      .set(auth(token))
      .send({ ...validBody({ _id: 'not-an-object-id' }) });
    expect(res.status).toBe(400);
  });

  test('rejects a service that does not exist', async () => {
    const { token } = await createEngineer();

    const res = await request(app)
      .post('/api/incidents')
      .set(auth(token))
      .send(validBody({ _id: new mongoose.Types.ObjectId().toString() }));
    expect(res.status).toBe(404);
  });

  test('rejects an unauthenticated create request', async () => {
    const service = await createService();
    const res = await request(app).post('/api/incidents').send(validBody(service));
    expect(res.status).toBe(401);
  });
});

describe('Incident listing', () => {
  async function seedThree() {
    const { user: reporter } = await createEngineer();
    const payment = await createService({ name: 'Payment Gateway' });
    const authService = await createService({ name: 'Auth API' });
    const incidents = [];
    incidents.push(
      await makeIncident({ service: payment, reportedBy: reporter, severity: 'SEV1', title: 'Payment failure (urgent)' })
    );
    incidents.push(
      await makeIncident({ service: authService, reportedBy: reporter, severity: 'SEV3', title: 'Login latency' })
    );
    incidents.push(
      await makeIncident({ service: payment, reportedBy: reporter, severity: 'SEV2', title: 'Refund delay', status: 'Investigating' })
    );
    return { reporter, payment, authService, incidents };
  }

  test('returns paginated incidents with metadata', async () => {
    const { token } = await createEngineer();
    await seedThree();

    const res = await request(app).get('/api/incidents?page=1&limit=2').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(2);
    expect(res.body.data.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });

    const page2 = await request(app).get('/api/incidents?page=2&limit=2').set(auth(token));
    expect(page2.body.data.items).toHaveLength(1);
  });

  test('rejects invalid pagination values', async () => {
    const { token } = await createEngineer();

    expect((await request(app).get('/api/incidents?page=0').set(auth(token))).status).toBe(400);
    expect((await request(app).get('/api/incidents?page=abc').set(auth(token))).status).toBe(400);
    expect((await request(app).get('/api/incidents?limit=101').set(auth(token))).status).toBe(400);
    expect((await request(app).get('/api/incidents?limit=0').set(auth(token))).status).toBe(400);
  });

  test('filters by status, severity and service', async () => {
    const { token } = await createAdmin();
    const { payment } = await seedThree();

    const byStatus = await request(app).get('/api/incidents?status=Investigating').set(auth(token));
    expect(byStatus.body.data.items).toHaveLength(1);
    expect(byStatus.body.data.items[0].title).toBe('Refund delay');

    const bySeverity = await request(app).get('/api/incidents?severity=SEV1').set(auth(token));
    expect(bySeverity.body.data.items).toHaveLength(1);
    expect(bySeverity.body.data.items[0].title).toBe('Payment failure (urgent)');

    const byService = await request(app)
      .get(`/api/incidents?service=${payment._id}`)
      .set(auth(token));
    expect(byService.body.data.items).toHaveLength(2);
  });

  test('rejects invalid filter values and unknown sort fields', async () => {
    const { token } = await createAdmin();

    expect((await request(app).get('/api/incidents?status=Nope').set(auth(token))).status).toBe(400);
    expect((await request(app).get('/api/incidents?severity=SEV9').set(auth(token))).status).toBe(400);
    expect((await request(app).get('/api/incidents?overdue=maybe').set(auth(token))).status).toBe(400);
    expect((await request(app).get('/api/incidents?sortBy=passwordHash').set(auth(token))).status).toBe(400);
    expect((await request(app).get('/api/incidents?sortOrder=sideways').set(auth(token))).status).toBe(400);
    expect((await request(app).get('/api/incidents?service=bad-id').set(auth(token))).status).toBe(400);
  });

  test('search matches title and description and escapes regex characters', async () => {
    const { token } = await createEngineer();
    await seedThree();

    const found = await request(app).get('/api/incidents?q=payment').set(auth(token));
    expect(found.body.data.items).toHaveLength(1);
    expect(found.body.data.items[0].title).toMatch(/Payment failure/i);

    // A pattern like ".*" must be treated as literal text, not as a wildcard.
    const wildcard = await request(app).get('/api/incidents?q=.*').set(auth(token));
    expect(wildcard.status).toBe(200);
    expect(wildcard.body.data.items).toHaveLength(0);
  });

  test('sorts by dueAt ascending', async () => {
    const { token } = await createAdmin();
    const { reporter } = await seedThree();
    const service = await createService();
    // SEV1 (4h) vs SEV3 (72h) created at the same time: SEV1 is due first.
    await Incident.deleteMany({});
    await makeIncident({ service, reportedBy: reporter, severity: 'SEV3', title: 'SEV3 incident' });
    await makeIncident({ service, reportedBy: reporter, severity: 'SEV1', title: 'SEV1 incident' });

    const res = await request(app)
      .get('/api/incidents?sortBy=dueAt&sortOrder=asc')
      .set(auth(token));

    expect(res.body.data.items.map((i) => i.title)).toEqual(['SEV1 incident', 'SEV3 incident']);
  });

  test('filters overdue incidents dynamically', async () => {
    const { token } = await createAdmin();
    const { reporter } = await seedThree();
    const service = await createService();
    await Incident.deleteMany({});
    const fiveHoursAgo = new Date(Date.now() - 5 * HOUR_MS);

    const overdueOpen = await makeIncident({ service, reportedBy: reporter, severity: 'SEV1', createdAt: fiveHoursAgo, title: 'Overdue open' });
    await makeIncident({ service, reportedBy: reporter, severity: 'SEV1', createdAt: fiveHoursAgo, status: 'Resolved', resolvedAt: new Date(), title: 'Resolved past due' });
    await makeIncident({ service, reportedBy: reporter, severity: 'SEV3', title: 'Fresh incident' });

    const res = await request(app).get('/api/incidents?overdue=true').set(auth(token));
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0]._id).toBe(overdueOpen._id.toString());
    expect(res.body.data.items[0].isOverdue).toBe(true);

    const notOverdue = await request(app).get('/api/incidents?overdue=false').set(auth(token));
    expect(notOverdue.body.data.items).toHaveLength(2);
  });

  test('incident detail includes populated timeline users', async () => {
    const { user: engineer, token } = await createEngineer('Detail Engineer');
    const service = await createService();
    const created = await request(app).post('/api/incidents').set(auth(token)).send(validBody(service));

    const res = await request(app)
      .get(`/api/incidents/${created.body.data.incident._id}`)
      .set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.data.incident.service.name).toBe(service.name);
    expect(res.body.data.incident.timeline[0].by.name).toBe('Detail Engineer');
    expect(res.body.data.incident.timeline[0].by.passwordHash).toBeUndefined();
  });

  test('incident detail rejects invalid and unknown ids', async () => {
    const { token } = await createEngineer();
    expect((await request(app).get('/api/incidents/not-an-id').set(auth(token))).status).toBe(400);
    expect(
      (await request(app).get(`/api/incidents/${new mongoose.Types.ObjectId()}`).set(auth(token))).status
    ).toBe(404);
  });
});

describe('Notes and timeline', () => {
  test('engineer adds a note to an incident assigned to someone else', async () => {
    const { user: reporter } = await createEngineer('Reporter');
    const { user: other } = await createEngineer('Other Engineer');
    const { user: noteAuthor, token } = await createEngineer('Note Author');
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: reporter, assignee: other });

    const res = await request(app)
      .post(`/api/incidents/${incident._id}/notes`)
      .set(auth(token))
      .send({ note: 'I can reproduce this on staging.' });

    expect(res.status).toBe(200);
    const timeline = res.body.data.incident.timeline;
    expect(timeline).toHaveLength(2);
    expect(timeline[1].action).toBe('NOTE_ADDED');
    expect(timeline[1].note).toBe('I can reproduce this on staging.');
    expect(timeline[1].by._id).toBe(noteAuthor._id.toString());
    expect(timeline[1].at).toBeTruthy();
  });

  test('admin adds a note and earlier timeline entries stay unchanged', async () => {
    const { user: admin, token } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: engineer });
    const originalEntry = incident.timeline[0].toObject();

    await request(app)
      .post(`/api/incidents/${incident._id}/notes`)
      .set(auth(token))
      .send({ note: 'Admin note' })
      .expect(200);

    const res = await request(app)
      .post(`/api/incidents/${incident._id}/notes`)
      .set(auth(token))
      .send({ note: 'Second admin note' });

    const [first, second, third] = res.body.data.incident.timeline;
    expect(first.action).toBe(originalEntry.action);
    expect(first.note).toBe(originalEntry.note);
    expect(first.by._id).toBe(engineer._id.toString());
    expect(second.by._id).toBe(admin._id.toString());
    expect(third.note).toBe('Second admin note');
  });

  test('rejects empty and excessively long notes', async () => {
    const { token } = await createEngineer();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: engineer });

    const empty = await request(app)
      .post(`/api/incidents/${incident._id}/notes`)
      .set(auth(token))
      .send({ note: '   ' });
    expect(empty.status).toBe(400);

    const tooLong = await request(app)
      .post(`/api/incidents/${incident._id}/notes`)
      .set(auth(token))
      .send({ note: 'x'.repeat(2001) });
    expect(tooLong.status).toBe(400);
  });

  test('closed incidents reject notes', async () => {
    const { token } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({
      service,
      reportedBy: engineer,
      status: 'Closed',
      resolvedAt: new Date(),
    });

    const res = await request(app)
      .post(`/api/incidents/${incident._id}/notes`)
      .set(auth(token))
      .send({ note: 'Should not be accepted' });

    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/read-only/i);
  });

  test('there is no API to edit or delete timeline entries', async () => {
    const { token } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: engineer });

    const deleteRes = await request(app)
      .delete(`/api/incidents/${incident._id}/notes`)
      .set(auth(token));
    const patchRes = await request(app)
      .patch(`/api/incidents/${incident._id}/timeline/0`)
      .set(auth(token))
      .send({ note: 'edited' });

    expect(deleteRes.status).toBe(404);
    expect(patchRes.status).toBe(404);
  });
});

describe('Optimistic concurrency', () => {
  test('a stale save fails with VersionError instead of overwriting newer changes', async () => {
    const { user: engineer, token } = await createEngineer();
    const service = await createService();
    const created = await request(app)
      .post('/api/incidents')
      .set(auth(token))
      .send(validBody(service));
    const id = created.body.data.incident._id;

    // Two requests load the same version of the document.
    const copyA = await Incident.findById(id);
    const copyB = await Incident.findById(id);

    // Request A adds a note and saves first.
    copyA.timeline.push({ action: 'NOTE_ADDED', note: 'From request A', by: engineer._id, at: new Date() });
    await copyA.save();

    // Request B (based on the old __v) also adds a note. It must fail.
    copyB.timeline.push({ action: 'NOTE_ADDED', note: 'From request B', by: engineer._id, at: new Date() });
    await expect(copyB.save()).rejects.toMatchObject({ name: 'VersionError' });

    const fresh = await Incident.findById(id);
    const notes = fresh.timeline.filter((entry) => entry.action === 'NOTE_ADDED');
    expect(notes.map((n) => n.note)).toEqual(['From request A']);
  });
});
