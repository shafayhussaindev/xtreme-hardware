import { pool } from '../db.js';

export const ORDER_STATUSES = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

// Attach the line items to a list of orders (one extra query, grouped in JS).
async function attachItems(orders) {
  if (!orders.length) return orders;
  const ids = orders.map((o) => o.id);
  const placeholders = ids.map(() => '?').join(',');
  const [items] = await pool.query(
    `SELECT order_id, product_id, product_name, price, quantity
       FROM order_items
      WHERE order_id IN (${placeholders})`,
    ids
  );
  const byOrder = new Map(orders.map((o) => [o.id, { ...o, items: [] }]));
  for (const it of items) byOrder.get(it.order_id)?.items.push(it);
  return ids.map((id) => byOrder.get(id));
}

// POST /api/orders  (user) — place an order from the user's current build.
export async function placeOrder(req, res, next) {
  try {
    const { full_name, email, address, city, postal_code, country, phone } =
      req.body || {};

    // Validate required shipping fields.
    const required = { full_name, email, address, city, country };
    const missing = Object.entries(required)
      .filter(([, v]) => !v || !String(v).trim())
      .map(([k]) => k.replace('_', ' '));
    if (missing.length) {
      return res
        .status(400)
        .json({ error: `Please provide: ${missing.join(', ')}.` });
    }
    if (!/^\S+@\S+\.\S+$/.test(String(email))) {
      return res.status(400).json({ error: 'Please provide a valid email.' });
    }

    // Read the build, snapshotting current product name + price.
    const [buildItems] = await pool.query(
      `SELECT bi.product_id, bi.quantity, p.name AS product_name, p.price
         FROM build_items bi
         JOIN products p ON p.id = bi.product_id
        WHERE bi.user_id = ?`,
      [req.auth.id]
    );

    if (!buildItems.length) {
      return res.status(400).json({ error: 'Your build is empty.' });
    }

    const total = buildItems.reduce(
      (sum, i) => sum + Number(i.price) * i.quantity,
      0
    );

    // Create the order and its items atomically; clear the build afterwards.
    await pool.query('BEGIN');
    try {
      const [orderResult] = await pool.query(
        `INSERT INTO orders
           (user_id, full_name, email, address, city, postal_code, country, phone, total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.auth.id,
          String(full_name).trim(),
          String(email).trim(),
          String(address).trim(),
          String(city).trim(),
          postal_code ? String(postal_code).trim() : null,
          String(country).trim(),
          phone ? String(phone).trim() : null,
          total,
        ]
      );
      const orderId = orderResult.insertId;

      for (const item of buildItems) {
        await pool.query(
          `INSERT INTO order_items (order_id, product_id, product_name, price, quantity)
           VALUES (?, ?, ?, ?, ?)`,
          [orderId, item.product_id, item.product_name, item.price, item.quantity]
        );
      }

      await pool.query('DELETE FROM build_items WHERE user_id = ?', [req.auth.id]);
      await pool.query('COMMIT');

      const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [orderId]);
      const [withItems] = await attachItems(rows);
      res.status(201).json(withItems);
    } catch (err) {
      await pool.query('ROLLBACK');
      throw err;
    }
  } catch (err) {
    next(err);
  }
}

// GET /api/orders  (user) — the signed-in shopper's own orders, newest first.
export async function getMyOrders(req, res, next) {
  try {
    const [orders] = await pool.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC',
      [req.auth.id]
    );
    res.json(await attachItems(orders));
  } catch (err) {
    next(err);
  }
}

// GET /api/orders/all  (admin) — every order, with the buyer's username.
export async function getAllOrders(_req, res, next) {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, u.username
         FROM orders o
         LEFT JOIN users u ON u.id = o.user_id
        ORDER BY o.created_at DESC, o.id DESC`
    );
    res.json(await attachItems(orders));
  } catch (err) {
    next(err);
  }
}

// PUT /api/orders/:id/cancel  (user) — a shopper cancels their OWN order.
// Only allowed while the order is still pending or processing.
export async function cancelMyOrder(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, status FROM orders WHERE id = ? AND user_id = ?',
      [req.params.id, req.auth.id]
    );
    const order = rows[0];
    if (!order) {
      // Either it doesn't exist or it isn't theirs — don't distinguish.
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (order.status === 'cancelled') {
      return res.status(400).json({ error: 'This order is already cancelled.' });
    }
    if (order.status === 'shipped' || order.status === 'delivered') {
      return res.status(400).json({
        error: `Sorry, this order has already ${order.status} and can't be cancelled. Please contact support.`,
      });
    }

    await pool.query('UPDATE orders SET status = ? WHERE id = ?', [
      'cancelled',
      order.id,
    ]);
    res.json({ success: true, id: order.id, status: 'cancelled' });
  } catch (err) {
    next(err);
  }
}

// PUT /api/orders/:id/status  (admin) — move an order through its lifecycle.
export async function updateOrderStatus(req, res, next) {
  try {
    const { status } = req.body || {};
    if (!ORDER_STATUSES.includes(status)) {
      return res
        .status(400)
        .json({ error: `Status must be one of: ${ORDER_STATUSES.join(', ')}.` });
    }
    const [existing] = await pool.query('SELECT id FROM orders WHERE id = ?', [
      req.params.id,
    ]);
    if (!existing.length) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    await pool.query('UPDATE orders SET status = ? WHERE id = ?', [
      status,
      req.params.id,
    ]);
    res.json({ success: true, id: Number(req.params.id), status });
  } catch (err) {
    next(err);
  }
}
