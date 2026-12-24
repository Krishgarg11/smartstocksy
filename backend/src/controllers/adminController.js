import User from '../models/User.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import SalesOrder from '../models/SalesOrder.js';

export const ACTIVE_WINDOW_MS = 5 * 60 * 1000;

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getAdminOverview(req, res, next) {
  try {
    const cutoff = new Date(Date.now() - ACTIVE_WINDOW_MS);
    const [totalUsers, activeUsers, admins, normalUsers, products, categories, purchaseOrders, salesOrders] =
      await Promise.all([
        User.countDocuments(),
        User.countDocuments({ lastSeenAt: { $gte: cutoff } }),
        User.countDocuments({ role: 'admin' }),
        User.countDocuments({ role: 'user' }),
        Product.countDocuments(),
        Category.countDocuments(),
        PurchaseOrder.countDocuments(),
        SalesOrder.countDocuments()
      ]);

    const offlineUsers = Math.max(totalUsers - activeUsers, 0);

    res.json({
      success: true,
      overview: {
        users: totalUsers,
        totalUsers,
        activeUsers,
        offlineUsers,
        admins,
        normalUsers,
        products,
        categories,
        purchaseOrders,
        salesOrders
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function listUsers(req, res, next) {
  try {
    const cutoff = new Date(Date.now() - ACTIVE_WINDOW_MS);
    const page = Math.max(Number.parseInt(req.query.page || '1', 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || '10', 10) || 10, 1), 100);

    const filter = {};
    const q = String(req.query.q || '').trim();
    if (q) {
      const safe = escapeRegex(q);
      filter.$or = [{ name: { $regex: safe, $options: 'i' } }, { email: { $regex: safe, $options: 'i' } }];
    }

    if (req.query.role === 'admin' || req.query.role === 'user') {
      filter.role = req.query.role;
    }

    if (req.query.status === 'online') {
      filter.lastSeenAt = { $gte: cutoff };
    } else if (req.query.status === 'offline') {
      filter.$or = [
        ...(filter.$or ? [] : []),
        { lastSeenAt: null },
        { lastSeenAt: { $lt: cutoff } }
      ];
      if (q) {
        const safe = escapeRegex(q);
        filter.$and = [
          { $or: [{ name: { $regex: safe, $options: 'i' } }, { email: { $regex: safe, $options: 'i' } }] },
          { $or: [{ lastSeenAt: null }, { lastSeenAt: { $lt: cutoff } }] }
        ];
        delete filter.$or;
      }
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ lastSeenAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter)
    ]);

    res.json({
      success: true,
      users: users.map((user) => {
        const safeUser = user.toSafeObject();
        const isOnline = Boolean(safeUser.lastSeenAt && new Date(safeUser.lastSeenAt) >= cutoff);
        return { ...safeUser, isOnline };
      }),
      pagination: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) }
    });
  } catch (error) {
    next(error);
  }
}
