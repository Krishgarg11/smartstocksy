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

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const owner = await request(app).post('/api/auth/register').send({ name: 'Stock Owner', email: 'stock-owner@example.com', password: 'password123' });
  const other = await request(app).post('/api/auth/register').send({ name: 'Other Owner', email: 'stock-other@example.com', password: 'password123' });
  ownerToken = owner.body.token;
  otherToken = other.body.token;
  const product = await request(app).post('/api/products').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'Inventory Item', SKU: 'stock-in-1', purchasePrice: 10, sellingPrice: 15, stock: 5, minStockLevel: 2 });
  productId = product.body.product._id;
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const ownerAuth = () => ({ Authorization: `Bearer ${ownerToken}` });

test('adds stock and records previous and updated stock', async () => {
  const response = await request(app).post('/api/stock/in').set(ownerAuth()).send({ productId, quantity: 10, notes: '  New stock received  ' });
  assert.equal(response.status, 201);
  assert.equal(response.body.success, true);
  assert.equal(response.body.product.stock, 15);
  assert.equal(response.body.transaction.type, 'IN');
  assert.equal(response.body.transaction.quantity, 10);
  assert.equal(response.body.transaction.previousStock, 5);
  assert.equal(response.body.transaction.updatedStock, 15);
  assert.equal(response.body.transaction.notes, 'New stock received');
  assert.equal(await StockTransaction.countDocuments({ product: productId }), 1);
  assert.equal((await Product.findById(productId)).stock, 15);
});

test('rejects invalid quantity and product id', async () => {
  const zero = await request(app).post('/api/stock/in').set(ownerAuth()).send({ productId, quantity: 0 });
  assert.equal(zero.status, 400);
  const decimal = await request(app).post('/api/stock/in').set(ownerAuth()).send({ productId, quantity: 1.5 });
  assert.equal(decimal.status, 400);
  const invalidId = await request(app).post('/api/stock/in').set(ownerAuth()).send({ productId: 'invalid-id', quantity: 1 });
  assert.equal(invalidId.status, 400);
});

test('rejects missing and cross-user products', async () => {
  const missing = await request(app).post('/api/stock/in').set(ownerAuth()).send({ productId: new mongoose.Types.ObjectId().toString(), quantity: 1 });
  assert.equal(missing.status, 404);
  const foreign = await request(app).post('/api/stock/in').set('Authorization', `Bearer ${otherToken}`).send({ productId, quantity: 1 });
  assert.equal(foreign.status, 404);
});

test('rejects unauthenticated requests', async () => {
  const response = await request(app).post('/api/stock/in').send({ productId, quantity: 1 });
  assert.equal(response.status, 401);
});

test('restores product stock when transaction creation fails', async () => {
  const beforeStock = (await Product.findById(productId)).stock;
  const originalCreate = StockTransaction.create;
  StockTransaction.create = async () => { throw new Error('simulated transaction failure'); };
  try {
    const response = await request(app).post('/api/stock/in').set(ownerAuth()).send({ productId, quantity: 4 });
    assert.equal(response.status, 500);
  } finally {
    StockTransaction.create = originalCreate;
  }
  assert.equal((await Product.findById(productId)).stock, beforeStock);
  assert.equal(await StockTransaction.countDocuments({ product: productId }), 1);
});
