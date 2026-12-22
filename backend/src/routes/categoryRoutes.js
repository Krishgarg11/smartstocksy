import { Router } from 'express';
import { body, param } from 'express-validator';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCategory, deleteCategory, getCategory, listCategories, updateCategory } from '../controllers/categoryController.js';

const router = Router();
const id = param('id').isMongoId().withMessage('Invalid category id');
const fields = [body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'), body('description').optional().isString().isLength({ max: 500 }).withMessage('Description is too long')];
router.use(requireAuth);
router.get('/', listCategories);
router.post('/', fields, validate, createCategory);
router.get('/:id', id, validate, getCategory);
router.put('/:id', [id, ...fields], validate, updateCategory);
router.delete('/:id', id, validate, deleteCategory);
export default router;
