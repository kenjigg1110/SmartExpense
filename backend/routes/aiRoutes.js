import { Router } from 'express';
import { analyze, classify } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/classify', classify);
router.post('/analysis', analyze);

export default router;
