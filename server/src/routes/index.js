import { Router } from 'express';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { getNonce, me, verify } from '../controllers/auth.controller.js';
import { getUser, upsertMe } from '../controllers/users.controller.js';
import { createTransaction, listTransactions } from '../controllers/transactions.controller.js';
import { claimFaucet, faucetStatus } from '../controllers/faucet.controller.js';
import { listLabels, saveLabel } from '../controllers/companies.controller.js';
import { payrollAddress } from '../services/payroll.service.js';

export const router = Router();

router.get('/health', (req, res) => {
  res.json({
    ok: true,
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    chainId: env.chainId,
    payroll: payrollAddress ?? null,
  });
});

// Wallet sign-in (SIWE)
router.get('/auth/nonce', getNonce);
router.post('/auth/verify', verify);
router.get('/auth/me', requireAuth, me);

// Public profiles (display names only)
router.get('/users/:address', getUser);
router.put('/users/me', requireAuth, upsertMe);

// Transaction log (hashes only, verified on-chain)
router.get('/transactions', listTransactions);
router.post('/transactions', requireAuth, createTransaction);

// Employer's private labels for employee addresses (owner checked on-chain)
router.get('/companies/:id/labels', requireAuth, listLabels);
router.put('/companies/:id/labels/:employee', requireAuth, saveLabel);

// Gas faucet
router.get('/faucet', faucetStatus); // ?address=0x…
router.post('/faucet', claimFaucet); // { address }
