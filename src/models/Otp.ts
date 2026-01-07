import mongoose from 'mongoose';

interface IOtp extends mongoose.Document {
  email: string;
  hash: string;
  createdAt: Date;
  attempts: number;
}

const otpSchema = new mongoose.Schema({
  email: { type: String, required: true },
  hash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now, expires: 600 } // Expires in 600 seconds (10 minutes)
});

// Compound index to ensure uniqueness per email if needed, 
// but usually we just query the latest.
// Let's index email for fast lookup.
otpSchema.index({ email: 1 });

const Otp = mongoose.model<IOtp>('Otp', otpSchema);
export default Otp;
