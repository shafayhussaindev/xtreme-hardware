import { pool } from '../db.js';

// All endpoints here operate on the authenticated user's build (req.auth.id),
// enforced by the requireUser middleware on the routes.

// GET /api/build — the current user's build items, joined with product data.
export async function getBuild(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT bi.product_id           AS id,
              bi.quantity             AS quantity,
              p.name                  AS name,
              p.price                 AS price,
              p.category              AS category,
              p.image_url             AS image_url
         FROM build_items bi
         JOIN products p ON p.id = bi.product_id
        WHERE bi.user_id = ?
        ORDER BY bi.created_at ASC, bi.id ASC`,
      [req.auth.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

// POST /api/build  { productId }  — add a product (or bump its quantity).
export async function addToBuild(req, res, next) {
  try {
    const productId = Number(req.body?.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'A valid productId is required.' });
    }

    // Make sure the product actually exists.
    const [products] = await pool.query('SELECT id FROM products WHERE id = ?', [
      productId,
    ]);
    if (!products.length) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    // Insert, or increment the quantity if it's already in the build.
    await pool.query(
      `INSERT INTO build_items (user_id, product_id, quantity)
       VALUES (?, ?, 1)
       ON CONFLICT(user_id, product_id)
       DO UPDATE SET quantity = quantity + 1`,
      [req.auth.id, productId]
    );

    res.status(201).json({ success: true });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/build/:productId — remove a product from the build entirely.
export async function removeFromBuild(req, res, next) {
  try {
    await pool.query(
      'DELETE FROM build_items WHERE user_id = ? AND product_id = ?',
      [req.auth.id, Number(req.params.productId)]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/build — empty the whole build.
export async function clearBuild(req, res, next) {
  try {
    await pool.query('DELETE FROM build_items WHERE user_id = ?', [req.auth.id]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
