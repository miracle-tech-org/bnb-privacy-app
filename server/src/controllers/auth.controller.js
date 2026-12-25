// Sign-In with Ethereum (EIP-4361): the wallet signs a readable message (free, no gas),
// the server checks the signature and returns a session token.
import { generateSiweNonce, parseSiweMessage, verifySiweMessage } from 'viem/siwe';
import { env } from '../config/env.js';
import { publicClient } from '../services/chain.js';
import { AuthNonce } from '../models/AuthNonce.js';
import { createSessionToken } from '../utils/session.js';
import { HttpError } from '../utils/httpError.js';

const allowedDomains = env.clientOrigins.map((o) => new URL(o).host);

export async function getNonce(req, res) {
  const nonce = generateSiweNonce();
  await AuthNonce.create({ nonce });
  res.json({ nonce });
}

export async function verify(req, res) {
  const { message, signature } = req.body ?? {};
  if (typeof message !== 'string' || typeof signature !== 'string') throw new HttpError(400, 'message and signature are required');

  const fields = parseSiweMessage(message);
  if (!fields.address || !fields.nonce) throw new HttpError(400, 'Not a valid sign-in message');
  if (!allowedDomains.includes(fields.domain)) throw new HttpError(400, `Sign-in for unknown site ${fields.domain}`);
  if (fields.chainId !== env.chainId) throw new HttpError(400, `Sign in on chain ${env.chainId}`);

  // The nonce can be used once only (stops replaying an old signed message)
  const used = await AuthNonce.findOneAndDelete({ nonce: fields.nonce });
  if (!used) throw new HttpError(401, 'Sign-in request expired, please try again');

  const valid = await verifySiweMessage(publicClient, {
    message,
    signature,
    domain: fields.domain,
    nonce: fields.nonce,
  });
  if (!valid) throw new HttpError(401, 'Signature does not match');

  const { token, expiresAt } = createSessionToken(fields.address);
  res.json({ token, address: fields.address, expiresAt });
}

export function me(req, res) {
  res.json({ address: req.wallet });
}
