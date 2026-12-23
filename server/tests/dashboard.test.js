const request = require('supertest');
const { app, createAdmin, createEngineer, createService, auth, makeIncident } = require('./helpers');
const { HOUR_MS } = require('../src/utils/sla');

describe('Dashboard summary', () => {
  test('returns zeros and a null average when there are no incidents', async () => {
    const { token } = await createEngineer();

    const res = await request(app).get('/api/dashboard/summary').set(auth(token));

    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(data.totalIncidents).toBe(0);
    expect(data.activeCount).toBe(0);
    expect(data.openCount).toBe(0);
    expect(data.investigatingCount).toBe(0);
    expect(data.resolvedCount).toBe(0);
    expect(data.closedCount).toBe(0);
    expect(data.overdueCount).toBe(0);
    expect(data.bySeverity).toEqual({ SEV1: 0, SEV2: 0, SEV3: 0 });
    expect(data.avgResolutionHours).toBeNull();
    expect(data.recentIncidents).toEqual([]);
  });

  test('dashboard summary requires authentication', async () => {
    const res = await request(app).get('/api/dashboard/summary');
    expect(res.status).toBe(401);
  });

  test('computes real counts, distributions, overdue count and average resolution hours', async () => {
    const { token } = await createAdmin();
    const { user: engineer } = await createEngineer();
    const service = await createService();
    const now = Date.now();

    // Overdue Open incident: created 5h ago with SEV1 (4h SLA).
    await makeIncident({
      service,
      reportedBy: engineer,
      severity: 'SEV1',
      status: 'Open',
      createdAt: new Date(now - 5 * HOUR_MS),
    });

    // Overdue Investigating incident: created 30h ago with SEV2 (24h SLA).
    await makeIncident({
      service,
      reportedBy: engineer,
      severity: 'SEV2',
      status: 'Investigating',
      assignee: engineer,
      createdAt: new Date(now - 30 * HOUR_MS),
    });

    // Fresh Open incident, not overdue (SEV3, 72h).
    await makeIncident({
      service,
      reportedBy: engineer,
      severity: 'SEV3',
      status: 'Open',
      createdAt: new Date(now - 1 * HOUR_MS),
    });

    // Resolved incident: resolved after 2 hours. Due in the past, but not overdue.
    await makeIncident({
      service,
      reportedBy: engineer,
      severity: 'SEV1',
      status: 'Resolved',
      createdAt: new Date(now - 10 * HOUR_MS),
      resolvedAt: new Date(now - 8 * HOUR_MS),
    });

    // Closed incident: resolved after 4 hours. Not counted as overdue.
    await makeIncident({
      service,
      reportedBy: engineer,
      severity: 'SEV2',
      status: 'Closed',
      createdAt: new Date(now - 50 * HOUR_MS),
      resolvedAt: new Date(now - 46 * HOUR_MS),
    });

    // Reopened incident: resolvedAt is null again, so excluded from the average.
    await makeIncident({
      service,
      reportedBy: engineer,
      severity: 'SEV2',
      status: 'Investigating',
      assignee: engineer,
      createdAt: new Date(now - 30 * HOUR_MS),
      resolvedAt: null,
    });

    const res = await request(app).get('/api/dashboard/summary').set(auth(token));
    expect(res.status).toBe(200);
    const data = res.body.data;

    expect(data.totalIncidents).toBe(6);
    expect(data.openCount).toBe(2);
    expect(data.investigatingCount).toBe(2);
    expect(data.resolvedCount).toBe(1);
    expect(data.closedCount).toBe(1);
    expect(data.activeCount).toBe(4); // Open + Investigating
    expect(data.overdueCount).toBe(3); // 5h SEV1, 30h SEV2, 30h SEV2 (reopened, still Investigating)
    expect(data.bySeverity).toEqual({ SEV1: 2, SEV2: 3, SEV3: 1 });
    // Average of 2h and 4h = 3h. The reopened incident has no resolvedAt, so it is excluded.
    expect(data.avgResolutionHours).toBe(3);
    expect(data.recentIncidents).toHaveLength(5);
    // Recent incidents are sorted newest first.
    const times = data.recentIncidents.map((i) => new Date(i.createdAt).getTime());
    expect([...times].sort((a, b) => b - a)).toEqual(times);
  });

  test('engineers can access the dashboard summary', async () => {
    const { token } = await createEngineer();
    const res = await request(app).get('/api/dashboard/summary').set(auth(token));
    expect(res.status).toBe(200);
  });
});
