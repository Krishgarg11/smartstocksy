import mongoose from 'mongoose';
import Product from '../models/Product.js';
import StockTransaction from '../models/StockTransaction.js';

const fallbackLocks = new Map();

function notFound(message = 'Product not found') {
  const error = new Error(message);
  error.statusCode = 404;
  return error;
}

function conflict(message) {
  const error = new Error(message);
  error.statusCode = 409;
  return error;
}

function transactionsSupported() {
  return Boolean(mongoose.connection.getClient()?.options?.replicaSet);
}

async function withFallbackLock(productId, operation) {
  const previous = fallbackLocks.get(productId) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => { release = resolve; });
  fallbackLocks.set(productId, current);
  await previous;
  try {
    return await operation();
  } finally {
    release();
    if (fallbackLocks.get(productId) === current) fallbackLocks.delete(productId);
  }
}

function updateFilter({ userId, productId, type, quantity, previousStock }) {
  return type === 'OUT'
    ? { _id: productId, user: userId, stock: { $gte: quantity } }
    : { _id: productId, user: userId, stock: previousStock };
}

function updatedStockFor(type, previousStock, quantity) {
  return type === 'OUT' ? previousStock - quantity : previousStock + quantity;
}

async function createStockRecord({ userId, productId, type, quantity, notes }) {
  return withFallbackLock(productId.toString(), async () => {
    const product = await Product.findOne({ _id: productId, user: userId });
    if (!product) throw notFound();
    const previousStock = product.stock;
    if (type === 'OUT' && quantity > previousStock) throw conflict('Insufficient stock');
    const updatedStock = updatedStockFor(type, previousStock, quantity);
    const updatedProduct = await Product.findOneAndUpdate(
      updateFilter({ userId, productId, type, quantity, previousStock }),
      { $set: { stock: updatedStock } },
      { new: true, runValidators: true }
    );
    if (!updatedProduct) throw conflict('Product stock changed before the update completed');

    try {
      const transaction = await StockTransaction.create({ user: userId, product: productId, type, quantity, previousStock, updatedStock, notes });
      return { product: updatedProduct, transaction };
    } catch (error) {
      await Product.updateOne({ _id: productId, user: userId, stock: updatedStock }, { $set: { stock: previousStock } });
      throw error;
    }
  });
}

async function createStockRecordWithTransaction({ userId, productId, type, quantity, notes }) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const product = await Product.findOne({ _id: productId, user: userId }).session(session);
      if (!product) throw notFound();
      const previousStock = product.stock;
      if (type === 'OUT' && quantity > previousStock) throw conflict('Insufficient stock');
      const updatedStock = updatedStockFor(type, previousStock, quantity);
      const updatedProduct = await Product.findOneAndUpdate(
        updateFilter({ userId, productId, type, quantity, previousStock }),
        { $set: { stock: updatedStock } },
        { new: true, runValidators: true, session }
      );
      if (!updatedProduct) throw conflict('Product stock changed before the update completed');
      const [transaction] = await StockTransaction.create([{ user: userId, product: productId, type, quantity, previousStock, updatedStock, notes }], { session });
      result = { product: updatedProduct, transaction };
    });
    return result;
  } finally {
    await session.endSession();
  }
}

async function adjustStock(req, res, next, type) {
  try {
    const input = { userId: req.userId, productId: req.body.productId, type, quantity: req.body.quantity, notes: req.body.notes || '' };
    const result = transactionsSupported() ? await createStockRecordWithTransaction(input) : await createStockRecord(input);
    res.status(201).json({
      success: true,
      message: type === 'IN' ? 'Stock added successfully' : 'Stock deducted successfully',
      product: { id: result.product._id, stock: result.product.stock },
      transaction: result.transaction
    });
  } catch (error) {
    next(error);
  }
}

export function stockIn(req, res, next) {
  return adjustStock(req, res, next, 'IN');
}

export function stockOut(req, res, next) {
  return adjustStock(req, res, next, 'OUT');
}
