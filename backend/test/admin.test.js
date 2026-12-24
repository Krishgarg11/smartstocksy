import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret-for-smartstocksy';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';

const [{ default: app }, { default: User }, { ensureAdminUser }] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/User.js'),
  import('../src/utils/adminSetup.js')
]);

let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('prevents ordinary users from self-assigning admin role on registration', async () => {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Regular User',
    email: 'regular@example.com',
    password: 'password123',
    role: 'admin'
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.user.role, 'user');
});

test('creates an admin account idempotently with hashed password', async () => {
  const first = await ensureAdminUser({
    name: 'Root Admin',
    email: 'Admin@Example.com',
    password: 'AdminPassword123'
  });
  assert.equal(first.status, 'created');
  assert.equal(first.user.role, 'admin');
  assert.equal(first.user.email, 'admin@example.com');

  const stored = await User.findOne({ email: 'admin@example.com' }).select('+password');
  assert.ok(stored.password);
  assert.notEqual(stored.password, 'AdminPassword123');

  const second = await ensureAdminUser({
    name: 'Root Admin',
    email: 'admin@example.com',
    password: 'AdminPassword123'
  });
  assert.equal(second.status, 'exists');

  const count = await User.countDocuments({ email: 'admin@example.com' });
  assert.equal(count, 1);
});

test('enforces admin-only access on /api/admin routes', async () => {
  const unauth = await request(app).get('/api/admin/overview');
  assert.equal(unauth.status, 401);

  const userLogin = await request(app).post('/api/auth/login').send({
    email: 'regular@example.com',
    password: 'password123'
  });
  const userBlocked = await request(app)
    .get('/api/admin/overview')
    .set('Authorization', `Bearer ${userLogin.body.token}`);
  assert.equal(userBlocked.status, 403);

  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'AdminPassword123'
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.user.role, 'admin');

  const overview = await request(app)
    .get('/api/admin/overview')
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(overview.status, 200);
  assert.equal(overview.body.overview.admins, 1);

  const users = await request(app)
    .get('/api/admin/users')
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(users.status, 200);
  assert.ok(users.body.users.length >= 2);
  assert.equal(users.body.users[0].password, undefined);
});
