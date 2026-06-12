import { pool } from './db.js';

// Optional: inserts a handful of sample products so the store isn't empty
// during development. Run with:  node src/seedProducts.js
// (Images are left null — upload real images via the admin panel.)
const SAMPLES = [
  ['RTX 4080 Super 16GB', 'Ada Lovelace flagship for 4K gaming and creation. 16GB GDDR6X, DLSS 3.', 999.99, 'gpus'],
  ['Radeon RX 7900 XTX', '24GB GDDR6, RDNA 3. High-refresh 1440p and 4K performance.', 899.99, 'gpus'],
  ['Ryzen 7 7800X3D', '8-core 3D V-Cache CPU — the gaming sweet spot.', 349.99, 'cpus'],
  ['Core i7-14700K', '20-core hybrid processor for gaming and productivity.', 379.99, 'cpus'],
  ['Lian Li O11 Dynamic', 'Dual-chamber mid-tower with tempered glass. Builder favourite.', 149.99, 'cases'],
  ['Corsair Vengeance 32GB DDR5', '32GB (2x16) 6000MHz CL30 — fast, stable memory.', 109.99, 'ram'],
  ['Corsair RM850x', '850W 80+ Gold fully-modular power supply.', 139.99, 'power supplies'],
  ['Noctua NH-D15', 'Legendary dual-tower air cooler. Whisper-quiet.', 109.99, 'coolers'],
  ['Samsung 990 Pro 2TB NVMe SSD', 'Blazing-fast PCIe 4.0 NVMe SSD. Up to 7450 MB/s reads.', 169.99, 'storage'],
  ['WD Black SN850X 1TB NVMe SSD', 'High-performance Gen4 SSD for gaming and creation.', 99.99, 'storage'],
  ['Seagate BarraCuda 4TB HDD', '3.5" 5400RPM hard drive for mass storage and backups.', 84.99, 'storage'],
  ['Xtreme Starter Gaming PC', 'Ryzen 5 + RTX 4060 pre-built. Ready out of the box for 1080p/1440p.', 1199.0, 'prebuilt'],
];

async function run() {
  for (const [name, description, price, category] of SAMPLES) {
    await pool.query(
      `INSERT INTO products (name, description, price, category, image_url)
       VALUES (?, ?, ?, ?, NULL)`,
      [name, description, price, category]
    );
  }
  console.log(`✓ Inserted ${SAMPLES.length} sample products.`);
  await pool.end();
}

run().catch((err) => {
  console.error('✗ Sample seeding failed:', err.message);
  process.exit(1);
});
