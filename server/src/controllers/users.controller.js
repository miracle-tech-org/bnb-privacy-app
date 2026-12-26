import { getAddress, isAddress } from 'viem';
import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';

function parseWallet(value) {
  if (!isAddress(value ?? '')) throw new HttpError(400, 'Invalid wallet address');
  return getAddress(value).toLowerCase();
}

export async function getUser(req, res) {
  const user = await User.findOne({ walletAddress: parseWallet(req.params.address) }).select('walletAddress displayName');
  if (!user) throw new HttpError(404, 'User not found');
  res.json(user);
}

/** The signed-in wallet's own profile; an empty one until it saves a display name. */
export async function getMe(req, res) {
  const user = await User.findOne({ walletAddress: req.wallet }).select('walletAddress displayName');
  res.json(user ?? { walletAddress: req.wallet, displayName: '' });
}

/** Saves the signed-in wallet's own public profile (display name). */
export async function upsertMe(req, res) {
  const user = await User.findOneAndUpdate(
    { walletAddress: req.wallet },
    { $set: { displayName: req.body?.displayName ?? '' } },
    { new: true, upsert: true, runValidators: true },
  ).select('walletAddress displayName');
  res.json(user);
}
