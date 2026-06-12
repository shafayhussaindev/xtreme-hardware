import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Where the SQLite database file and uploaded images live. In production
// (e.g. Render) point these at a mounted persistent disk via env vars so data
// survives restarts/redeploys. Defaults keep everything inside /server locally.
const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');

// Centralised configuration pulled from environment variables.
export const config = {
  port: process.env.PORT || 5000,
  clientOrigin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim()),

  dataDir,
  uploadDir,

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'xtreme_hardware',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'insecure_dev_secret_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  seed: {
    username: process.env.SEED_ADMIN_USERNAME || 'admin',
    password: process.env.SEED_ADMIN_PASSWORD || 'admin123',
  },
};

// The list of allowed product categories — kept in one place so the
// API and validation logic stay in sync with the database ENUM.
export const CATEGORIES = [
  'gpus',
  'cpus',
  'cases',
  'ram',
  'power supplies',
  'coolers',
  'storage',
  'prebuilt',
];
