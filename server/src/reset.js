import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { pool } from './db.js';
import { config } from './config.js';

// ============================================================
//  Wipes ALL data for a fresh start:
//    • clears products, users, builds, orders, order items
//    • deletes uploaded/generated images from /uploads
//    • re-seeds a single default admin so you can still log in
//
//  Run with:  npm run reset
//  (This is destructive — it permanently removes all data.)
// ============================================================

const UPLOAD_DIR = config.uploadDir;

async function clearUploads() {
  if (!fs.existsSync(UPLOAD_DIR)) return 0;
  const files = fs.readdirSync(UPLOAD_DIR);
  let removed = 0;
  for (const file of files) {
    if (file === '.gitkeep') continue; // keep the folder placeholder
    fs.rmSync(path.join(UPLOAD_DIR, file), { force: true });
    removed++;
  }
  return removed;
}

async function reset() {
  // Delete children before parents (foreign keys are enforced).
  const tables = ['order_items', 'orders', 'build_items', 'products', 'users', 'admins'];
  for (const t of tables) {
    await pool.query(`DELETE FROM ${t}`);
  }

  // Restart auto-increment IDs from 1 (ignore if the table doesn't exist yet).
  try {
    await pool.query('DELETE FROM sqlite_sequence');
  } catch {
    /* no sequences yet — nothing to reset */
  }

  // Re-seed the default admin so the admin panel is still reachable.
  const hash = await bcrypt.hash(config.seed.password, 10);
  await pool.query('INSERT INTO admins (username, password_hash) VALUES (?, ?)', [
    config.seed.username,
    hash,
  ]);

  const removedFiles = await clearUploads();

  console.log('✓ Database cleared — all products, users, orders and carts removed.');
  console.log(`✓ Removed ${removedFiles} uploaded image file(s).`);
  console.log('✓ Default admin re-seeded:');
  console.log(`    username: ${config.seed.username}`);
  console.log(`    password: ${config.seed.password}`);
  console.log('  ⚠  Change this password after logging in.');
  await pool.end();
}

reset().catch((err) => {
  console.error('✗ Reset failed:', err.message);
  process.exit(1);
});
