const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Incident = require('../src/models/Incident');
const { calculateDueAt } = require('../src/utils/sla');
const { normalizeName } = require('../src/utils/validators');

let counter = 0;
function unique() {
  counter += 1;
  return `${Date.now().toString(36)}${counter}${Math.random().toString(36).slice(2, 6)}`;
}

/** Create a user directly in the database (admins have no public registration endpoint). */
async function createUser({ name, role = 'engineer', password = 'password123' } = {}) {
  const email = `${role}-${unique()}@example.com`;
  const passwordHash = await bcrypt.hash(password, 4);
  const user = await User.create({
    name: name || `${role === 'admin' ? 'Admin' : 'Engineer'} ${unique().slice(0, 4)}`,
    email,
    passwordHash,
    role,
  });
  return { user, password };
}

async function login(user, password = 'password123') {
  const res = await request(app).post('/api/auth/login').send({ email: user.email, password });
  if (res.status !== 200) {
    throw new Error(`Login helper failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data.token;
}

async function createAdmin() {
  const { user, password } = await createUser({ role: 'admin', name: 'Admin User' });
  const token = await login(user, password);
  return { user, token };
}

async function createEngineer(name = 'Engineer User') {
  const { user, password } = await createUser({ role: 'engineer', name });
  const token = await login(user, password);
  return { user, token };
}

/** Create an active service directly in the database. */
async function createService({ name, isActive = true } = {}) {
  const finalName = name || `Service ${unique()}`;
  return Service.create({
    name: finalName,
    nameKey: normalizeName(finalName),
    description: 'Test service',
    isActive,
  });
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

/**
 * Create an incident directly in the database with controlled timestamps.
 * Used where the test needs a specific createdAt, status or resolvedAt.
 */
async function makeIncident({
  service,
  reportedBy,
  assignee = null,
  severity = 'SEV3',
  status = 'Open',
  createdAt = new Date(),
  resolvedAt = null,
  title = 'Database connection pool exhausted',
} = {}) {
  const dueAt = calculateDueAt(createdAt, severity);
  return Incident.create({
    title,
    description: 'Detailed description of the incident for testing.',
    service: service._id,
    severity,
    status,
    reportedBy: reportedBy._id,
    assignee: assignee ? assignee._id : null,
    createdAt,
    dueAt,
    resolvedAt,
    timeline: [{ action: 'INCIDENT_CREATED', note: 'Incident created', by: reportedBy._id, at: createdAt }],
  });
}

module.exports = {
  app,
  unique,
  createUser,
  login,
  createAdmin,
  createEngineer,
  createService,
  auth,
  makeIncident,
};
