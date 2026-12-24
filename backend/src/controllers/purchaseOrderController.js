import mongoose from 'mongoose';
import Product from '../models/Product.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import StockTransaction from '../models/StockTransaction.js';
import Supplier from '../models/Supplier.js';

const fallbackLocks = new Map();
const statuses = ['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'];
const transitions = { DRAFT: ['ORDERED', 'CANCELLED'], ORDERED: ['PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'], PARTIALLY_RECEIVED: ['RECEIVED'] };

function error(message, statusCode = 400) { const result = new Error(message); result.statusCode = statusCode; return result; }
function transactionsSupported() { return Boolean(mongoose.connection.getClient()?.options?.replicaSet); }
function orderNumber() { return `PO-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`; }
function totalFor(items) { return items.reduce((total, item) => total + (item.orderedQuantity * item.unitCost), 0); }
function withLock(id, operation) { const previous = fallbackLocks.get(id) || Promise.resolve(); let release; const current = new Promise(resolve => { release = resolve; }); fallbackLocks.set(id, current); return previous.then(operation).finally(() => { release(); if (fallbackLocks.get(id) === current) fallbackLocks.delete(id); }); }

async function validateSupplierAndItems(userId, supplierId, items) {
  const supplier = await Supplier.findOne({ _id: supplierId, user: userId });
  if (!supplier) throw error('Supplier not found', 404);
  const ids = items.map(item => item.productId || item.product).map(String);
  if (new Set(ids).size !== ids.length) throw error('A product cannot appear more than once in an order');
  const products = await Product.find({ _id: { $in: ids }, user: userId }).select('_id');
  if (products.length !== ids.length) throw error('One or more products were not found', 404);
  return products;
}

function normalizedItems(items) { return items.map(item => ({ product: item.productId || item.product, orderedQuantity: item.orderedQuantity, receivedQuantity: item.receivedQuantity || 0, unitCost: item.unitCost })); }
function populate(order) { return order.populate([{ path: 'supplier', select: 'name company email' }, { path: 'items.product', select: 'name SKU stock' }]); }

export async function createPurchaseOrder(req, res, next) {
  try {
    const items = normalizedItems(req.body.items);
    await validateSupplierAndItems(req.userId, req.body.supplierId, items);
    const order = await PurchaseOrder.create({ user: req.userId, supplier: req.body.supplierId, orderNumber: orderNumber(), items, totalAmount: totalFor(items), expectedDeliveryDate: req.body.expectedDeliveryDate || null, notes: req.body.notes || '' });
    res.status(201).json({ success: true, purchaseOrder: await populate(order) });
  } catch (err) { next(err); }
}

