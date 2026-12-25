import mongoose from 'mongoose';

// PRIVACY RULE: only store public, non-sensitive data here.
// Never save decrypted amounts, balances or anything the smart contract keeps encrypted.
// If the database leaks, it must not undo the privacy the contracts give.
const userSchema = new mongoose.Schema(
  {
    walletAddress: { type: String, required: true, unique: true, lowercase: true, trim: true },
    displayName: { type: String, trim: true, maxlength: 64 },
    role: { type: String, enum: ['admin', 'member'], default: 'member' },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);
