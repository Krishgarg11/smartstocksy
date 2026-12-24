import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret-for-smartstocksy';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';

const { default: app } = await import('../src/app.js');
const { default: Product } = await import('../src/models/Product.js');
const { default: PurchaseOrder } = await import('../src/models/PurchaseOrder.js');
const { default: StockTransaction } = await import('../src/models/StockTransaction.js');
let mongo;
let ownerToken;
let otherToken;
let supplierId;
let productId;

before(async () => {
  mongo = await MongoMemoryServer.create(); await mongoose.connect(mongo.getUri());
  const owner = await request(app).post('/api/auth/register').send({ name: 'PO Owner', email: 'po-owner@example.com', password: 'password123' });
  const other = await request(app).post('/api/auth/register').send({ name: 'PO Other', email: 'po-other@example.com', password: 'password123' });
  ownerToken = owner.body.token; otherToken = other.body.token;
  const supplier = await request(app).post('/api/suppliers').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'PO Supplier', company: 'PO Co' }); supplierId = supplier.body.supplier._id;
  const product = await request(app).post('/api/products').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'PO Product', SKU: 'po-product', purchasePrice: 2, sellingPrice: 4, stock: 10, minStockLevel: 2 }); productId = product.body.product._id;
});

after(async () => { await mongoose.disconnect(); await mongo.stop(); });
const auth = token => ({ Authorization: `Bearer ${token}` });
const orderBody = () => ({ supplierId, items: [{ productId, orderedQuantity: 5, unitCost: 3 }], expectedDeliveryDate: '2030-01-01', notes: 'Restock order' });

test('creates, lists, searches, updates and returns purchase order details', async () => {
  const created = await request(app).post('/api/purchase-orders').set(auth(ownerToken)).send(orderBody());
  assert.equal(created.status, 201); assert.equal(created.body.purchaseOrder.totalAmount, 15); assert.equal(created.body.purchaseOrder.status, 'DRAFT');
  const id = created.body.purchaseOrder._id;
  const list = await request(app).get('/api/purchase-orders?q=PO-&page=1&limit=1').set(auth(ownerToken));
  assert.equal(list.body.pagination.total, 1); assert.equal(list.body.purchaseOrders[0].supplier.name, 'PO Supplier');
  const updated = await request(app).put(`/api/purchase-orders/${id}`).set(auth(ownerToken)).send({ ...orderBody(), notes: 'Updated order' });
  assert.equal(updated.status, 200); assert.equal(updated.body.purchaseOrder.notes, 'Updated order');
  const detail = await request(app).get(`/api/purchase-orders/${id}`).set(auth(ownerToken));
  assert.equal(detail.body.purchaseOrder.items[0].product.SKU, 'PO-PRODUCT');
});

test('validates ownership, quantities and supplier/product references', async () => {
  const invalid = await request(app).post('/api/purchase-orders').set(auth(ownerToken)).send({ supplierId, items: [{ productId, orderedQuantity: 0, unitCost: -1 }] });
  assert.equal(invalid.status, 400);
  const missingSupplier = await request(app).post('/api/purchase-orders').set(auth(ownerToken)).send({ supplierId: new mongoose.Types.ObjectId(), items: [{ productId, orderedQuantity: 1, unitCost: 1 }] });
  assert.equal(missingSupplier.status, 404);
  const foreign = await request(app).post('/api/purchase-orders').set(auth(otherToken)).send(orderBody());
  assert.equal(foreign.status, 404);
});

test('supports ordering, partial receiving, complete receiving and inventory transactions', async () => {
  const created = await request(app).post('/api/purchase-orders').set(auth(ownerToken)).send(orderBody()); const id = created.body.purchaseOrder._id;
  const ordered = await request(app).patch(`/api/purchase-orders/${id}/status`).set(auth(ownerToken)).send({ status: 'ORDERED' });
  assert.equal(ordered.status, 200);
  const partial = await request(app).post(`/api/purchase-orders/${id}/receive`).set(auth(ownerToken)).send({ items: [{ productId, quantity: 2 }] });
  assert.equal(partial.status, 200); assert.equal(partial.body.purchaseOrder.status, 'PARTIALLY_RECEIVED'); assert.equal(partial.body.purchaseOrder.items[0].receivedQuantity, 2);
  const afterPartial = await Product.findById(productId); assert.equal(afterPartial.stock, 12);
  const complete = await request(app).post(`/api/purchase-orders/${id}/receive`).set(auth(ownerToken)).send({ items: [{ productId, quantity: 3 }] });
  assert.equal(complete.status, 200); assert.equal(complete.body.purchaseOrder.status, 'RECEIVED'); assert.equal(complete.body.purchaseOrder.items[0].receivedQuantity, 5);
  assert.equal((await Product.findById(productId)).stock, 15);
  assert.equal(await StockTransaction.countDocuments({ product: productId, notes: { $regex: 'Purchase order' } }), 2);
  assert.equal((await request(app).post(`/api/purchase-orders/${id}/receive`).set(auth(ownerToken)).send({ items: [{ productId, quantity: 1 }] })).status, 409);
  assert.equal((await request(app).put(`/api/purchase-orders/${id}`).set(auth(ownerToken)).send(orderBody())).status, 409);
});

test('rejects invalid transitions, over-receiving and protects order ownership', async () => {
  const created = await request(app).post('/api/purchase-orders').set(auth(ownerToken)).send(orderBody()); const id = created.body.purchaseOrder._id;
  assert.equal((await request(app).patch(`/api/purchase-orders/${id}/status`).set(auth(ownerToken)).send({ status: 'RECEIVED' })).status, 409);
  await request(app).patch(`/api/purchase-orders/${id}/status`).set(auth(ownerToken)).send({ status: 'ORDERED' });
  assert.equal((await request(app).post(`/api/purchase-orders/${id}/receive`).set(auth(ownerToken)).send({ items: [{ productId, quantity: 99 }] })).status, 409);
  assert.equal((await request(app).get(`/api/purchase-orders/${id}`).set(auth(otherToken))).status, 404);
  assert.equal((await request(app).get('/api/purchase-orders')).status, 401);
});

test('filters by status and returns missing orders as 404', async () => {
  const response = await request(app).get('/api/purchase-orders?status=DRAFT&limit=2').set(auth(ownerToken));
  assert.equal(response.status, 200); assert.ok(response.body.purchaseOrders.every(order => order.status === 'DRAFT'));
  assert.equal((await request(app).get(`/api/purchase-orders/${new mongoose.Types.ObjectId()}`).set(auth(ownerToken))).status, 404);
});
