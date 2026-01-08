import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import User from '../models/User';
import RefreshToken from '../models/RefreshToken';
import Cart from '../models/Cart';
import Order from '../models/Order';
import { generateAccessToken, generateRefreshToken, setTokenCookie } from '../utils/tokenUtils';
import { generateOtp, storeOtp, verifyOtp } from '../services/otpService';
import { sendOtpEmail } from '../services/emailService';
import jwt from 'jsonwebtoken';

// 1. Request Signup OTP
export const requestSignupOtp = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return;
  }

  const { name, email, mobile, password } = req.body;

  // Check if exists
  const userExists = await User.findOne({ $or: [{ email }, { mobile }] });
  if (userExists) {
    res.status(400).json({ message: 'User with this email or mobile already exists' });
    return;
  }

  // Generate OTP
  const otp = generateOtp();
  await storeOtp(email, otp);

  // Send Email (Async)
  const emailSent = await sendOtpEmail(email, otp); // Await for now to detect errors
  if (!emailSent) {
      res.status(500).json({ message: 'Failed to send OTP email. Please check server logs.' });
      return;
  }

  // Create a temporary token containing registration data (encrypted/signed)
  // In a real app with Redis, we would store this data in Redis linked to the email.
  // Stateless alternative: Sign the data into a JWT that the client sends back.
  // Note: Password should ideally be hashed *before* putting in JWT if we do this, 
  // but for simplicity here we assume the client stores the form state and resends it,
  // OR we sign it here. 
  // Let's ask the Client to just send the OTP + original form data again to `verifySignup`.
  // This is simpler for "Zero Cost/Memory" architecture (Stateless).

  res.json({ message: 'OTP sent to email successfully' });
};

// 2. Verify OTP & Register
export const verifySignup = async (req: Request, res: Response) => {
  const { name, email, mobile, password, otp } = req.body;

  // Verify OTP
  const otpResult = await verifyOtp(email, otp);
  if (!otpResult.valid) {
    res.status(400).json({ message: otpResult.message });
    return;
  }

  // Double Check Existence (Race condition)
  const userExists = await User.findOne({ $or: [{ email }, { mobile }] });
  if (userExists) {
    res.status(400).json({ message: 'User already exists' });
    return;
  }

  // Create User
  const user = await User.create({ name, email, mobile, password });

  if (user) {
    const accessToken = generateAccessToken(user);
    const refreshToken = await generateRefreshToken(user, req.ip || '');
    setTokenCookie(res, refreshToken.token);

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      accessToken,
    });
  } else {
     res.status(400).json({ message: 'Invalid user data' });
  }
};

export const loginUser = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (user && (await user.matchPassword(password))) {
    const accessToken = generateAccessToken(user);
    const refreshToken = await generateRefreshToken(user, req.ip || '');
    setTokenCookie(res, refreshToken.token);

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      accessToken,
    });
  } else {
    res.status(401).json({ message: 'Invalid email or password' });
  }
};

export const refreshToken = async (req: Request, res: Response) => {
  const token = req.cookies.refreshToken;
  
  if (!token) {
    res.status(401).json({ message: 'Token required' });
    return;
  }

  const rToken = await RefreshToken.findOne({ token }).populate('user');

  if (!rToken || !rToken.isActive) {
      if(rToken) {
        // Reuse detection: revoke all tokens for this user if a revoked/expired token is used
         await RefreshToken.updateMany({ user: rToken.user }, { revoked: new Date() });
      }
      res.status(401).json({ message: 'Invalid token' });
      return;
  }

  // Rotate token
  const newRefreshToken = await generateRefreshToken(rToken.user, req.ip || '');
  
  rToken.revoked = new Date();
  rToken.replacedByToken = newRefreshToken.token;
  await rToken.save();
  await newRefreshToken.save();

  setTokenCookie(res, newRefreshToken.token);
  
  // Generate new access token
  const accessToken = generateAccessToken(rToken.user);

  res.json({ accessToken });
};

