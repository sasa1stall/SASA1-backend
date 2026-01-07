import express from 'express';
import { subscribeUser } from '../controllers/notificationController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.post('/subscribe', protect, subscribeUser);

export default router;
