// Small signed session tokens: "<address>.<expiresAt>.<hmac>". No database lookup needed to check one.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

const SESSION_HOURS = 24;

// Without SESSION_SECRET (development only), a random secret is used: sessions end when the server restarts.
const secret = env.sessionSecret ?? randomBytes(32).toString('hex');

function sign(payload) {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function createSessionToken(address) {
  const expiresAt = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const payload = `${address.toLowerCase()}.${expiresAt}`;
  return { token: `${payload}.${sign(payload)}`, expiresAt };
}

/** Returns the signed-in address, or null if the token is missing, forged or expired. */
export function readSessionToken(token) {
  const parts = String(token ?? '').split('.');
  if (parts.length !== 3) return null;
  const [address, expiresAt, mac] = parts;
  const expected = Buffer.from(sign(`${address}.${expiresAt}`));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (Number(expiresAt) < Date.now()) return null;
  return address;
}
