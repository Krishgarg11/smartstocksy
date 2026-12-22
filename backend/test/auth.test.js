import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret-for-smartstocksy';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';

const [{ default: app }, { default: User }] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/User.js')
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

test('registers a user with a hashed password and returns a JWT', async () => {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Alex User', email: 'Alex@example.com', password: 'password123'
  });
  assert.equal(response.status, 201);
  assert.equal(response.body.success, true);
  assert.match(response.body.token, /^ey/);
  assert.equal(response.body.user.email, 'alex@example.com');
  const user = await User.findOne({ email: 'alex@example.com' }).select('+password');
  assert.ok(user.password);
  assert.notEqual(user.password, 'password123');
});

test('rejects invalid login and protects /me', async () => {
  const invalid = await request(app).post('/api/auth/login').send({ email: 'alex@example.com', password: 'wrongpass' });
  assert.equal(invalid.status, 401);

  const blocked = await request(app).get('/api/auth/me');
  assert.equal(blocked.status, 401);

  const login = await request(app).post('/api/auth/login').send({ email: 'alex@example.com', password: 'password123' });
  assert.equal(login.status, 200);
  const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, 'alex@example.com');
});

test('validates registration and rejects duplicate email', async () => {
  const invalid = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: 'short' });
  assert.equal(invalid.status, 400);
  const duplicate = await request(app).post('/api/auth/register').send({ name: 'Another User', email: 'alex@example.com', password: 'password123' });
  assert.equal(duplicate.status, 409);
});
