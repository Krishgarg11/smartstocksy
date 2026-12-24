import User from '../models/User.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import SalesOrder from '../models/SalesOrder.js';

export async function getAdminOverview(req, res, next) {
  try {
    const [users, admins, products, categories, purchaseOrders, salesOrders] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'admin' }),
      Product.countDocuments(),
      Category.countDocuments(),
      PurchaseOrder.countDocuments(),
      SalesOrder.countDocuments()
    ]);

    res.json({
      success: true,
      overview: { users, admins, products, categories, purchaseOrders, salesOrders }
    });
  } catch (error) {
    next(error);
  }
}

export async function listUsers(req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 }).limit(100);
    res.json({
      success: true,
      users: users.map((user) => user.toSafeObject())
    });
  } catch (error) {
    next(error);
  }
}
