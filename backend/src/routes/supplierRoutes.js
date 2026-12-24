import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createSupplier, deleteSupplier, getSupplier, listSuppliers, updateSupplier } from '../controllers/supplierController.js';

const router = Router();
const id = param('id').isMongoId().withMessage('Invalid supplier id');
const fields = [
  body('name').trim().isLength({ min: 2, max: 160 }).withMessage('Name must be 2-160 characters'),
  body('email').optional({ checkFalsy: true }).isEmail().withMessage('Invalid email').normalizeEmail(),
  body('phone').optional().isString().isLength({ max: 40 }),
  body('company').optional().isString().isLength({ max: 160 }),
  body('address').optional().isString().isLength({ max: 500 }),
  body('notes').optional().isString().isLength({ max: 1000 })
];
router.use(requireAuth);
router.get('/', [query('q').optional({ checkFalsy: true }).isString().trim().isLength({ max: 120 }), query('page').optional({ checkFalsy: true }).isInt({ min: 1 }).toInt(), query('limit').optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }).toInt()], validate, listSuppliers);
router.post('/', fields, validate, createSupplier);
router.get('/:id', id, validate, getSupplier);
router.put('/:id', [id, ...fields], validate, updateSupplier);
router.delete('/:id', id, validate, deleteSupplier);
export default router;
