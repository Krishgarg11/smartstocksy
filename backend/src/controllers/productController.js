import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';

async function ensureCategory(categoryId, userId) {
  if (!categoryId) return null;
  if (!mongoose.isValidObjectId(categoryId)) return { error: 'Invalid category' };
  const category = await Category.findOne({ _id: categoryId, user: userId });
  return category || { error: 'Category not found' };
}

function queryFilters(req) {
  const filter = { user: req.userId };
  if (req.query.q) filter.$or = [{ name: { $regex: req.query.q, $options: 'i' } }, { SKU: { $regex: req.query.q, $options: 'i' } }, { supplier: { $regex: req.query.q, $options: 'i' } }];
  if (req.query.category) filter.category = req.query.category;
  if (req.query.stockStatus === 'out') filter.stock = 0;
  if (req.query.stockStatus === 'low') filter.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStockLevel'] }] };
  if (req.query.stockStatus === 'inStock') filter.$expr = { $gt: ['$stock', 0] };
  return filter;
}

export async function listProducts(req, res, next) {
  try {
    const page = Math.max(Number.parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || '10', 10), 1), 100);
    const allowedSorts = ['name', 'SKU', 'stock', 'purchasePrice', 'sellingPrice', 'createdAt'];
    const sortBy = allowedSorts.includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';
    const sort = { [sortBy]: req.query.order === 'asc' ? 1 : -1 };
    const filter = queryFilters(req);
    const [products, total] = await Promise.all([Product.find(filter).populate('category', 'name').sort(sort).skip((page - 1) * limit).limit(limit), Product.countDocuments(filter)]);
    res.json({ success: true, products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

export async function getProduct(req, res, next) {
  try {
    const product = await Product.findOne({ _id: req.params.id, user: req.userId }).populate('category', 'name');
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (error) { next(error); }
}

export async function createProduct(req, res, next) {
  try {
    const category = await ensureCategory(req.body.category, req.userId);
    if (category?.error) return res.status(400).json({ success: false, message: category.error });
    const product = await Product.create({ ...req.body, SKU: req.body.SKU.toUpperCase(), category: category?._id || null, user: req.userId });
    res.status(201).json({ success: true, product: await product.populate('category', 'name') });
  } catch (error) { next(error); }
}

export async function updateProduct(req, res, next) {
  try {
    const category = await ensureCategory(req.body.category, req.userId);
    if (category?.error) return res.status(400).json({ success: false, message: category.error });
    const updates = { ...req.body, ...(req.body.SKU ? { SKU: req.body.SKU.toUpperCase() } : {}), category: category?._id || null };
    const product = await Product.findOneAndUpdate({ _id: req.params.id, user: req.userId }, updates, { new: true, runValidators: true }).populate('category', 'name');
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (error) { next(error); }
}

export async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, message: 'Product deleted' });
  } catch (error) { next(error); }
}
