import mongoose from 'mongoose';
import Product from '../models/Product.js';
import StockTransaction from '../models/StockTransaction.js';

function notFound(message = 'Product not found') {
  const error = new Error(message);
  error.statusCode = 404;
  return error;
}

function transactionsSupported() {
  return Boolean(mongoose.connection.getClient()?.options?.replicaSet);
}

async function createStockInRecord({ userId, productId, quantity, notes }) {
  const product = await Product.findOne({ _id: productId, user: userId });
  if (!product) throw notFound();

  const previousStock = product.stock;
  const updatedStock = previousStock + quantity;
  const updatedProduct = await Product.findOneAndUpdate(
    { _id: productId, user: userId, stock: previousStock },
    { $set: { stock: updatedStock } },
    { new: true, runValidators: true }
  );
  if (!updatedProduct) throw new Error('Product stock changed before the update completed');

  try {
    const transaction = await StockTransaction.create({ user: userId, product: productId, type: 'IN', quantity, previousStock, updatedStock, notes });
    return { product: updatedProduct, transaction };
  } catch (error) {
    await Product.updateOne({ _id: productId, user: userId, stock: updatedStock }, { $set: { stock: previousStock } });
    throw error;
  }
}

async function createStockInWithTransaction({ userId, productId, quantity, notes }) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const product = await Product.findOne({ _id: productId, user: userId }).session(session);
      if (!product) throw notFound();
      const previousStock = product.stock;
      const updatedStock = previousStock + quantity;
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: productId, user: userId, stock: previousStock },
        { $set: { stock: updatedStock } },
        { new: true, runValidators: true, session }
      );
      if (!updatedProduct) throw new Error('Product stock changed before the update completed');
      const [transaction] = await StockTransaction.create([{ user: userId, product: productId, type: 'IN', quantity, previousStock, updatedStock, notes }], { session });
      result = { product: updatedProduct, transaction };
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function stockIn(req, res, next) {
  try {
    const input = { userId: req.userId, productId: req.body.productId, quantity: req.body.quantity, notes: req.body.notes || '' };
    const result = transactionsSupported() ? await createStockInWithTransaction(input) : await createStockInRecord(input);
    res.status(201).json({
      success: true,
      message: 'Stock added successfully',
      product: { id: result.product._id, stock: result.product.stock },
      transaction: result.transaction
    });
  } catch (error) {
    next(error);
  }
}