export async function listPurchaseOrders(req, res, next) {
  try {
    const page = req.query.page || 1; const limit = req.query.limit || 10; const filter = { user: req.userId };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.q) filter.orderNumber = { $regex: req.query.q, $options: 'i' };
    if (req.query.supplierId) filter.supplier = req.query.supplierId;
    const [purchaseOrders, total] = await Promise.all([PurchaseOrder.find(filter).populate('supplier', 'name company').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), PurchaseOrder.countDocuments(filter)]);
    res.json({ success: true, purchaseOrders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
}

export async function getPurchaseOrder(req, res, next) {
  try {
    const order = await PurchaseOrder.findOne({ _id: req.params.id, user: req.userId });
    if (!order) throw error('Purchase order not found', 404);
    res.json({ success: true, purchaseOrder: await populate(order) });
  } catch (err) { next(err); }
}

export async function updatePurchaseOrder(req, res, next) {
  try {
    const current = await PurchaseOrder.findOne({ _id: req.params.id, user: req.userId });
    if (!current) throw error('Purchase order not found', 404);
    if (['RECEIVED', 'CANCELLED'].includes(current.status)) throw error('Received or cancelled orders cannot be edited', 409);
    const items = normalizedItems(req.body.items);
    await validateSupplierAndItems(req.userId, req.body.supplierId, items);
    current.supplier = req.body.supplierId; current.items = items; current.totalAmount = totalFor(items); current.expectedDeliveryDate = req.body.expectedDeliveryDate || null; current.notes = req.body.notes || '';
    await current.save();
    res.json({ success: true, purchaseOrder: await populate(current) });
  } catch (err) { next(err); }
}

export async function updatePurchaseOrderStatus(req, res, next) {
  try {
    const order = await PurchaseOrder.findOne({ _id: req.params.id, user: req.userId });
    if (!order) throw error('Purchase order not found', 404);
    const nextStatus = req.body.status;
    if (!statuses.includes(nextStatus)) throw error('Invalid purchase order status');
    if (!transitions[order.status]?.includes(nextStatus)) throw error(`Cannot change status from ${order.status} to ${nextStatus}`, 409);
    if (nextStatus === 'RECEIVED' && order.items.some(item => item.receivedQuantity !== item.orderedQuantity)) throw error('All items must be fully received first', 409);
    if (nextStatus === 'PARTIALLY_RECEIVED' && !order.items.some(item => item.receivedQuantity > 0 && item.receivedQuantity < item.orderedQuantity)) throw error('Partial status requires partially received items', 409);
    order.status = nextStatus; await order.save();
    res.json({ success: true, purchaseOrder: await populate(order) });
  } catch (err) { next(err); }
}

function receivePlan(order, receivedItems) {
  const byProduct = new Map(order.items.map(item => [item.product.toString(), item]));
  const plan = receivedItems.map(item => { const orderItem = byProduct.get(item.productId); if (!orderItem) throw error('Product is not part of this purchase order'); const remaining = orderItem.orderedQuantity - orderItem.receivedQuantity; if (item.quantity > remaining) throw error(`Cannot receive more than the remaining quantity for a product`, 409); return { orderItem, quantity: item.quantity }; });
  if (new Set(receivedItems.map(item => item.productId)).size !== receivedItems.length) throw error('A product can only be received once per request');
  return plan;
}

async function receiveFallback(userId, orderId, receivedItems) {
  return withLock(orderId, async () => {
    const order = await PurchaseOrder.findOne({ _id: orderId, user: userId });
    if (!order) throw error('Purchase order not found', 404);
    if (!['ORDERED', 'PARTIALLY_RECEIVED'].includes(order.status)) throw error('Only ordered purchase orders can receive stock', 409);
    const plan = receivePlan(order, receivedItems); const changedProducts = []; const createdTransactions = [];
    try {
      for (const item of plan) {
        const product = await Product.findOne({ _id: item.orderItem.product, user: userId });
        if (!product) throw error('Product not found', 404);
        const previousStock = product.stock; const updatedStock = previousStock + item.quantity;
        const updated = await Product.findOneAndUpdate({ _id: product._id, user: userId, stock: previousStock }, { $set: { stock: updatedStock } }, { new: true });
        if (!updated) throw error('Product stock changed before receiving completed', 409);
        const transaction = await StockTransaction.create({ user: userId, product: product._id, type: 'IN', quantity: item.quantity, previousStock, updatedStock, notes: `Purchase order ${order.orderNumber}` });
        changedProducts.push({ id: product._id, previousStock, updatedStock }); createdTransactions.push(transaction._id);
      }
      plan.forEach(item => { item.orderItem.receivedQuantity += item.quantity; });
      const complete = order.items.every(item => item.receivedQuantity === item.orderedQuantity);
      order.status = complete ? 'RECEIVED' : 'PARTIALLY_RECEIVED'; await order.save();
      return { order, transactions: createdTransactions };
    } catch (err) {
      if (createdTransactions.length) await StockTransaction.deleteMany({ _id: { $in: createdTransactions }, user: userId });
      for (const product of changedProducts) await Product.updateOne({ _id: product.id, user: userId, stock: product.updatedStock }, { $set: { stock: product.previousStock } });
      throw err;
    }
  });
}

async function receiveWithTransaction(userId, orderId, receivedItems) {
  const session = await mongoose.startSession(); let result;
  try { await session.withTransaction(async () => { const order = await PurchaseOrder.findOne({ _id: orderId, user: userId }).session(session); if (!order) throw error('Purchase order not found', 404); if (!['ORDERED', 'PARTIALLY_RECEIVED'].includes(order.status)) throw error('Only ordered purchase orders can receive stock', 409); const plan = receivePlan(order, receivedItems); const transactions = []; for (const item of plan) { const product = await Product.findOne({ _id: item.orderItem.product, user: userId }).session(session); if (!product) throw error('Product not found', 404); const previousStock = product.stock; const updatedStock = previousStock + item.quantity; const updated = await Product.findOneAndUpdate({ _id: product._id, user: userId, stock: previousStock }, { $set: { stock: updatedStock } }, { new: true, session }); if (!updated) throw error('Product stock changed before receiving completed', 409); const [transaction] = await StockTransaction.create([{ user: userId, product: product._id, type: 'IN', quantity: item.quantity, previousStock, updatedStock, notes: `Purchase order ${order.orderNumber}` }], { session }); transactions.push(transaction); item.orderItem.receivedQuantity += item.quantity; } const complete = order.items.every(item => item.receivedQuantity === item.orderedQuantity); order.status = complete ? 'RECEIVED' : 'PARTIALLY_RECEIVED'; await order.save({ session }); result = { order, transactions }; }); return result; } finally { await session.endSession(); }
}

export async function receivePurchaseOrder(req, res, next) {
  try { const input = { userId: req.userId, orderId: req.params.id, receivedItems: req.body.items }; const result = transactionsSupported() ? await receiveWithTransaction(input.userId, input.orderId, input.receivedItems) : await receiveFallback(input.userId, input.orderId, input.receivedItems); res.json({ success: true, message: 'Purchase order stock received', purchaseOrder: await populate(result.order), transactions: result.transactions }); } catch (err) { next(err); }
}
