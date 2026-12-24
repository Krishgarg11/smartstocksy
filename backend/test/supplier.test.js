import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret-for-smartstocksy';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';

const { default: app } = await import('../src/app.js');
let mongo;
let ownerToken;
let otherToken;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const owner = await request(app).post('/api/auth/register').send({ name: 'Supplier Owner', email: 'supplier-owner@example.com', password: 'password123' });
  const other = await request(app).post('/api/auth/register').send({ name: 'Supplier Other', email: 'supplier-other@example.com', password: 'password123' });
  ownerToken = owner.body.token;
  otherToken = other.body.token;
});

after(async () => { await mongoose.disconnect(); await mongo.stop(); });
const auth = token => ({ Authorization: `Bearer ${token}` });

test('supports supplier CRUD, search and pagination', async () => {
  const created = await request(app).post('/api/suppliers').set(auth(ownerToken)).send({ name: 'Acme Supplies', email: 'sales@acme.test', company: 'Acme', phone: '555-1000', address: 'Warehouse 1', notes: 'Preferred supplier' });
  assert.equal(created.status, 201);
  const id = created.body.supplier._id;
  const list = await request(app).get('/api/suppliers?q=acme&page=1&limit=1').set(auth(ownerToken));
  assert.equal(list.body.pagination.total, 1);
  assert.equal(list.body.suppliers[0].company, 'Acme');
  const detail = await request(app).get(`/api/suppliers/${id}`).set(auth(ownerToken));
  assert.equal(detail.body.supplier.email, 'sales@acme.test');
  const updated = await request(app).put(`/api/suppliers/${id}`).set(auth(ownerToken)).send({ name: 'Acme Supplies Updated', email: 'updated@acme.test' });
  assert.equal(updated.status, 200);
  const deleted = await request(app).delete(`/api/suppliers/${id}`).set(auth(ownerToken));
  assert.equal(deleted.status, 200);
});

test('validates supplier fields and protects ownership', async () => {
  const invalid = await request(app).post('/api/suppliers').set(auth(ownerToken)).send({ name: 'A', email: 'bad-email' });
  assert.equal(invalid.status, 400);
  const created = await request(app).post('/api/suppliers').set(auth(ownerToken)).send({ name: 'Private Supplier' });
  const id = created.body.supplier._id;
  assert.equal((await request(app).get(`/api/suppliers/${id}`).set(auth(otherToken))).status, 404);
  assert.equal((await request(app).put(`/api/suppliers/${id}`).set(auth(otherToken)).send({ name: 'Changed' })).status, 404);
  assert.equal((await request(app).delete(`/api/suppliers/${id}`).set(auth(otherToken))).status, 404);
});

test('requires authentication and handles missing suppliers', async () => {
  assert.equal((await request(app).get('/api/suppliers')).status, 401);
  assert.equal((await request(app).get(`/api/suppliers/${new mongoose.Types.ObjectId()}`).set(auth(ownerToken))).status, 404);
});
