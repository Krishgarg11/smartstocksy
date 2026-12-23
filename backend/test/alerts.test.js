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
  const owner = await request(app).post('/api/auth/register').send({ name: 'Alerts Owner', email: 'alerts-owner@example.com', password: 'password123' });
  const other = await request(app).post('/api/auth/register').send({ name: 'Alerts Other', email: 'alerts-other@example.com', password: 'password123' });
  ownerToken = owner.body.token;
  otherToken = other.body.token;
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const auth = (token) => ({ Authorization: `Bearer ${token}` });

test('returns low-stock and out-of-stock products using dashboard thresholds', async () => {
  await request(app).post('/api/products').set(auth(ownerToken)).send({ name: 'Low Alert Item', SKU: 'low-alert', purchasePrice: 1, sellingPrice: 2, stock: 2, minStockLevel: 5 });
  await request(app).post('/api/products').set(auth(ownerToken)).send({ name: 'Out Alert Item', SKU: 'out-alert', purchasePrice: 1, sellingPrice: 2, stock: 0, minStockLevel: 3 });
  await request(app).post('/api/products').set(auth(ownerToken)).send({ name: 'Normal Item', SKU: 'normal-alert', purchasePrice: 1, sellingPrice: 2, stock: 10, minStockLevel: 2 });
  const response = await request(app).get('/api/alerts').set(auth(ownerToken));
  assert.equal(response.status, 200);
  assert.equal(response.body.counts.lowStock, 1);
  assert.equal(response.body.counts.outOfStock, 1);
  assert.equal(response.body.lowStock[0].SKU, 'LOW-ALERT');
  assert.equal(response.body.lowStock[0].stock, 2);
  assert.equal(response.body.lowStock[0].minStockLevel, 5);
  assert.equal(response.body.outOfStock[0].SKU, 'OUT-ALERT');
});

test('isolates alerts between users', async () => {
  await request(app).post('/api/products').set(auth(otherToken)).send({ name: 'Other Low Alert', SKU: 'other-low-alert', purchasePrice: 1, sellingPrice: 2, stock: 1, minStockLevel: 5 });
  const ownerResponse = await request(app).get('/api/alerts').set(auth(ownerToken));
  const otherResponse = await request(app).get('/api/alerts').set(auth(otherToken));
  assert.equal(ownerResponse.body.counts.total, 2);
  assert.equal(otherResponse.body.counts.lowStock, 1);
  assert.equal(otherResponse.body.lowStock[0].SKU, 'OTHER-LOW-ALERT');
});

test('returns empty alert lists for an empty inventory', async () => {
  const empty = await request(app).post('/api/auth/register').send({ name: 'Empty Alerts', email: 'alerts-empty@example.com', password: 'password123' });
  const response = await request(app).get('/api/alerts').set(auth(empty.body.token));
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.counts, { lowStock: 0, outOfStock: 0, total: 0 });
  assert.deepEqual(response.body.lowStock, []);
  assert.deepEqual(response.body.outOfStock, []);
});

test('rejects unauthenticated alert requests', async () => {
  const response = await request(app).get('/api/alerts');
  assert.equal(response.status, 401);
});
