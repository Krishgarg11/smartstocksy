import { Router } from 'express';
import { body } from 'express-validator';
import { heartbeat, login, logout, me, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const email = body('email').isEmail().withMessage('A valid email is required').normalizeEmail();
const password = body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters');

router.post('/register', [body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'), email, password], validate, register);
router.post('/login', [email, body('password').notEmpty().withMessage('Password is required')], validate, login);
router.get('/me', requireAuth, me);
router.post('/heartbeat', requireAuth, heartbeat);
router.post('/logout', requireAuth, logout);

export default router;
