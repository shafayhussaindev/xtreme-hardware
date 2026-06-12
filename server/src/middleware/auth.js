import jwt from 'jsonwebtoken';
import { config } from '../config.js';

// Verifies the JWT and attaches { id, username, role } to req.auth.
// Use this as the base guard; compose with the role helpers below.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const payload = jwt.verify(token, config.jwt.secret);
    req.auth = {
      id: payload.id,
      username: payload.username,
      role: payload.role || 'user',
    };
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

// Only admins may pass (used for product create/update/delete).
export function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.auth.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    next();
  });
}

// Only regular shoppers may pass (used for the build/cart, which is keyed
// to the users table).
export function requireUser(req, res, next) {
  requireAuth(req, res, () => {
    if (req.auth.role !== 'user') {
      return res
        .status(403)
        .json({ error: 'Please sign in as a customer to use your build.' });
    }
    next();
  });
}
