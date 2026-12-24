import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import SalesOrder from '../models/SalesOrder.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import StockTransaction from '../models/StockTransaction.js';

const fail = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

export async function getReports(req, res, next) {
  try {
    const { from, to, type = 'all' } = req.query;
    if (!['all', 'inventory', 'sales', 'purchases', 'stock'].includes(type)) throw fail('Invalid report type');
    const date = {};
    if (from) { const value = new Date(from); if (Number.isNaN(value.getTime())) throw fail('Invalid from date'); date.$gte = value; }
    if (to) { const value = new Date(to); if (Number.isNaN(value.getTime())) throw fail('Invalid to date'); value.setHours(23, 59, 59, 999); date.$lte = value; }
    if (date.$gte && date.$lte && date.$gte > date.$lte) throw fail('From date must be before to date');
    const user = new mongoose.Types.ObjectId(req.userId);
    const dateMatch = Object.keys(date).length ? { createdAt: date } : {};
    const [inventory, categories, products, sales, purchases, movements] = await Promise.all([
      Product.aggregate([{ $match: { user } }, { $group: { _id: null, products: { $sum: 1 }, units: { $sum: '$stock' }, valuation: { $sum: { $multiply: ['$stock', '$purchasePrice'] } }, lowStock: { $sum: { $cond: [{ $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStockLevel'] }] }, 1, 0] } }, outOfStock: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } } } }]),
      Product.aggregate([{ $match: { user } }, { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'category' } }, { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } }, { $group: { _id: { $ifNull: ['$category._id', null] }, name: { $first: { $ifNull: ['$category.name', 'Uncategorized'] } }, products: { $sum: 1 }, units: { $sum: '$stock' }, valuation: { $sum: { $multiply: ['$stock', '$purchasePrice'] } } } }, { $project: { _id: 0, categoryId: '$_id', name: 1, products: 1, units: 1, valuation: 1 } }, { $sort: { units: -1, name: 1 } }]),
      Product.aggregate([{ $match: { user } }, { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'category' } }, { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } }, { $project: { _id: 1, name: 1, SKU: 1, stock: 1, purchasePrice: 1, sellingPrice: 1, category: { $ifNull: ['$category.name', 'Uncategorized'] }, valuation: { $multiply: ['$stock', '$purchasePrice'] } } }, { $sort: { stock: -1, name: 1 } }, { $limit: 100 }]),
      SalesOrder.aggregate([{ $match: { user, ...dateMatch } }, { $unwind: '$items' }, { $group: { _id: null, orders: { $addToSet: '$_id' }, fulfilledUnits: { $sum: '$items.fulfilledQuantity' }, fulfilledAmount: { $sum: { $multiply: ['$items.fulfilledQuantity', '$items.unitPrice'] } }, orderedUnits: { $sum: '$items.orderedQuantity' } } }, { $project: { _id: 0, orderCount: { $size: '$orders' }, fulfilledUnits: 1, fulfilledAmount: 1, orderedUnits: 1 } }]),
      PurchaseOrder.aggregate([{ $match: { user, ...dateMatch } }, { $unwind: '$items' }, { $group: { _id: null, orders: { $addToSet: '$_id' }, receivedUnits: { $sum: '$items.receivedQuantity' }, receivedAmount: { $sum: { $multiply: ['$items.receivedQuantity', '$items.unitCost'] } }, orderedUnits: { $sum: '$items.orderedQuantity' } } }, { $project: { _id: 0, orderCount: { $size: '$orders' }, receivedUnits: 1, receivedAmount: 1, orderedUnits: 1 } }]),
      StockTransaction.aggregate([{ $match: { user, ...dateMatch } }, { $group: { _id: '$type', transactions: { $sum: 1 }, units: { $sum: '$quantity' } } }, { $project: { _id: 0, type: '$_id', transactions: 1, units: 1 } }, { $sort: { type: 1 } }])
    ]);
    const inv = inventory[0] || { products: 0, units: 0, valuation: 0, lowStock: 0, outOfStock: 0 };
    res.json({ success: true, filters: { from: from || null, to: to || null, type }, inventory: { products: inv.products, units: inv.units, valuation: inv.valuation, lowStock: inv.lowStock, outOfStock: inv.outOfStock }, categoryBreakdown: categories, productBreakdown: products, sales: sales[0] || { orderCount: 0, fulfilledUnits: 0, fulfilledAmount: 0, orderedUnits: 0 }, purchases: purchases[0] || { orderCount: 0, receivedUnits: 0, receivedAmount: 0, orderedUnits: 0 }, movements });
  } catch (error) { next(error); }
}
