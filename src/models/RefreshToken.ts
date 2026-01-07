import mongoose from 'mongoose';

interface IRefreshToken extends mongoose.Document {
  user: mongoose.Types.ObjectId;
  token: string;
  expiresAt: Date;
  revoked: Date | null;
  replacedByToken: string | null;
  isExpired: boolean;
  isActive: boolean;
}

const refreshTokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  token: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  revoked: { type: Date, default: null },
  replacedByToken: { type: String, default: null },
}, { timestamps: true });

// Virtuals for status
refreshTokenSchema.virtual('isExpired').get(function (this: IRefreshToken) {
  return Date.now() >= this.expiresAt.getTime();
});

refreshTokenSchema.virtual('isActive').get(function (this: IRefreshToken) {
  return !this.revoked && !this.isExpired;
});

const RefreshToken = mongoose.model<IRefreshToken>('RefreshToken', refreshTokenSchema);
export default RefreshToken;
