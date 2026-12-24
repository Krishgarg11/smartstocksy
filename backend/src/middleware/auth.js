import User from '../models/User.js';
import { verifyToken } from '../utils/jwt.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.get('authorization');
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const token = header.slice(7).trim();
    if (!token) return res.status(401).json({ success: false, message: 'Authentication required' });

    const payload = verifyToken(token);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ success: false, message: 'User no longer exists' });

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
    next(error);
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  next();
}

export function assertOwnership(resource, req, res, next) {
  if (!resource) return res.status(404).json({ success: false, message: 'Resource not found' });
  if (resource.user?.toString() !== req.userId.toString()) {
    return res.status(403).json({ success: false, message: 'You do not have access to this resource' });
  }
  req.resource = resource;
  next();
}
