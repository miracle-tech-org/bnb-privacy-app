import { Router } from 'express';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { getNonce, me, verify } from '../controllers/auth.controller.js';
import { getMe, getUser, upsertMe } from '../controllers/users.controller.js';
import { createTransaction, listTransactions } from '../controllers/transactions.controller.js';
import { claimFaucet, faucetStatus } from '../controllers/faucet.controller.js';
import { listLabels, saveLabel } from '../controllers/companies.controller.js';
import { listPayments, listRuns } from '../controllers/events.controller.js';
import { getPayrollAddress } from '../services/payroll.service.js';

export const router = Router();

router.get('/health', (req, res) => {
  res.json({
    ok: true,
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    chainId: env.chainId,
    payroll: getPayrollAddress() ?? null,
  });
});

// Wallet sign-in (SIWE)
router.get('/auth/nonce', getNonce);
router.post('/auth/verify', verify);
router.get('/auth/me', requireAuth, me);

// Public profiles (display names only)
router.get('/users/me', requireAuth, getMe);
router.get('/users/:address', getUser);
router.put('/users/me', requireAuth, upsertMe);

// Transaction log (hashes only, verified on-chain)
router.get('/transactions', listTransactions);
router.post('/transactions', requireAuth, createTransaction);

// Employer's private labels for employee addresses (owner checked on-chain)
router.get('/companies/:id/labels', requireAuth, listLabels);
router.put('/companies/:id/labels/:employee', requireAuth, saveLabel);

// Public payroll events, indexed from the chain (dates and runs only, amounts stay encrypted)
router.get('/companies/:id/runs', listRuns);
router.get('/companies/:id/payments', listPayments); // ?employee=0x…

// Gas faucet
router.get('/faucet', faucetStatus); // ?address=0x…
router.post('/faucet', claimFaucet); // { address }
