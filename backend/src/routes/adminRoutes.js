import { Router } from 'express';
import { getAdminOverview, listUsers } from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireAdmin);
router.get('/overview', getAdminOverview);
router.get('/users', listUsers);

export default router;
