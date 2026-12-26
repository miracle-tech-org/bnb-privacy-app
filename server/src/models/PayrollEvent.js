import mongoose from 'mongoose';

// Public ConfidentialPayroll events, copied from the chain by the event indexer so pages can list
// payroll runs and payslips without scanning logs themselves. Nothing here is secret: amounts stay
// encrypted on-chain and are never part of these events.
const payrollEventSchema = new mongoose.Schema({
  chainId: { type: Number, required: true },
  payroll: { type: String, required: true, lowercase: true }, // contract address
  kind: { type: String, required: true, enum: ['run', 'paid'] }, // PayrollRun | EmployeePaid
  companyId: { type: String, required: true },
  runId: { type: Number, required: true },
  employee: { type: String, lowercase: true }, // EmployeePaid only
  from: Number, // PayrollRun only: employee index range paid in this run
  to: Number,
  blockNumber: { type: Number, required: true },
  logIndex: { type: Number, required: true },
  txHash: { type: String, required: true, lowercase: true },
  time: { type: Number, required: true }, // block timestamp, seconds
});

payrollEventSchema.index({ chainId: 1, payroll: 1, txHash: 1, logIndex: 1 }, { unique: true });
payrollEventSchema.index({ chainId: 1, payroll: 1, kind: 1, companyId: 1, blockNumber: -1 });

export const PayrollEvent = mongoose.model('PayrollEvent', payrollEventSchema);

// How far the indexer has read, per chain and contract. `lastHash` detects a restarted local chain.
const indexerStateSchema = new mongoose.Schema({
  chainId: { type: Number, required: true },
  payroll: { type: String, required: true, lowercase: true },
  nextBlock: { type: Number, required: true },
  lastHash: String,
});
indexerStateSchema.index({ chainId: 1, payroll: 1 }, { unique: true });

export const IndexerState = mongoose.model('IndexerState', indexerStateSchema);
