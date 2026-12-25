import mongoose from 'mongoose';

// The employer's private notes about an employee address: a display name and a role.
// Only the company owner can read or change them (checked on-chain). Never salary data.
const employeeLabelSchema = new mongoose.Schema(
  {
    chainId: { type: Number, required: true },
    companyId: { type: Number, required: true },
    employee: { type: String, required: true, lowercase: true },
    name: { type: String, trim: true, maxlength: 64 },
    role: { type: String, trim: true, maxlength: 64 },
  },
  { timestamps: true },
);

employeeLabelSchema.index({ chainId: 1, companyId: 1, employee: 1 }, { unique: true });

export const EmployeeLabel = mongoose.model('EmployeeLabel', employeeLabelSchema);
