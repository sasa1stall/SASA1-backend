import express from 'express';
import { check } from 'express-validator';
import { 
  requestSignupOtp, 
  verifySignup, 
  loginUser, 
  refreshToken, 
  logoutUser,
  requestPasswordReset,
  resetPassword,
  getProfile,
  updateProfile,
  deleteAccount
} from '../controllers/authController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.post(
  '/signup/request-otp',
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('mobile', 'Please include a valid 10-digit Indian mobile number').matches(/^[6-9]\d{9}$/),
    check('password', 'Password must be at least 8 characters long').isLength({ min: 8 }),
  ],
  requestSignupOtp
);

router.post('/signup/verify', verifySignup);

router.post(
  '/login',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password is required').exists(),
  ],
  loginUser
);
router.post('/refresh-token', refreshToken);
router.post('/logout', logoutUser);

// Forgot Password Routes
router.post(
  '/forgot-password',
  [
    check('email', 'Please include a valid email').isEmail(),
  ],
  requestPasswordReset
);

router.post(
  '/reset-password',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('otp', 'OTP is required').not().isEmpty(),
    check('newPassword', 'Password must be at least 8 characters long').isLength({ min: 8 }),
  ],
  resetPassword
);

// Profile Routes
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.delete('/account', protect, deleteAccount);

export default router;


