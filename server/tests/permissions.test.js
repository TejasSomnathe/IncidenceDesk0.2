const request = require('supertest');
const {
  app,
  createAdmin,
  createEngineer,
  createService,
  createUser,
  auth,
  makeIncident,
} = require('./helpers');
const { calculateDueAt, HOUR_MS } = require('../src/utils/sla');

async function setupIncident(overrides = {}) {
  const { user: engineer } = await createEngineer('Assigned Engineer');
  const service = await createService();
  const incident = await makeIncident({ service, reportedBy: engineer, assignee: engineer, ...overrides });
  return { engineer, service, incident };
}

describe('Assignment', () => {
  test('admin assigns an engineer and a timeline entry is appended', async () => {
    const { token: adminToken, user: admin } = await createAdmin();
    const { user: engineer } = await createEngineer('Target Engineer');
    const { user: reporter } = await createEngineer('Reporter');
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: reporter });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: engineer._id.toString() });

    expect(res.status).toBe(200);
    expect(res.body.data.incident.assignee._id).toBe(engineer._id.toString());
    const last = res.body.data.incident.timeline.at(-1);
    expect(last.action).toBe('INCIDENT_ASSIGNED');
    expect(last.by._id).toBe(admin._id.toString());
    expect(last.note).toMatch(/Target Engineer/);
  });

  test('engineer cannot assign incidents', async () => {
    const { token: engineerToken } = await createEngineer();
    const { engineer, incident } = await setupIncident();

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set(auth(engineerToken))
      .send({ assigneeId: engineer._id.toString() });

    expect(res.status).toBe(403);
  });

  test('assigning an invalid or non-engineer user is rejected', async () => {
    const { token: adminToken } = await createAdmin();
    const { incident } = await setupIncident();

    const invalid = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: 'not-an-id' });
    expect(invalid.status).toBe(400);

    const missing = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: '64b7f0c2f1a2b3c4d5e6f7a8' });
    expect(missing.status).toBe(404);

    const { user: otherAdmin } = await createUser({ role: 'admin' });
    const assignAdmin = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: otherAdmin._id.toString() });
    expect(assignAdmin.status).toBe(400);
  });

  test('closed incident cannot be assigned', async () => {
    const { token: adminToken } = await createAdmin();
    const { incident } = await setupIncident({ status: 'Closed', resolvedAt: new Date() });
    const { user: newEngineer } = await createEngineer();

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: newEngineer._id.toString() });

    expect(res.status).toBe(409);
  });
});

describe('Severity changes', () => {
  test('admin changes severity and dueAt is recalculated from original createdAt', async () => {
    const { token: adminToken, user: admin } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const createdAt = new Date(Date.now() - 10 * HOUR_MS); // created 10 hours ago
    const incident = await makeIncident({ service, reportedBy: engineer, severity: 'SEV3', createdAt });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/severity`)
      .set(auth(adminToken))
      .send({ severity: 'SEV1' });

    expect(res.status).toBe(200);
    const updated = res.body.data.incident;
    expect(updated.severity).toBe('SEV1');
    // Original createdAt + 4h (not "now + 4h").
    expect(new Date(updated.dueAt).getTime()).toBe(createdAt.getTime() + 4 * HOUR_MS);
    const last = updated.timeline.at(-1);
    expect(last.action).toBe('SEVERITY_CHANGED');
    expect(last.by._id).toBe(admin._id.toString());
  });

  test('engineer cannot change severity', async () => {
    const { token: engineerToken } = await createEngineer();
    const { incident } = await setupIncident({ severity: 'SEV3' });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/severity`)
      .set(auth(engineerToken))
      .send({ severity: 'SEV1' });

    expect(res.status).toBe(403);
  });

  test('closed incident rejects severity change', async () => {
    const { token: adminToken } = await createAdmin();
    const { incident } = await setupIncident({ status: 'Closed', resolvedAt: new Date() });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/severity`)
      .set(auth(adminToken))
      .send({ severity: 'SEV1' });

    expect(res.status).toBe(409);
  });

  test('invalid severity is rejected', async () => {
    const { token: adminToken } = await createAdmin();
    const { incident } = await setupIncident();

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/severity`)
      .set(auth(adminToken))
      .send({ severity: 'CRITICAL' });

    expect(res.status).toBe(400);
  });

  test('SLA deadlines for each severity are calculated from createdAt', () => {
    const createdAt = new Date('2026-03-01T00:00:00.000Z');
    expect(calculateDueAt(createdAt, 'SEV1').toISOString()).toBe('2026-03-01T04:00:00.000Z');
    expect(calculateDueAt(createdAt, 'SEV2').toISOString()).toBe('2026-03-02T00:00:00.000Z');
    expect(calculateDueAt(createdAt, 'SEV3').toISOString()).toBe('2026-03-04T00:00:00.000Z');
  });
});

