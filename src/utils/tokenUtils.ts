import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import RefreshToken from '../models/RefreshToken';
import { Response } from 'express';

export const generateAccessToken = (user: any) => {
  return jwt.sign(
    { id: user._id, role: user.role }, 
    process.env.JWT_SECRET as string, 
    { expiresIn: '15m' } // Short-lived Access Token
  );
};

export const generateRefreshToken = async (user: any, ipAddress: string) => {
  // Create a random token string
  const token = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const refreshToken = new RefreshToken({
    user: user._id,
    token,
    expiresAt,
  });

  await refreshToken.save();
  return refreshToken;
};

export const setTokenCookie = (res: Response, token: string) => {
  const cookieOptions = {
    httpOnly: true, // Not accessible via JS
    secure: process.env.NODE_ENV === 'production', // Send only over HTTPS
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict' as 'none' | 'lax' | 'strict', // CSRF protection
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
  };
  
  res.cookie('refreshToken', token, cookieOptions);
};
