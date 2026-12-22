import { Router } from 'express';
import { body, param } from 'express-validator';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createProduct, deleteProduct, getProduct, listProducts, updateProduct } from '../controllers/productController.js';

const router = Router();
const id = param('id').isMongoId().withMessage('Invalid product id');
const productFields = [
  body('name').trim().isLength({ min: 2, max: 160 }).withMessage('Name must be 2-160 characters'),
  body('SKU').trim().isLength({ min: 1, max: 80 }).withMessage('SKU is required'),
  body('description').optional().isString().isLength({ max: 1000 }),
  body('category').optional({ nullable: true }).isMongoId().withMessage('Invalid category id'),
  body('purchasePrice').isFloat({ min: 0 }).withMessage('Purchase price must be non-negative'),
  body('sellingPrice').isFloat({ min: 0 }).withMessage('Selling price must be non-negative'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('minStockLevel').isInt({ min: 0 }).withMessage('Minimum stock must be a non-negative integer'),
  body('supplier').optional().isString().isLength({ max: 160 })
];
router.use(requireAuth);
router.get('/', listProducts);
router.post('/', productFields, validate, createProduct);
router.get('/:id', id, validate, getProduct);
router.put('/:id', [id, ...productFields], validate, updateProduct);
router.delete('/:id', id, validate, deleteProduct);
export default router;