describe('Status transitions', () => {
  test('Open to Investigating requires an assigned engineer', async () => {
    const { token: adminToken } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: engineer, assignee: null });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(adminToken))
      .send({ status: 'Investigating' });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/assign/i);
  });

  test('Open to Investigating succeeds for the assigned engineer', async () => {
    const { token, user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: engineer, assignee: engineer });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(token))
      .send({ status: 'Investigating' });

    expect(res.status).toBe(200);
    expect(res.body.data.incident.status).toBe('Investigating');
    const last = res.body.data.incident.timeline.at(-1);
    expect(last.action).toBe('STATUS_CHANGED');
    expect(last.by._id).toBe(engineer._id.toString());
  });

  test('Investigating to Resolved sets resolvedAt', async () => {
    const { token, user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: engineer, assignee: engineer, status: 'Investigating' });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(token))
      .send({ status: 'Resolved' });

    expect(res.status).toBe(200);
    expect(res.body.data.incident.status).toBe('Resolved');
    expect(res.body.data.incident.resolvedAt).toBeTruthy();
  });

  test('Resolved to Closed succeeds for admin and preserves resolvedAt', async () => {
    const { token: adminToken } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const resolvedAt = new Date(Date.now() - HOUR_MS);
    const incident = await makeIncident({
      service,
      reportedBy: engineer,
      assignee: engineer,
      status: 'Resolved',
      resolvedAt,
    });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(adminToken))
      .send({ status: 'Closed' });

    expect(res.status).toBe(200);
    expect(res.body.data.incident.status).toBe('Closed');
    expect(new Date(res.body.data.incident.resolvedAt).getTime()).toBe(resolvedAt.getTime());
  });

  test('Reopening requires a non-empty note and clears resolvedAt', async () => {
    const { token: adminToken } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({
      service,
      reportedBy: engineer,
      assignee: engineer,
      status: 'Resolved',
      resolvedAt: new Date(),
    });

    const noNote = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(adminToken))
      .send({ status: 'Investigating' });
    expect(noNote.status).toBe(400);
    expect(noNote.body.error.message).toMatch(/reopening note/i);

    const blankNote = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(adminToken))
      .send({ status: 'Investigating', note: '   ' });
    expect(blankNote.status).toBe(400);

    const reopened = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(adminToken))
      .send({ status: 'Investigating', note: 'Root cause was incomplete.' });

    expect(reopened.status).toBe(200);
    const updated = reopened.body.data.incident;
    expect(updated.status).toBe('Investigating');
    expect(updated.resolvedAt).toBeNull();
    const actions = updated.timeline.map((entry) => entry.action);
    expect(actions[0]).toBe('INCIDENT_CREATED');
    expect(actions.at(-1)).toBe('INCIDENT_REOPENED');
    expect(updated.timeline.at(-1).note).toBe('Root cause was incomplete.');
  });

  test.each([
    ['Open', 'Resolved'],
    ['Open', 'Closed'],
    ['Investigating', 'Closed'],
    ['Investigating', 'Open'],
    ['Open', 'Open'],
  ])('admin cannot perform invalid transition %s -> %s', async (from, to) => {
    const { token: adminToken } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: engineer, assignee: engineer, status: from });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(adminToken))
      .send({ status: to });

    expect(res.status).toBe(400);
  });

  test('closed incident rejects every status change, including reopening-like changes', async () => {
    const { token: adminToken } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({
      service,
      reportedBy: engineer,
      assignee: engineer,
      status: 'Closed',
      resolvedAt: new Date(),
    });

    for (const target of ['Open', 'Investigating', 'Resolved']) {
      const res = await request(app)
        .patch(`/api/incidents/${incident._id}/status`)
        .set(auth(adminToken))
        .send({ status: target, note: 'attempt' });
      expect(res.status).toBe(409);
    }
  });

  test('engineer cannot change status of an incident assigned to another engineer', async () => {
    const { token: otherToken } = await createEngineer('Other Engineer');
    const { user: owner } = await createEngineer('Owner Engineer');
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: owner, assignee: owner });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(otherToken))
      .send({ status: 'Investigating' });

    expect(res.status).toBe(403);
  });

  test('engineer cannot change status of an unassigned incident', async () => {
    const { token } = await createEngineer();
    const { user: reporter } = await createEngineer('Reporter');
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: reporter, assignee: null });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(token))
      .send({ status: 'Investigating' });

    expect(res.status).toBe(403);
  });

  test('engineer cannot reopen a resolved incident', async () => {
    const { token, user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({
      service,
      reportedBy: engineer,
      assignee: engineer,
      status: 'Resolved',
      resolvedAt: new Date(),
    });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(token))
      .send({ status: 'Investigating', note: 'Trying to reopen' });

    expect(res.status).toBe(403);
  });

  test('engineer cannot close a resolved incident', async () => {
    const { token, user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({
      service,
      reportedBy: engineer,
      assignee: engineer,
      status: 'Resolved',
      resolvedAt: new Date(),
    });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(token))
      .send({ status: 'Closed' });

    expect(res.status).toBe(403);
  });

  test('admin can move an assigned incident through the full lifecycle', async () => {
    const { token: adminToken } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const incident = await makeIncident({ service, reportedBy: engineer, assignee: engineer });

    const investigating = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(adminToken))
      .send({ status: 'Investigating' });
    expect(investigating.status).toBe(200);

    const resolved = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(adminToken))
      .send({ status: 'Resolved', note: 'Fixed by rollback' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.incident.resolvedAt).toBeTruthy();

    const closed = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(adminToken))
      .send({ status: 'Closed' });
    expect(closed.status).toBe(200);
  });

  test('invalid target status value is rejected', async () => {
    const { token: adminToken } = await createAdmin();
    const { incident } = await setupIncident();

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set(auth(adminToken))
      .send({ status: 'Deleted' });

    expect(res.status).toBe(400);
  });

  test('GET /api/users is admin only and returns engineers without password hashes', async () => {
    const admin = await createAdmin();
    const engineer = await createEngineer('Listed Engineer');

    const forbidden = await request(app).get('/api/users').set(auth(engineer.token));
    expect(forbidden.status).toBe(403);

    const res = await request(app).get('/api/users').set(auth(admin.token));
    expect(res.status).toBe(200);
    // Only engineer accounts, never admins.
    expect(res.body.data.users.every((u) => u.role === 'engineer')).toBe(true);
    expect(res.body.data.users.some((u) => u.email === engineer.user.email)).toBe(true);
    expect(res.body.data.users.every((u) => u.passwordHash === undefined)).toBe(true);
  });
});
