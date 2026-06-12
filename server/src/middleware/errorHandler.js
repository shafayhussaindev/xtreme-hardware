import multer from 'multer';

// 404 handler for unknown routes.
export function notFound(_req, res) {
  res.status(404).json({ error: 'Route not found.' });
}

// Central error handler — converts thrown errors into clean JSON responses.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  // Multer-specific errors (file too large, etc.)
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }

  // Errors raised by our own upload fileFilter or validation.
  if (err.message && err.statusCode === undefined) {
    console.error('Error:', err.message);
  }

  const status = err.statusCode || 500;
  const message =
    status === 500 ? 'Internal server error.' : err.message || 'Request failed.';

  if (status === 500) console.error(err);
  res.status(status).json({ error: message });
}
