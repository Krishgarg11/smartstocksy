import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getReports } from '../controllers/reportsController.js';

const router = Router();
router.get('/', requireAuth, getReports);
export default router;
