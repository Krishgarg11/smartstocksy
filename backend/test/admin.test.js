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

test('supports admin user pagination, regex-safe search, and 5-minute activity boundary', async () => {
  await User.create([
    {
      name: 'Alice+Ops',
      email: 'alice+ops@example.com',
      password: 'password123',
      role: 'user',
      lastSeenAt: new Date(Date.now() - 4 * 60 * 1000) // 4 min ago -> online
    },
    {
      name: 'Bob Idle',
      email: 'bob.idle@example.com',
      password: 'password123',
      role: 'user',
      lastSeenAt: new Date(Date.now() - 6 * 60 * 1000) // 6 min ago -> offline
    }
  ]);

  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'AdminPassword123'
  });

  // Pagination check (limit=2 across 4 users => 2 pages)
  const page1 = await request(app)
    .get('/api/admin/users?page=1&limit=2')
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(page1.status, 200);
  assert.equal(page1.body.users.length, 2);
  assert.equal(page1.body.pagination.total, 4);
  assert.equal(page1.body.pagination.pages, 2);

  // Regex special char '+' in search query must not throw or match everything
  const specialSearch = await request(app)
    .get('/api/admin/users?q=' + encodeURIComponent('alice+ops'))
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(specialSearch.status, 200);
  assert.equal(specialSearch.body.users.length, 1);
  assert.equal(specialSearch.body.users[0].email, 'alice+ops@example.com');
  assert.equal(specialSearch.body.users[0].isOnline, true);

  // 6 min ago user must be offline
  const bob = await request(app)
    .get('/api/admin/users?q=bob.idle&status=offline')
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(bob.status, 200);
  assert.equal(bob.body.users.length, 1);
  assert.equal(bob.body.users[0].isOnline, false);

  // Invalid page/limit validation
  const badPage = await request(app)
    .get('/api/admin/users?page=0&limit=500')
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(badPage.status, 400);
});
