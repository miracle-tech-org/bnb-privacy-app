import { readSessionToken } from '../utils/session.js';
import { HttpError } from '../utils/httpError.js';

/** Requires "Authorization: Bearer <token>" from /api/auth/verify. Sets req.wallet (lowercase address). */
export function requireAuth(req, res, next) {
  const header = req.get('authorization') ?? '';
  const wallet = readSessionToken(header.startsWith('Bearer ') ? header.slice(7) : null);
  if (!wallet) return next(new HttpError(401, 'Sign in with your wallet first'));
  req.wallet = wallet;
  next();
}
