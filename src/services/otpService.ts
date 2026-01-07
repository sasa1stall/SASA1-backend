import crypto from 'crypto';
import bcrypt from 'bcrypt';
import Otp from '../models/Otp';

export const generateOtp = (): string => {
  return crypto.randomInt(100000, 999999).toString();
};

export const storeOtp = async (email: string, otp: string) => {
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(otp, salt);
  
  // Remove any existing OTP for this email to avoid clutter/confusion
  await Otp.deleteMany({ email });

  await Otp.create({
    email,
    hash,
    attempts: 0
  });
};

export const verifyOtp = async (email: string, otp: string): Promise<{ valid: boolean; message?: string }> => {
  const record = await Otp.findOne({ email });

  if (!record) {
    return { valid: false, message: 'OTP not found. Please request a new one.' };
  }

  // Mongoose handles expiration via TTL index (record simply won't be found after expiry),
  // but there might be a slight delay. We can double check if needed, but TTL is usually sufficient.
  // Ideally, if it's expired, it's gone.

  if (record.attempts >= 5) {
    await Otp.deleteOne({ email });
    return { valid: false, message: 'Too many attempts. Please request a new one.' };
  }

  const isValid = await bcrypt.compare(otp, record.hash);

  if (!isValid) {
    record.attempts += 1;
    await record.save();
    return { valid: false, message: 'Invalid OTP' };
  }

  // OTP Valid
  await Otp.deleteOne({ email }); // Invalidate after use
  return { valid: true };
};
