import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { stockIn, stockOut } from '../controllers/stockController.js';
import { getTransaction, listTransactions } from '../controllers/stockHistoryController.js';

const router = Router();

router.use(requireAuth);
const movementValidation = [
  body('productId').isMongoId().withMessage('A valid productId is required'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive integer').toInt(),
  body('notes').optional().isString().trim().isLength({ max: 500 }).withMessage('Notes must be at most 500 characters')
];

router.post('/in', movementValidation, validate, stockIn);
router.post('/out', movementValidation, validate, stockOut);

const historyQueryValidation = [
  query('type').optional({ checkFalsy: true }).isIn(['IN', 'OUT']).withMessage('Type must be IN or OUT'),
  query('productId').optional({ checkFalsy: true }).isMongoId().withMessage('Invalid productId'),
  query('from').optional({ checkFalsy: true }).isISO8601().withMessage('Invalid from date'),
  query('to').optional({ checkFalsy: true }).isISO8601().withMessage('Invalid to date'),
  query('q').optional({ checkFalsy: true }).isString().trim().isLength({ max: 120 }).withMessage('Search is too long'),
  query('page').optional({ checkFalsy: true }).isInt({ min: 1 }).toInt().withMessage('Page must be a positive integer'),
  query('limit').optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }).toInt().withMessage('Limit must be between 1 and 100'),
  query('sortBy').optional({ checkFalsy: true }).isIn(['createdAt', 'quantity', 'type', 'previousStock', 'updatedStock']).withMessage('Invalid sort field'),
  query('order').optional({ checkFalsy: true }).isIn(['asc', 'desc']).withMessage('Order must be asc or desc')
];
const transactionId = param('id').isMongoId().withMessage('Invalid transaction id');

router.get('/transactions', historyQueryValidation, validate, listTransactions);
router.get('/transactions/:id', transactionId, validate, getTransaction);

export default router;
