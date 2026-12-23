const { calculateDueAt, isOverdue, overdueFilter, SLA_HOURS, HOUR_MS } = require('../src/utils/sla');

describe('SLA utility', () => {
  const createdAt = new Date('2026-01-10T08:00:00.000Z');

  test('SEV1 deadline is four hours after creation', () => {
    const dueAt = calculateDueAt(createdAt, 'SEV1');
    expect(dueAt.toISOString()).toBe('2026-01-10T12:00:00.000Z');
    expect(SLA_HOURS.SEV1).toBe(4);
  });

  test('SEV2 deadline is 24 hours after creation', () => {
    const dueAt = calculateDueAt(createdAt, 'SEV2');
    expect(dueAt.toISOString()).toBe('2026-01-11T08:00:00.000Z');
  });

  test('SEV3 deadline is 72 hours after creation', () => {
    const dueAt = calculateDueAt(createdAt, 'SEV3');
    expect(dueAt.toISOString()).toBe('2026-01-13T08:00:00.000Z');
  });

  test('deadline is always measured from createdAt, not from now', () => {
    const oldIncident = new Date('2020-05-01T00:00:00.000Z');
    const dueAt = calculateDueAt(oldIncident, 'SEV1');
    expect(dueAt.getTime() - oldIncident.getTime()).toBe(4 * HOUR_MS);
  });

  test('unknown severity throws', () => {
    expect(() => calculateDueAt(createdAt, 'SEV9')).toThrow('Unknown severity');
  });

  describe('isOverdue', () => {
    const now = new Date('2026-01-10T12:00:00.000Z');
    const pastDue = new Date('2026-01-10T11:00:00.000Z');
    const futureDue = new Date('2026-01-10T13:00:00.000Z');

    test('Open incident past due is overdue', () => {
      expect(isOverdue({ dueAt: pastDue, status: 'Open' }, now)).toBe(true);
    });

    test('Investigating incident past due is overdue', () => {
      expect(isOverdue({ dueAt: pastDue, status: 'Investigating' }, now)).toBe(true);
    });

    test('Resolved incident past due is not overdue', () => {
      expect(isOverdue({ dueAt: pastDue, status: 'Resolved' }, now)).toBe(false);
    });

    test('Closed incident past due is not overdue', () => {
      expect(isOverdue({ dueAt: pastDue, status: 'Closed' }, now)).toBe(false);
    });

    test('Open incident before deadline is not overdue', () => {
      expect(isOverdue({ dueAt: futureDue, status: 'Open' }, now)).toBe(false);
    });
  });

  describe('overdueFilter', () => {
    const now = new Date('2026-01-10T12:00:00.000Z');

    test('matches dueAt in the past and status not Resolved or Closed', () => {
      const filter = overdueFilter(now);
      expect(filter.dueAt).toEqual({ $lt: now });
      expect(filter.status).toEqual({ $nin: ['Resolved', 'Closed'] });
    });
  });
});
