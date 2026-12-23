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
  const owner = await request(app).post('/api/auth/register').send({ name: 'Dashboard Owner', email: 'dashboard-owner@example.com', password: 'password123' });
  const other = await request(app).post('/api/auth/register').send({ name: 'Dashboard Other', email: 'dashboard-other@example.com', password: 'password123' });
  ownerToken = owner.body.token;
  otherToken = other.body.token;
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const auth = (token) => ({ Authorization: `Bearer ${token}` });

test('returns accurate user inventory statistics and recent activity', async () => {
  const category = await request(app).post('/api/categories').set(auth(ownerToken)).send({ name: 'Dashboard Hardware' });
  const product = await request(app).post('/api/products').set(auth(ownerToken)).send({ name: 'Dashboard Widget', SKU: 'dashboard-widget', category: category.body.category._id, purchasePrice: 10, sellingPrice: 16, stock: 2, minStockLevel: 3 });
  const outOfStock = await request(app).post('/api/products').set(auth(ownerToken)).send({ name: 'Empty Widget', SKU: 'empty-widget', purchasePrice: 5, sellingPrice: 8, stock: 0, minStockLevel: 1 });
  await request(app).post('/api/stock/in').set(auth(ownerToken)).send({ productId: product.body.product._id, quantity: 4, notes: 'Dashboard restock' });
  await request(app).post('/api/stock/out').set(auth(ownerToken)).send({ productId: product.body.product._id, quantity: 1, notes: 'Dashboard sale' });
  const response = await request(app).get('/api/dashboard').set(auth(ownerToken));
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.summary, { totalProducts: 2, totalCategories: 1, totalUnits: 5, lowStockProducts: 0, outOfStockProducts: 1 });
  assert.equal(response.body.analytics.categoryDistribution[0].name, 'Dashboard Hardware');
  assert.equal(response.body.analytics.categoryDistribution[0].productCount, 1);
  assert.equal(response.body.analytics.stockStatusDistribution.find(item => item.status === 'Out of stock').count, 1);
  assert.equal(response.body.analytics.stockStatusDistribution.find(item => item.status === 'In stock').count, 1);
  assert.equal(response.body.analytics.movementSummary.find(item => item.type === 'IN').units, 4);
  assert.equal(response.body.analytics.movementSummary.find(item => item.type === 'OUT').units, 1);
  assert.equal(response.body.recentActivity.length, 2);
  assert.equal(response.body.recentStockIn[0].product.SKU, 'DASHBOARD-WIDGET');
  assert.equal(response.body.recentStockOut[0].product.name, 'Dashboard Widget');
  assert.equal(outOfStock.body.product.stock, 0);
});

test('isolates dashboard data between users', async () => {
  await request(app).post('/api/products').set(auth(otherToken)).send({ name: 'Other Dashboard Item', SKU: 'other-dashboard', purchasePrice: 1, sellingPrice: 2, stock: 20, minStockLevel: 1 });
  const ownerDashboard = await request(app).get('/api/dashboard').set(auth(ownerToken));
  const otherDashboard = await request(app).get('/api/dashboard').set(auth(otherToken));
  assert.equal(ownerDashboard.body.summary.totalProducts, 2);
  assert.equal(ownerDashboard.body.summary.totalUnits, 5);
  assert.equal(otherDashboard.body.summary.totalProducts, 1);
  assert.equal(otherDashboard.body.summary.totalUnits, 20);
});

test('returns zeroed statistics for an empty inventory', async () => {
  const emptyUser = await request(app).post('/api/auth/register').send({ name: 'Empty Dashboard', email: 'dashboard-empty@example.com', password: 'password123' });
  const response = await request(app).get('/api/dashboard').set(auth(emptyUser.body.token));
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.summary, { totalProducts: 0, totalCategories: 0, totalUnits: 0, lowStockProducts: 0, outOfStockProducts: 0 });
  assert.deepEqual(response.body.analytics.categoryDistribution, []);
  assert.deepEqual(response.body.analytics.stockStatusDistribution, []);
  assert.deepEqual(response.body.analytics.movementSummary, []);
  assert.deepEqual(response.body.recentActivity, []);
});

test('rejects unauthenticated dashboard requests', async () => {
  const response = await request(app).get('/api/dashboard');
  assert.equal(response.status, 401);
});
