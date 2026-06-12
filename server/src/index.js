import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { assertDbConnection } from './db.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import buildRoutes from './routes/build.js';
import orderRoutes from './routes/orders.js';

const app = express();

// ─── Global middleware ──────────────────────────────────
app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images statically at /uploads/<filename>.
app.use('/uploads', express.static(UPLOAD_DIR));

// ─── Routes ─────────────────────────────────────────────
// Friendly landing page for the API root, so opening localhost:5000 in a
// browser explains what this is instead of looking like an error.
app.get('/', (_req, res) => {
  res.json({
    service: 'Xtreme Hardware API',
    status: 'running',
    note: 'This is the backend API. The website runs at http://localhost:5173',
    endpoints: {
      health: '/api/health',
      products: '/api/products',
      productById: '/api/products/:id',
      login: 'POST /api/auth/login',
      register: 'POST /api/auth/register',
      build: '/api/build',
      orders: '/api/orders',
    },
  });
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/build', buildRoutes);
app.use('/api/orders', orderRoutes);

// ─── Error handling ─────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Startup ────────────────────────────────────────────
async function start() {
  try {
    await assertDbConnection();
    app.listen(config.port, () => {
      console.log(`✓ Xtreme Hardware API running on http://localhost:${config.port}`);
      console.log(`  CORS origin(s): ${config.clientOrigin.join(', ')}`);
    });
  } catch (err) {
    console.error('✗ Failed to start server:', err.message);
    console.error('  Is MySQL running and are your DB_* env vars correct?');
    process.exit(1);
  }
}

start();
