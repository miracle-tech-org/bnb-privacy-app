import mongoose from 'mongoose';

// One row per test-BNB drip, used for the per-wallet, per-IP and daily limits.
const faucetClaimSchema = new mongoose.Schema(
  {
    address: { type: String, required: true, lowercase: true },
    ip: { type: String, required: true },
    amount: { type: String, required: true }, // tBNB, as a decimal string
    txHash: { type: String, required: true, lowercase: true },
  },
  { timestamps: true },
);

faucetClaimSchema.index({ address: 1, createdAt: -1 });
faucetClaimSchema.index({ ip: 1, createdAt: -1 });
// Old claims are removed automatically after 30 days
faucetClaimSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export const FaucetClaim = mongoose.model('FaucetClaim', faucetClaimSchema);
