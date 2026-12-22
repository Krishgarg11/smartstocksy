import Category from '../models/Category.js';
import Product from '../models/Product.js';

function categoryData(category, productCount = 0) {
  return { ...category.toObject(), productCount };
}

export async function listCategories(req, res, next) {
  try {
    const categories = await Category.aggregate([
      { $match: { user: req.userId } },
      { $lookup: { from: 'products', let: { categoryId: '$_id', owner: '$user' }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ['$category', '$$categoryId'] }, { $eq: ['$user', '$$owner'] }] } } }, { $count: 'count' }], as: 'productStats' } },
      { $addFields: { productCount: { $ifNull: [{ $arrayElemAt: ['$productStats.count', 0] }, 0] } } },
      { $project: { productStats: 0 } },
      { $sort: { name: 1 } }
    ]);
    res.json({ success: true, categories });
  } catch (error) { next(error); }
}

export async function createCategory(req, res, next) {
  try {
    const category = await Category.create({ ...req.body, user: req.userId });
    res.status(201).json({ success: true, category: categoryData(category) });
  } catch (error) { next(error); }
}

export async function getCategory(req, res, next) {
  try {
    const category = await Category.findOne({ _id: req.params.id, user: req.userId });
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    const productCount = await Product.countDocuments({ user: req.userId, category: category._id });
    res.json({ success: true, category: categoryData(category, productCount) });
  } catch (error) { next(error); }
}

export async function updateCategory(req, res, next) {
  try {
    const category = await Category.findOneAndUpdate({ _id: req.params.id, user: req.userId }, req.body, { new: true, runValidators: true });
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    const productCount = await Product.countDocuments({ user: req.userId, category: category._id });
    res.json({ success: true, category: categoryData(category, productCount) });
  } catch (error) { next(error); }
}

export async function deleteCategory(req, res, next) {
  try {
    const category = await Category.findOne({ _id: req.params.id, user: req.userId });
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    const productCount = await Product.countDocuments({ user: req.userId, category: category._id });
    if (productCount > 0) return res.status(409).json({ success: false, message: 'Cannot delete a category that contains products', productCount });
    await category.deleteOne();
    res.json({ success: true, message: 'Category deleted' });
  } catch (error) { next(error); }
}
