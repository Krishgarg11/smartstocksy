import { Router } from 'express';
import { query } from 'express-validator';
import { getAdminOverview, listUsers } from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth, requireAdmin);
router.get('/overview', getAdminOverview);
router.get(
  '/users',
  [
    query('role').optional({ values: 'falsy' }).isIn(['admin', 'user']).withMessage('Invalid role filter'),
    query('status').optional({ values: 'falsy' }).isIn(['online', 'offline']).withMessage('Invalid status filter'),
    query('page').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional({ values: 'falsy' }).isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100')
  ],
  validate,
  listUsers
);

export default router;
