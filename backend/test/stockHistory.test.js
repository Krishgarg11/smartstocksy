import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret-for-smartstocksy';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';

const [{ default: app }, { default: Product }, { default: StockTransaction }] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/Product.js'),
  import('../src/models/StockTransaction.js')
]);

let mongo;
let ownerToken;
let otherToken;
let productId;
let secondProductId;
let transactionId;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const owner = await request(app).post('/api/auth/register').send({ name: 'History Owner', email: 'history-owner@example.com', password: 'password123' });
  const other = await request(app).post('/api/auth/register').send({ name: 'History Other', email: 'history-other@example.com', password: 'password123' });
  ownerToken = owner.body.token;
  otherToken = other.body.token;
  const first = await request(app).post('/api/products').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'History Widget', SKU: 'history-widget', purchasePrice: 10, sellingPrice: 18, stock: 10, minStockLevel: 2 });
  const second = await request(app).post('/api/products').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'History Cable', SKU: 'history-cable', purchasePrice: 2, sellingPrice: 5, stock: 4, minStockLevel: 1 });
  productId = first.body.product._id;
  secondProductId = second.body.product._id;
  const stockIn = await request(app).post('/api/stock/in').set('Authorization', `Bearer ${ownerToken}`).send({ productId, quantity: 5, notes: 'Restock widget' });
  transactionId = stockIn.body.transaction._id;
  await request(app).post('/api/stock/out').set('Authorization', `Bearer ${ownerToken}`).send({ productId, quantity: 3, notes: 'Sold widget' });
  await request(app).post('/api/stock/in').set('Authorization', `Bearer ${ownerToken}`).send({ productId: secondProductId, quantity: 6, notes: 'Restock cable' });
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const auth = (token) => ({ Authorization: `Bearer ${token}` });

test('lists only the authenticated user transactions with populated product data', async () => {
  const response = await request(app).get('/api/stock/transactions').set(auth(ownerToken));
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.totalCount, 3);
  assert.equal(response.body.pagination.page, 1);
  assert.equal(response.body.pagination.limit, 10);
  assert.equal(response.body.transactions.length, 3);
  assert.equal(response.body.transactions[0].product.name, 'History Cable');
  assert.equal(response.body.transactions[0].product.SKU, 'HISTORY-CABLE');
});

test('filters by type, product, date range, and product name or SKU search', async () => {
  const out = await request(app).get('/api/stock/transactions?type=OUT').set(auth(ownerToken));
  assert.equal(out.status, 200);
  assert.equal(out.body.totalCount, 1);
  assert.equal(out.body.transactions[0].type, 'OUT');

  const byProduct = await request(app).get(`/api/stock/transactions?productId=${productId}`).set(auth(ownerToken));
  assert.equal(byProduct.body.totalCount, 2);
  const byName = await request(app).get('/api/stock/transactions?q=widget').set(auth(ownerToken));
  assert.equal(byName.body.totalCount, 2);
  const bySku = await request(app).get('/api/stock/transactions?q=HISTORY-CABLE').set(auth(ownerToken));
  assert.equal(bySku.body.totalCount, 1);

  const future = new Date(Date.now() + 60_000).toISOString();
  const fromNow = new Date(Date.now() - 60_000).toISOString();
  const byDate = await request(app).get(`/api/stock/transactions?from=${encodeURIComponent(fromNow)}&to=${encodeURIComponent(future)}`).set(auth(ownerToken));
  assert.equal(byDate.body.totalCount, 3);
});

test('supports pagination and sorting', async () => {
  const response = await request(app).get('/api/stock/transactions?page=2&limit=2&sortBy=quantity&order=asc').set(auth(ownerToken));
  assert.equal(response.status, 200);
  assert.equal(response.body.pagination.page, 2);
  assert.equal(response.body.pagination.limit, 2);
  assert.equal(response.body.pagination.pages, 2);
  assert.equal(response.body.transactions.length, 1);
  assert.ok(response.body.transactions[0].quantity >= 1);
});

test('returns a transaction by id and enforces ownership', async () => {
  const response = await request(app).get(`/api/stock/transactions/${transactionId}`).set(auth(ownerToken));
  assert.equal(response.status, 200);
  assert.equal(response.body.transaction._id, transactionId);
  assert.equal(response.body.transaction.product.SKU, 'HISTORY-WIDGET');

  const foreign = await request(app).get(`/api/stock/transactions/${transactionId}`).set(auth(otherToken));
  assert.equal(foreign.status, 404);
  const missing = await request(app).get(`/api/stock/transactions/${new mongoose.Types.ObjectId()}`).set(auth(ownerToken));
  assert.equal(missing.status, 404);
});

test('validates history parameters and authentication', async () => {
  const invalidId = await request(app).get('/api/stock/transactions/not-an-id').set(auth(ownerToken));
  assert.equal(invalidId.status, 400);
  const invalidType = await request(app).get('/api/stock/transactions?type=MOVE').set(auth(ownerToken));
  assert.equal(invalidType.status, 400);
  const invalidDate = await request(app).get('/api/stock/transactions?from=not-a-date').set(auth(ownerToken));
  assert.equal(invalidDate.status, 400);
  const unauthenticated = await request(app).get('/api/stock/transactions');
  assert.equal(unauthenticated.status, 401);
});

test('does not expose transactions from another user', async () => {
  const otherProduct = await request(app).post('/api/products').set(auth(otherToken)).send({ name: 'Other Product', SKU: 'other-product', purchasePrice: 1, sellingPrice: 2, stock: 2, minStockLevel: 1 });
  await request(app).post('/api/stock/in').set(auth(otherToken)).send({ productId: otherProduct.body.product._id, quantity: 1 });
  const response = await request(app).get('/api/stock/transactions').set(auth(ownerToken));
  assert.equal(response.body.totalCount, 3);
  assert.ok(response.body.transactions.every((transaction) => transaction.product._id !== otherProduct.body.product._id));
  assert.ok((await Product.findById(productId)).stock > 0);
  assert.equal(await StockTransaction.countDocuments({ user: new mongoose.Types.ObjectId(otherProduct.body.product.user) }), 1);
});
