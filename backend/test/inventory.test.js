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
const tokens = {};

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  for (const [key, email] of Object.entries({ one: 'owner-one@example.com', two: 'owner-two@example.com' })) {
    const response = await request(app).post('/api/auth/register').send({ name: `Owner ${key}`, email, password: 'password123' });
    tokens[key] = response.body.token;
  }
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

function auth(key) { return { Authorization: `Bearer ${tokens[key]}` }; }

test('creates categories, returns product counts, and blocks deleting non-empty categories', async () => {
  const categoryResponse = await request(app).post('/api/categories').set(auth('one')).send({ name: 'Hardware', description: 'Tools' });
  assert.equal(categoryResponse.status, 201);
  const categoryId = categoryResponse.body.category._id;
  const product = await request(app).post('/api/products').set(auth('one')).send({ name: 'Hammer', SKU: 'hm-01', category: categoryId, purchasePrice: 10, sellingPrice: 18, stock: 4, minStockLevel: 2, supplier: 'Acme' });
  assert.equal(product.status, 201);
  const categories = await request(app).get('/api/categories').set(auth('one'));
  assert.equal(categories.body.categories[0].productCount, 1);
  const deletion = await request(app).delete(`/api/categories/${categoryId}`).set(auth('one'));
  assert.equal(deletion.status, 409);
});

test('supports product CRUD, search, filtering, pagination, and duplicate SKU protection', async () => {
  const first = await request(app).post('/api/products').set(auth('one')).send({ name: 'Cable', SKU: 'cab-01', purchasePrice: 2, sellingPrice: 5, stock: 0, minStockLevel: 3, supplier: 'Wire Co' });
  assert.equal(first.status, 201);
  const duplicate = await request(app).post('/api/products').set(auth('one')).send({ name: 'Other Cable', SKU: 'CAB-01', purchasePrice: 3, sellingPrice: 6, stock: 2, minStockLevel: 1 });
  assert.equal(duplicate.status, 409);
  const listed = await request(app).get('/api/products?q=cab&stockStatus=out&page=1&limit=1&sortBy=name&order=asc').set(auth('one'));
  assert.equal(listed.status, 200);
  assert.equal(listed.body.products.length, 1);
  assert.equal(listed.body.pagination.total, 1);
  const id = first.body.product._id;
  const updated = await request(app).put(`/api/products/${id}`).set(auth('one')).send({ name: 'USB Cable', SKU: 'cab-01', purchasePrice: 2, sellingPrice: 7, stock: 5, minStockLevel: 2, supplier: 'Wire Co' });
  assert.equal(updated.status, 200);
  const deleted = await request(app).delete(`/api/products/${id}`).set(auth('one'));
  assert.equal(deleted.status, 200);
});

test('enforces validation and cross-user isolation', async () => {
  const invalid = await request(app).post('/api/products').set(auth('one')).send({ name: 'x', SKU: '', purchasePrice: -1, sellingPrice: 4, stock: 0, minStockLevel: 0 });
  assert.equal(invalid.status, 400);
  const created = await request(app).post('/api/products').set(auth('one')).send({ name: 'Private Stock', SKU: 'private-1', purchasePrice: 1, sellingPrice: 2, stock: 1, minStockLevel: 1 });
  const id = created.body.product._id;
  const foreignGet = await request(app).get(`/api/products/${id}`).set(auth('two'));
  assert.equal(foreignGet.status, 404);
  const foreignUpdate = await request(app).put(`/api/products/${id}`).set(auth('two')).send({ name: 'Stolen', SKU: 'private-1', purchasePrice: 1, sellingPrice: 2, stock: 1, minStockLevel: 1 });
  assert.equal(foreignUpdate.status, 404);
  const foreignDelete = await request(app).delete(`/api/products/${id}`).set(auth('two'));
  assert.equal(foreignDelete.status, 404);
});
