import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { config } from './config.js';

// Quick read-only dump of the database contents. Run with:
//   npm run db:view
const db = new DatabaseSync(path.join(config.dataDir, 'xtreme.db'));

const admins = db.prepare('SELECT id, username, created_at FROM admins').all();
const users = db.prepare('SELECT id, username, created_at FROM users').all();
const products = db
  .prepare('SELECT id, name, price, category, image_url, created_at FROM products ORDER BY id')
  .all();
const build = db
  .prepare(
    `SELECT bi.user_id, u.username, bi.product_id, p.name AS product, bi.quantity
       FROM build_items bi
       JOIN users u ON u.id = bi.user_id
       JOIN products p ON p.id = bi.product_id
      ORDER BY bi.user_id, bi.id`
  )
  .all();

console.log(`\n=== ADMINS (${admins.length}) ===`);
console.table(admins);

console.log(`\n=== USERS (${users.length}) ===`);
console.table(users);

console.log(`\n=== PRODUCTS (${products.length}) ===`);
console.table(
  products.map((p) => ({
    id: p.id,
    name: p.name,
    price: p.price,
    category: p.category,
    image: p.image_url || '—',
  }))
);

console.log(`\n=== BUILD ITEMS (${build.length}) ===`);
console.table(build);

const orders = db
  .prepare(
    `SELECT o.id, u.username, o.full_name, o.total, o.status, o.created_at
       FROM orders o LEFT JOIN users u ON u.id = o.user_id
      ORDER BY o.id`
  )
  .all();
const orderItems = db
  .prepare('SELECT order_id, product_name, price, quantity FROM order_items ORDER BY order_id, id')
  .all();

console.log(`\n=== ORDERS (${orders.length}) ===`);
console.table(orders);

console.log(`\n=== ORDER ITEMS (${orderItems.length}) ===`);
console.table(orderItems);

db.close();
