import mongoose from 'mongoose';

// One-time nonces for Sign-In with Ethereum. Each is deleted when used, or after 10 minutes.
const authNonceSchema = new mongoose.Schema({
  nonce: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now, expires: 600 },
});

export const AuthNonce = mongoose.model('AuthNonce', authNonceSchema);
