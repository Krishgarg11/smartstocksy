import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import StockTransaction from '../src/models/StockTransaction.js';

const validTransaction = () => ({
  user: new mongoose.Types.ObjectId(),
  product: new mongoose.Types.ObjectId(),
  type: 'IN',
  quantity: 5,
  previousStock: 10,
  updatedStock: 15,
  notes: '  Initial delivery  '
});

test('accepts a valid stock transaction and trims notes', async () => {
  const transaction = new StockTransaction(validTransaction());
  await assert.doesNotReject(transaction.validate());
  assert.equal(transaction.notes, 'Initial delivery');
  assert.equal(transaction.type, 'IN');
});

test('requires user, product, type, quantity, previousStock, and updatedStock', async () => {
  const transaction = new StockTransaction();
  await assert.rejects(transaction.validate(), (error) => {
    for (const field of ['user', 'product', 'type', 'quantity', 'previousStock', 'updatedStock']) {
      assert.ok(error.errors[field], `expected ${field} to be required`);
    }
    return true;
  });
});

test('rejects invalid transaction types', async () => {
  const transaction = new StockTransaction({ ...validTransaction(), type: 'TRANSFER' });
  await assert.rejects(transaction.validate(), /`TRANSFER` is not a valid enum value/);
});

test('rejects zero and negative quantities', async () => {
  for (const quantity of [0, -2]) {
    const transaction = new StockTransaction({ ...validTransaction(), quantity });
    await assert.rejects(transaction.validate(), /Quantity must be positive/);
  }
});
