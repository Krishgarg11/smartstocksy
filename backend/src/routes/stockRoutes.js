import { Router } from 'express';
import { body } from 'express-validator';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { stockIn } from '../controllers/stockController.js';

const router = Router();

router.use(requireAuth);
router.post('/in', [
  body('productId').isMongoId().withMessage('A valid productId is required'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive integer').toInt(),
  body('notes').optional().isString().trim().isLength({ max: 500 }).withMessage('Notes must be at most 500 characters')
], validate, stockIn);

export default router;
