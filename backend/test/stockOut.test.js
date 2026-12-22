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

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const owner = await request(app).post('/api/auth/register').send({ name: 'OUT Owner', email: 'stock-out-owner@example.com', password: 'password123' });
  const other = await request(app).post('/api/auth/register').send({ name: 'OUT Other', email: 'stock-out-other@example.com', password: 'password123' });
  ownerToken = owner.body.token;
  otherToken = other.body.token;
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const auth = (token) => ({ Authorization: `Bearer ${token}` });

async function createProduct(stock = 10) {
  const response = await request(app).post('/api/products').set(auth(ownerToken)).send({ name: `OUT Item ${Date.now()}-${Math.random()}`, SKU: `out-${Date.now()}-${Math.random()}`, purchasePrice: 10, sellingPrice: 15, stock, minStockLevel: 2 });
  return response.body.product._id;
}

test('deducts stock and records an OUT transaction', async () => {
  const productId = await createProduct(10);
  const response = await request(app).post('/api/stock/out').set(auth(ownerToken)).send({ productId, quantity: 3, notes: '  Items sold  ' });
  assert.equal(response.status, 201);
  assert.equal(response.body.success, true);
  assert.equal(response.body.message, 'Stock deducted successfully');
  assert.equal(response.body.product.stock, 7);
  assert.equal(response.body.transaction.type, 'OUT');
  assert.equal(response.body.transaction.quantity, 3);
  assert.equal(response.body.transaction.previousStock, 10);
  assert.equal(response.body.transaction.updatedStock, 7);
  assert.equal(response.body.transaction.notes, 'Items sold');
  assert.equal(await StockTransaction.countDocuments({ product: productId, type: 'OUT' }), 1);
  assert.equal((await Product.findById(productId)).stock, 7);
});

test('rejects insufficient, zero, negative, decimal, and invalid quantities', async () => {
  const productId = await createProduct(2);
  for (const quantity of [3, 0, -1, 1.5]) {
    const response = await request(app).post('/api/stock/out').set(auth(ownerToken)).send({ productId, quantity });
    assert.equal(response.status, quantity > 2 ? 409 : 400);
  }
  assert.equal((await Product.findById(productId)).stock, 2);
});

test('rejects invalid ids, missing products, and cross-user products', async () => {
  const invalidId = await request(app).post('/api/stock/out').set(auth(ownerToken)).send({ productId: 'not-an-id', quantity: 1 });
  assert.equal(invalidId.status, 400);
  const missing = await request(app).post('/api/stock/out').set(auth(ownerToken)).send({ productId: new mongoose.Types.ObjectId().toString(), quantity: 1 });
  assert.equal(missing.status, 404);
  const productId = await createProduct(5);
  const foreign = await request(app).post('/api/stock/out').set(auth(otherToken)).send({ productId, quantity: 1 });
  assert.equal(foreign.status, 404);
  assert.equal((await Product.findById(productId)).stock, 5);
});

test('rejects unauthenticated requests', async () => {
  const productId = await createProduct(5);
  const response = await request(app).post('/api/stock/out').send({ productId, quantity: 1 });
  assert.equal(response.status, 401);
});

test('serializes concurrent deductions without allowing negative stock', async () => {
  const productId = await createProduct(5);
  const responses = await Promise.all([
    request(app).post('/api/stock/out').set(auth(ownerToken)).send({ productId, quantity: 4 }),
    request(app).post('/api/stock/out').set(auth(ownerToken)).send({ productId, quantity: 4 })
  ]);
  assert.deepEqual(responses.map((response) => response.status).sort(), [201, 409]);
  assert.equal((await Product.findById(productId)).stock, 1);
  assert.equal(await StockTransaction.countDocuments({ product: productId, type: 'OUT' }), 1);
});

test('restores stock when creating the OUT transaction fails', async () => {
  const productId = await createProduct(6);
  const originalCreate = StockTransaction.create;
  StockTransaction.create = async () => { throw new Error('simulated transaction failure'); };
  try {
    const response = await request(app).post('/api/stock/out').set(auth(ownerToken)).send({ productId, quantity: 2 });
    assert.equal(response.status, 500);
  } finally {
    StockTransaction.create = originalCreate;
  }
  assert.equal((await Product.findById(productId)).stock, 6);
  assert.equal(await StockTransaction.countDocuments({ product: productId, type: 'OUT' }), 0);
});
