import { getAddress, isAddress, isHash } from 'viem';
import { TxRecord } from '../models/TxRecord.js';
import { HttpError } from '../utils/httpError.js';
import { env } from '../config/env.js';
import { publicClient } from '../services/chain.js';

const ACTIONS = ['claim', 'transfer', 'create-company', 'add-employee', 'update-salary', 'remove-employee', 'set-auditor', 'authorize-payroll', 'run-payroll'];

export async function listTransactions(req, res) {
  const filter = { chainId: env.chainId };
  if (req.query.from) {
    if (!isAddress(req.query.from)) throw new HttpError(400, 'Invalid address');
    filter.from = getAddress(req.query.from).toLowerCase();
  }
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const records = await TxRecord.find(filter).sort({ createdAt: -1 }).limit(limit).select('-__v');
  res.json(records);
}

/** Logs a transaction hash for the signed-in wallet, after checking on-chain that this wallet really sent it. */
export async function createTransaction(req, res) {
  const { txHash, action } = req.body ?? {};
  if (!isHash(txHash ?? '')) throw new HttpError(400, 'Invalid txHash');
  if (!ACTIONS.includes(action)) throw new HttpError(400, `action must be one of: ${ACTIONS.join(', ')}`);

  const tx = await publicClient.getTransaction({ hash: txHash }).catch(() => null);
  if (!tx) throw new HttpError(400, 'Transaction not found on chain');
  if (tx.from.toLowerCase() !== req.wallet) throw new HttpError(403, 'This transaction was sent by another wallet');
  if (!tx.to) throw new HttpError(400, 'Contract deployments are not logged');

  const record = await TxRecord.create({
    txHash,
    chainId: env.chainId,
    contractAddress: tx.to,
    action,
    from: req.wallet,
  });
  res.status(201).json(record);
}
