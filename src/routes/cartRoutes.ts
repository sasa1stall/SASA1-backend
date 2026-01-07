import express from 'express';
import { protect } from '../middleware/authMiddleware';
import { getCart, addToCart, removeFromCart, clearCart, syncCart } from '../controllers/cartController';

const router = express.Router();

router.get('/', protect, getCart);
router.post('/', protect, addToCart);
router.post('/remove', protect, removeFromCart);
router.post('/sync', protect, syncCart);
router.delete('/', protect, clearCart);

export default router;
