import bcrypt from 'bcryptjs';
import { pool } from './db.js';
import { config } from './config.js';

// Creates (or updates) the default admin account using a bcrypt-hashed
// password. Safe to run multiple times — it upserts on the username.
async function seed() {
  const { username, password } = config.seed;
  const hash = await bcrypt.hash(password, 10);

  // Portable upsert (works on both SQLite and MySQL): update if the admin
  // already exists, otherwise insert.
  const [existing] = await pool.query(
    'SELECT id FROM admins WHERE username = ?',
    [username]
  );

  if (existing.length) {
    await pool.query('UPDATE admins SET password_hash = ? WHERE username = ?', [
      hash,
      username,
    ]);
  } else {
    await pool.query(
      'INSERT INTO admins (username, password_hash) VALUES (?, ?)',
      [username, hash]
    );
  }

  console.log('✓ Default admin seeded.');
  console.log(`  username: ${username}`);
  console.log(`  password: ${password}`);
  console.log('  ⚠  Change this password after your first login!');
  await pool.end();
}

seed().catch((err) => {
  console.error('✗ Seeding failed:', err.message);
  process.exit(1);
});