export const logoutUser = async (req: Request, res: Response) => {
    // Revoke token if needed, or simply clear cookie
    const token = req.cookies.refreshToken;
    if(token) {
        const rToken = await RefreshToken.findOne({ token });
        if(rToken) {
            rToken.revoked = new Date();
            await rToken.save();
        }
    }
    
    res.clearCookie('refreshToken');
    res.json({ message: 'Logged out successfully' });
};

// Forgot Password Flow

export const requestPasswordReset = async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
    }

    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
        // Security: Don't reveal if user exists or not, OR just say regular error for now
        // For better UX during dev, we say not found. For prod security, send 200 anyway.
        // Let's stick to simple UX:
        res.status(404).json({ message: 'User with this email does not exist' });
        return;
    }

    const otp = generateOtp();
    await storeOtp(email, otp);

    const emailSent = await sendOtpEmail(email, otp, 'reset');
    if (!emailSent) {
        res.status(500).json({ message: 'Failed to send OTP email' });
        return;
    }

    res.json({ message: 'OTP sent to email successfully' });
};

export const resetPassword = async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
    }

    const { email, otp, newPassword } = req.body;

    // Verify OTP
    const otpResult = await verifyOtp(email, otp);
    if (!otpResult.valid) {
        res.status(400).json({ message: otpResult.message });
        return;
    }

    const user = await User.findOne({ email });
    if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
    }

    // Update Password
    user.password = newPassword; 
    // Mongoose middleware (pre-save) usually handles hashing if set up correctly.
    // If not, we might need to hash it here.
    // Let's check User model quickly to be sure, but usually 'user.password = ...; user.save()' triggers the pre-save hook.
    await user.save();

    res.json({ message: 'Password reset successfully. Please login with new password.' });
};

// Get User Profile
export const getProfile = async (req: Request | any, res: Response) => {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
        res.json(user);
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

// Update User Profile
export const updateProfile = async (req: Request | any, res: Response) => {
    const user = await User.findById(req.user._id);

    if (user) {
        user.name = req.body.name || user.name;
        user.mobile = req.body.mobile || user.mobile;
        
        // If user wants to change password
        if (req.body.currentPassword && req.body.newPassword) {
            const isMatch = await user.matchPassword(req.body.currentPassword);
            if (!isMatch) {
                res.status(400).json({ message: 'Current password is incorrect' });
                return;
            }
            user.password = req.body.newPassword;
        }

        const updatedUser = await user.save();
        
        res.json({
            _id: updatedUser._id,
            name: updatedUser.name,
            email: updatedUser.email,
            mobile: updatedUser.mobile,
            role: updatedUser.role,
        });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

// Delete User Account Permanently
export const deleteAccount = async (req: Request | any, res: Response) => {
    const { password } = req.body;
    
    if (!password) {
        res.status(400).json({ message: 'Password is required to delete account' });
        return;
    }

    const user = await User.findById(req.user._id);

    if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
    }

    // Verify password before deletion
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
        res.status(400).json({ message: 'Incorrect password' });
        return;
    }

    try {
        // Check for orders in progress (not delivered)
        const pendingOrders = await Order.find({
            user: user._id,
            status: { $ne: 'Delivered' }
        });

        if (pendingOrders.length > 0) {
            const statusList = pendingOrders.map(order => order.status).join(', ');
            res.status(400).json({ 
                message: `Cannot delete account. You have ${pendingOrders.length} order(s) in progress (${statusList}). Please wait until all orders are delivered.` 
            });
            return;
        }

        // Delete all associated data
        await Cart.deleteMany({ user: user._id });
        await Order.deleteMany({ user: user._id });
        await RefreshToken.deleteMany({ user: user._id });
        
        // Delete the user
        await User.findByIdAndDelete(user._id);

        // Clear the refresh token cookie
        res.clearCookie('refreshToken');

        res.json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Error deleting account:', error);
        res.status(500).json({ message: 'Failed to delete account' });
    }
};
