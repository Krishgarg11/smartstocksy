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
  assert.ok(response.body.user.lastSeenAt);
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

test('enforces admin-only access, heartbeat tracking, and user filtering', async () => {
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

  const userListBlocked = await request(app)
    .get('/api/admin/users')
    .set('Authorization', `Bearer ${userLogin.body.token}`);
  assert.equal(userListBlocked.status, 403);

  // Heartbeat throttles immediate repeats within 60s
  const hb1 = await request(app)
    .post('/api/auth/heartbeat')
    .set('Authorization', `Bearer ${userLogin.body.token}`);
  assert.equal(hb1.status, 200);
  assert.equal(hb1.body.updated, false);

  // Stale lastSeenAt (> 60s ago) triggers a DB update on heartbeat
  await User.updateOne(
    { email: 'regular@example.com' },
    { $set: { lastSeenAt: new Date(Date.now() - 10 * 60 * 1000) } }
  );
  const hb2 = await request(app)
    .post('/api/auth/heartbeat')
    .set('Authorization', `Bearer ${userLogin.body.token}`);
  assert.equal(hb2.status, 200);
  assert.equal(hb2.body.updated, true);

  // Logout marks user offline immediately
  const logoutRes = await request(app)
    .post('/api/auth/logout')
    .set('Authorization', `Bearer ${userLogin.body.token}`);
  assert.equal(logoutRes.status, 200);

  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'AdminPassword123'
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.user.role, 'admin');

  // Overview stats: 2 total users (1 admin online, 1 regular user offline after logout)
  const overview = await request(app)
    .get('/api/admin/overview')
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(overview.status, 200);
  assert.equal(overview.body.overview.totalUsers, 2);
  assert.equal(overview.body.overview.activeUsers, 1);
  assert.equal(overview.body.overview.offlineUsers, 1);
  assert.equal(overview.body.overview.admins, 1);
  assert.equal(overview.body.overview.normalUsers, 1);

  // Filter by role=user & status=offline
  const offlineUsers = await request(app)
    .get('/api/admin/users?role=user&status=offline&q=regular')
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(offlineUsers.status, 200);
  assert.equal(offlineUsers.body.users.length, 1);
  assert.equal(offlineUsers.body.users[0].email, 'regular@example.com');
  assert.equal(offlineUsers.body.users[0].isOnline, false);
  assert.equal(offlineUsers.body.users[0].password, undefined);

  // Filter by status=online
  const onlineUsers = await request(app)
    .get('/api/admin/users?status=online')
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(onlineUsers.status, 200);
  assert.equal(onlineUsers.body.users.length, 1);
  assert.equal(onlineUsers.body.users[0].email, 'admin@example.com');
  assert.equal(onlineUsers.body.users[0].isOnline, true);

  // Invalid query filter returns 400
  const invalidFilter = await request(app)
    .get('/api/admin/users?role=superadmin')
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(invalidFilter.status, 400);
});
