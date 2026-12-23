import Product from '../models/Product.js';

export async function getAlerts(req, res, next) {
  try {
    const user = { user: req.userId };
    const [lowStock, outOfStock] = await Promise.all([
      Product.find({ ...user, stock: { $gt: 0 }, $expr: { $lte: ['$stock', '$minStockLevel'] } })
        .select('name SKU stock minStockLevel')
        .sort({ stock: 1, minStockLevel: -1, name: 1 })
        .lean(),
      Product.find({ ...user, stock: 0 })
        .select('name SKU stock minStockLevel')
        .sort({ minStockLevel: -1, name: 1 })
        .lean()
    ]);
    res.json({ success: true, lowStock, outOfStock, counts: { lowStock: lowStock.length, outOfStock: outOfStock.length, total: lowStock.length + outOfStock.length } });
  } catch (error) {
    next(error);
  }
}
