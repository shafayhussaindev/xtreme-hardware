import fs from 'fs';
import path from 'path';
import { pool } from '../db.js';
import { CATEGORIES } from '../config.js';
import { UPLOAD_DIR } from '../middleware/upload.js';

// Build a public URL for an uploaded file from its stored filename.
function imageUrlFor(filename) {
  return filename ? `/uploads/${filename}` : null;
}

// True for images we host ourselves (uploaded files served from /uploads).
function isLocalUpload(imageUrl) {
  return typeof imageUrl === 'string' && imageUrl.startsWith('/uploads/');
}

// True for a syntactically valid http(s) URL — used for pasted image links.
function isValidHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

// Remove a *locally uploaded* file from disk (best-effort). External image
// URLs are never touched — we only manage files we created.
function deleteUploadedFile(imageUrl) {
  if (!isLocalUpload(imageUrl)) return;
  const filename = path.basename(imageUrl);
  fs.promises
    .unlink(path.join(UPLOAD_DIR, filename))
    .catch(() => {/* file already gone — nothing to do */});
}

// Validate the fields shared by create & update.
function validateProductFields({ name, price, category }, { partial = false } = {}) {
  const errors = [];

  if (!partial || name !== undefined) {
    if (!name || !String(name).trim()) errors.push('Name is required.');
  }
  if (!partial || price !== undefined) {
    if (price === undefined || price === '' || isNaN(Number(price)) || Number(price) < 0) {
      errors.push('Price must be a non-negative number.');
    }
  }
  if (!partial || category !== undefined) {
    if (!CATEGORIES.includes(category)) {
      errors.push(`Category must be one of: ${CATEGORIES.join(', ')}.`);
    }
  }
  return errors;
}

// GET /api/products  (optional ?category=)
export async function listProducts(req, res, next) {
  try {
    const { category } = req.query;
    let sql = 'SELECT * FROM products';
    const params = [];

    if (category) {
      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ error: 'Unknown category.' });
      }
      sql += ' WHERE category = ?';
      params.push(category);
    }
    sql += ' ORDER BY created_at DESC, id DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

// GET /api/products/:id
export async function getProduct(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [
      req.params.id,
    ]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

// POST /api/products  (protected, multipart/form-data)
export async function createProduct(req, res, next) {
  try {
    const { name, description = '', price, category } = req.body;
    const errors = validateProductFields({ name, price, category });

    // An image can come from either an uploaded file or a pasted URL.
    const pastedUrl = (req.body.image_url || '').trim();
    if (!req.file && pastedUrl && !isValidHttpUrl(pastedUrl)) {
      errors.push('Image URL must be a valid http(s) link.');
    }

    if (errors.length) {
      // Discard the just-uploaded file since we're rejecting the request.
      if (req.file) deleteUploadedFile(imageUrlFor(req.file.filename));
      return res.status(400).json({ error: errors.join(' ') });
    }

    // File upload wins; otherwise use the pasted URL; otherwise no image.
    const imageUrl = req.file
      ? imageUrlFor(req.file.filename)
      : pastedUrl || null;

    const [result] = await pool.query(
      `INSERT INTO products (name, description, price, category, image_url)
       VALUES (?, ?, ?, ?, ?)`,
      [name.trim(), description, Number(price), category, imageUrl]
    );

    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [
      result.insertId,
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (req.file) deleteUploadedFile(imageUrlFor(req.file.filename));
    next(err);
  }
}

// PUT /api/products/:id  (protected, optional new image)
export async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.query(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );
    if (!existingRows.length) {
      if (req.file) deleteUploadedFile(imageUrlFor(req.file.filename));
      return res.status(404).json({ error: 'Product not found.' });
    }
    const existing = existingRows[0];

    const { name, description, price, category } = req.body;
    const errors = validateProductFields(
      { name, price, category },
      { partial: true }
    );

    // Resolve the new image. Priority:
    //   1. an uploaded file
    //   2. a pasted image_url (validated)  — empty string keeps the current one
    //   3. otherwise keep the existing image
    let newImageUrl = existing.image_url;
    if (req.file) {
      newImageUrl = imageUrlFor(req.file.filename);
    } else if (req.body.image_url !== undefined) {
      const pastedUrl = String(req.body.image_url).trim();
      if (pastedUrl === '') {
        newImageUrl = existing.image_url; // left blank → no change
      } else if (isValidHttpUrl(pastedUrl)) {
        newImageUrl = pastedUrl;
      } else {
        errors.push('Image URL must be a valid http(s) link.');
      }
    }

    if (errors.length) {
      if (req.file) deleteUploadedFile(imageUrlFor(req.file.filename));
      return res.status(400).json({ error: errors.join(' ') });
    }

    // Merge incoming fields with the existing record.
    const updated = {
      name: name !== undefined ? name.trim() : existing.name,
      description: description !== undefined ? description : existing.description,
      price: price !== undefined ? Number(price) : existing.price,
      category: category !== undefined ? category : existing.category,
      image_url: newImageUrl,
    };

    await pool.query(
      `UPDATE products
         SET name = ?, description = ?, price = ?, category = ?, image_url = ?
       WHERE id = ?`,
      [updated.name, updated.description, updated.price, updated.category, updated.image_url, id]
    );

    // If the image changed, clean up the old uploaded file (no-op for
    // external URLs, which deleteUploadedFile ignores).
    if (existing.image_url && existing.image_url !== newImageUrl) {
      deleteUploadedFile(existing.image_url);
    }

    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    if (req.file) deleteUploadedFile(imageUrlFor(req.file.filename));
    next(err);
  }
}

// DELETE /api/products/:id  (protected)
export async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    await pool.query('DELETE FROM products WHERE id = ?', [id]);
    deleteUploadedFile(rows[0].image_url);

    res.json({ success: true, id: Number(id) });
  } catch (err) {
    next(err);
  }
}
