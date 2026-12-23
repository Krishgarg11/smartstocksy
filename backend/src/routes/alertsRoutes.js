import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getAlerts } from '../controllers/alertsController.js';

const router = Router();
router.get('/', requireAuth, getAlerts);

export default router;
