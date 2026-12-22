import mongoose from 'mongoose';
import Product from '../models/Product.js';
import StockTransaction from '../models/StockTransaction.js';

const sortableFields = ['createdAt', 'quantity', 'type', 'previousStock', 'updatedStock'];

function buildDateFilter(query) {
  const date = {};
  if (query.from) date.$gte = new Date(query.from);
  if (query.to) date.$lte = new Date(query.to);
  return Object.keys(date).length ? { createdAt: date } : null;
}

async function matchingProductIds(userId, search) {
  if (!search) return null;
  const products = await Product.find({
    user: userId,
    $or: [
      { name: { $regex: search, $options: 'i' } },
      { SKU: { $regex: search, $options: 'i' } }
    ]
  }).select('_id').lean();
  return products.map((product) => product._id);
}

export async function listTransactions(req, res, next) {
  try {
    const clauses = [{ user: req.userId }];
    if (req.query.type) clauses.push({ type: req.query.type });
    if (req.query.productId) clauses.push({ product: req.query.productId });
    const dateFilter = buildDateFilter(req.query);
    if (dateFilter) clauses.push(dateFilter);
    if (req.query.q) clauses.push({ product: { $in: await matchingProductIds(req.userId, req.query.q) } });

    const filter = clauses.length === 1 ? clauses[0] : { $and: clauses };
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const sortBy = sortableFields.includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';
    const sort = { [sortBy]: req.query.order === 'asc' ? 1 : -1 };
    const [transactions, total] = await Promise.all([
      StockTransaction.find(filter)
        .populate('product', 'name SKU')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      StockTransaction.countDocuments(filter)
    ]);

    res.json({
      success: true,
      transactions,
      totalCount: total,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
}

export async function getTransaction(req, res, next) {
  try {
    const transaction = await StockTransaction.findOne({ _id: req.params.id, user: req.userId }).populate('product', 'name SKU').lean();
    if (!transaction) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, transaction });
  } catch (error) {
    if (error instanceof mongoose.Error.CastError) return res.status(404).json({ success: false, message: 'Transaction not found' });
    next(error);
  }
}
