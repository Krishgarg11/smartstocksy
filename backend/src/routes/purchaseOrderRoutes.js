import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createPurchaseOrder, getPurchaseOrder, listPurchaseOrders, receivePurchaseOrder, updatePurchaseOrder, updatePurchaseOrderStatus } from '../controllers/purchaseOrderController.js';

const router = Router();
const id = param('id').isMongoId().withMessage('Invalid purchase order id');
const itemFields = [body('items').isArray({ min: 1 }).withMessage('At least one item is required'), body('items.*.productId').isMongoId().withMessage('Invalid product id'), body('items.*.orderedQuantity').isInt({ min: 1 }).withMessage('Ordered quantity must be positive').toInt(), body('items.*.unitCost').isFloat({ min: 0 }).withMessage('Unit cost must be non-negative').toFloat()];
const orderFields = [body('supplierId').isMongoId().withMessage('Invalid supplier id'), ...itemFields, body('expectedDeliveryDate').optional({ checkFalsy: true }).isISO8601().withMessage('Invalid expected delivery date'), body('notes').optional().isString().isLength({ max: 1000 })];
router.use(requireAuth);
router.get('/', [query('q').optional({ checkFalsy: true }).isString().trim().isLength({ max: 100 }), query('status').optional({ checkFalsy: true }).isIn(['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED']), query('supplierId').optional({ checkFalsy: true }).isMongoId(), query('page').optional({ checkFalsy: true }).isInt({ min: 1 }).toInt(), query('limit').optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }).toInt()], validate, listPurchaseOrders);
router.post('/', orderFields, validate, createPurchaseOrder);
router.get('/:id', id, validate, getPurchaseOrder);
router.put('/:id', [id, ...orderFields], validate, updatePurchaseOrder);
router.patch('/:id/status', [id, body('status').isIn(['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'])], validate, updatePurchaseOrderStatus);
router.post('/:id/receive', [id, body('items').isArray({ min: 1 }), body('items.*.productId').isMongoId(), body('items.*.quantity').isInt({ min: 1 }).toInt()], validate, receivePurchaseOrder);
export default router;
