const request = require('supertest');
const { app, createUser, login, auth } = require('./helpers');

describe('Authentication', () => {
  test('registers a new engineer and returns 201 without a password hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Engineer',
      email: 'jane@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('jane@example.com');
    expect(res.body.data.user.role).toBe('engineer');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('registration cannot create an admin account', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky User',
      email: 'sneaky@example.com',
      password: 'password123',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('engineer');
  });

  test('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'dupe@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUPE@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already exists/i);
  });

  test('rejects an invalid email with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Bad Email',
      email: 'not-an-email',
      password: 'password123',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/valid email/i);
  });

  test('rejects a weak password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Weak Password',
      email: 'weak@example.com',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/at least 8 characters/i);
  });

  test('rejects a missing name with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'noname@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/name is required/i);
  });

  test('logs in with valid credentials and returns a token', async () => {
    const { user } = await createUser({ email: undefined, password: 'password123' });
    const res = await request(app).post('/api/auth/login').send({
      email: user.email,
      password: 'password123',
    });

    expect(res.status).toBe(200);
    expect(typeof res.body.data.token).toBe('string');
    expect(res.body.data.user.email).toBe(user.email);
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('rejects an incorrect password with 401', async () => {
    const { user } = await createUser({});
    const res = await request(app).post('/api/auth/login').send({
      email: user.email,
      password: 'wrong-password',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toMatch(/invalid email or password/i);
  });

  test('rejects an unknown email with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'ghost@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me requires a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me rejects an invalid token', async () => {
    const res = await request(app).get('/api/auth/me').set(auth('not.a.real.token'));
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me returns the current user for a valid token', async () => {
    const { user, password } = await createUser({ name: 'Me User' });
    const token = await login(user, password);

    const res = await request(app).get('/api/auth/me').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(user.email);
    expect(res.body.data.user.name).toBe('Me User');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('rejects a token whose user no longer exists', async () => {
    const { user, password } = await createUser({});
    const token = await login(user, password);
    await require('../src/models/User').deleteOne({ _id: user._id });

    const res = await request(app).get('/api/auth/me').set(auth(token));
    expect(res.status).toBe(401);
  });
});
