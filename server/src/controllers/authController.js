import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { config } from '../config.js';

// Sign a JWT carrying the account id, username and role ('admin' | 'user').
function signToken(account) {
  return jwt.sign(
    { id: account.id, username: account.username, role: account.role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

// POST /api/auth/login
// Checks the admins table first, then the users table. Returns a JWT plus
// the account (including its role) so the client knows where to route.
export async function login(req, res, next) {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res
        .status(400)
        .json({ error: 'Username and password are required.' });
    }

    // 1) Try admin.
    const [admins] = await pool.query(
      'SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1',
      [username]
    );
    if (admins[0] && (await bcrypt.compare(password, admins[0].password_hash))) {
      const account = { id: admins[0].id, username: admins[0].username, role: 'admin' };
      return res.json({ token: signToken(account), account });
    }

    // 2) Try regular user.
    const [users] = await pool.query(
      'SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1',
      [username]
    );
    if (users[0] && (await bcrypt.compare(password, users[0].password_hash))) {
      const account = { id: users[0].id, username: users[0].username, role: 'user' };
      return res.json({ token: signToken(account), account });
    }

    // Same message regardless of which lookup failed.
    return res.status(401).json({ error: 'Invalid credentials.' });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/register
// Creates a new shopper account and logs them straight in.
export async function register(req, res, next) {
  try {
    const { username, password } = req.body || {};

    if (!username || !String(username).trim()) {
      return res.status(400).json({ error: 'Username is required.' });
    }
    if (!password || String(password).length < 4) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 4 characters.' });
    }

    const uname = String(username).trim();

    // Disallow names already taken by a user or an admin.
    const [existingUsers] = await pool.query(
      'SELECT id FROM users WHERE username = ?',
      [uname]
    );
    const [existingAdmins] = await pool.query(
      'SELECT id FROM admins WHERE username = ?',
      [uname]
    );
    if (existingUsers.length || existingAdmins.length) {
      return res.status(409).json({ error: 'That username is already taken.' });
    }

    const hash = await bcrypt.hash(String(password), 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [uname, hash]
    );

    const account = { id: result.insertId, username: uname, role: 'user' };
    res.status(201).json({ token: signToken(account), account });
  } catch (err) {
    next(err);
  }
}
