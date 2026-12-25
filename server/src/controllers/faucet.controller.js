import { getAddress, isAddress } from 'viem';
import { env } from '../config/env.js';
import { FaucetClaim } from '../models/FaucetClaim.js';
import {
  dripAmount,
  faucetAddress,
  faucetEnabled,
  formatEther,
  getBalance,
  getFaucetBalance,
  minBalance,
  sendDrip,
  symbol,
} from '../services/faucet.service.js';
import { HttpError } from '../utils/httpError.js';

// Only BSC testnet has a public faucet to point users to
const OFFICIAL_FAUCET = env.chainId === 97 ? 'https://www.bnbchain.org/en/testnet-faucet' : null;
const cooldownMs = env.faucet.cooldownHours * 60 * 60 * 1000;
const isLocalChain = env.chainId === 31337;

// Requests being processed right now, so double clicks can't claim twice
const pending = new Set();

function parseWallet(value) {
  if (!isAddress(value ?? '')) throw new HttpError(400, 'Invalid wallet address');
  return getAddress(value);
}

// Works out whether a wallet can claim, and if not, why.
async function checkEligibility(address, ip) {
  // Answer instantly when the faucet is off, instead of waiting on slow RPC calls
  if (!faucetEnabled) {
    return { eligible: false, reason: 'Faucet is not configured', balance: null, nextClaimAt: null, faucetBalance: '0' };
  }

  const since = new Date(Date.now() - cooldownMs);
  const [balance, faucetBalance, lastByAddress, lastByIp, claimsToday] = await Promise.all([
    getBalance(address),
    getFaucetBalance(),
    FaucetClaim.findOne({ address: address.toLowerCase(), createdAt: { $gt: since } }).sort({ createdAt: -1 }),
    // The per-IP limit stops one person farming many wallets on a public testnet.
    // On the local chain every test user shares one IP, so it is skipped there.
    ip && !isLocalChain ? FaucetClaim.findOne({ ip, createdAt: { $gt: since } }).sort({ createdAt: -1 }) : null,
    FaucetClaim.countDocuments({ createdAt: { $gt: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
  ]);

  const last = lastByAddress ?? lastByIp;
  let reason = null;
  if (balance >= minBalance) reason = `Wallet already has enough ${symbol} for gas`;
  else if (last) reason = 'Already claimed recently';
  else if (claimsToday >= env.faucet.dailyCap) reason = 'Daily faucet limit reached, try again later';
  else if (faucetBalance < dripAmount * 2n) reason = 'Faucet is empty, please use the official faucet';

  return {
    eligible: reason === null,
    reason,
    balance: formatEther(balance),
    nextClaimAt: last ? new Date(last.createdAt.getTime() + cooldownMs) : null,
    faucetBalance: formatEther(faucetBalance),
  };
}

export async function faucetStatus(req, res) {
  const address = parseWallet(req.query.address);
  const status = await checkEligibility(address, req.ip);
  res.json({
    enabled: faucetEnabled,
    faucetAddress: faucetAddress ?? null,
    amount: formatEther(dripAmount),
    minBalance: formatEther(minBalance),
    officialFaucet: OFFICIAL_FAUCET,
    symbol,
    chainId: env.chainId,
    ...status,
  });
}

export async function claimFaucet(req, res) {
  const address = parseWallet(req.body.address);
  const key = address.toLowerCase();
  if (pending.has(key) || pending.has(req.ip)) throw new HttpError(429, 'A claim is already in progress');

  pending.add(key).add(req.ip);
  try {
    const status = await checkEligibility(address, req.ip);
    if (!status.eligible) {
      const code = status.reason === 'Already claimed recently' || status.reason?.startsWith('Daily') ? 429 : 400;
      throw new HttpError(code, status.reason);
    }

    const txHash = await sendDrip(address);
    await FaucetClaim.create({ address: key, ip: req.ip, amount: formatEther(dripAmount), txHash });
    res.status(201).json({ txHash, amount: formatEther(dripAmount) });
  } finally {
    pending.delete(key);
    pending.delete(req.ip);
  }
}
