import Product from '../models/Product.js';
import Category from '../models/Category.js';
import StockTransaction from '../models/StockTransaction.js';

export async function getDashboard(req, res, next) {
  try {
    const userId = req.userId;
    const [summary, categoryDistribution, stockStatusDistribution, movementSummary, recentActivity, recentStockIn, recentStockOut] = await Promise.all([
      Product.aggregate([
        { $match: { user: userId } },
        { $group: { _id: null, totalProducts: { $sum: 1 }, totalUnits: { $sum: '$stock' }, lowStockProducts: { $sum: { $cond: [{ $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStockLevel'] }] }, 1, 0] } }, outOfStockProducts: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } } } }
      ]),
      Product.aggregate([
        { $match: { user: userId } },
        { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'categoryData' } },
        { $unwind: { path: '$categoryData', preserveNullAndEmptyArrays: true } },
        { $group: { _id: { $ifNull: ['$categoryData._id', null] }, name: { $first: { $ifNull: ['$categoryData.name', 'Uncategorized'] } }, productCount: { $sum: 1 }, units: { $sum: '$stock' } } },
        { $project: { _id: 0, categoryId: '$_id', name: 1, productCount: 1, units: 1 } },
        { $sort: { units: -1, name: 1 } }
      ]),
      Product.aggregate([
        { $match: { user: userId } },
        { $project: { status: { $switch: { branches: [{ case: { $eq: ['$stock', 0] }, then: 'Out of stock' }, { case: { $lte: ['$stock', '$minStockLevel'] }, then: 'Low stock' }], default: 'In stock' } } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $project: { _id: 0, status: '$_id', count: 1 } },
        { $sort: { status: 1 } }
      ]),
      StockTransaction.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$type', transactionCount: { $sum: 1 }, units: { $sum: '$quantity' } } },
        { $project: { _id: 0, type: '$_id', transactionCount: 1, units: 1 } },
        { $sort: { type: 1 } }
      ]),
      StockTransaction.find({ user: userId }).sort({ createdAt: -1 }).limit(10).populate('product', 'name SKU').lean(),
      StockTransaction.find({ user: userId, type: 'IN' }).sort({ createdAt: -1 }).limit(5).populate('product', 'name SKU').lean(),
      StockTransaction.find({ user: userId, type: 'OUT' }).sort({ createdAt: -1 }).limit(5).populate('product', 'name SKU').lean()
    ]);

    const totals = summary[0] || { totalProducts: 0, totalUnits: 0, lowStockProducts: 0, outOfStockProducts: 0 };
    const totalCategories = await Category.countDocuments({ user: userId });
    res.json({
      success: true,
      summary: { totalProducts: totals.totalProducts || 0, totalCategories, totalUnits: totals.totalUnits || 0, lowStockProducts: totals.lowStockProducts || 0, outOfStockProducts: totals.outOfStockProducts || 0 },
      analytics: { categoryDistribution, stockStatusDistribution, movementSummary },
      recentActivity,
      recentStockIn,
      recentStockOut
    });
  } catch (error) {
    next(error);
  }
}
