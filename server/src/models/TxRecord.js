import mongoose from 'mongoose';

// A log of onchain actions made through the app.
// Judges ask for verifiable evidence (transaction hashes), so we keep them here to list in the UI and README.
// Store the hash and the action name only, never the encrypted inputs or their clear values.
const txRecordSchema = new mongoose.Schema(
  {
    txHash: { type: String, required: true, unique: true, lowercase: true },
    chainId: { type: Number, required: true },
    contractAddress: { type: String, required: true, lowercase: true },
    action: { type: String, required: true, trim: true, maxlength: 64 },
    from: { type: String, required: true, lowercase: true },
  },
  { timestamps: true },
);

txRecordSchema.index({ from: 1, createdAt: -1 });

export const TxRecord = mongoose.model('TxRecord', txRecordSchema);
