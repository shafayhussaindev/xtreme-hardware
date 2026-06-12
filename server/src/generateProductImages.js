import fs from 'fs';
import path from 'path';
import { pool } from './db.js';
import { config } from './config.js';

// ============================================================
//  Generates a clean, category-specific SVG image for every
//  product that doesn't already have one, saves it under
//  /uploads, and points the product's image_url at it.
//
//  Run with:  npm run images
//
//  These are designed line-art illustrations (not stock photos)
//  so they always load, need no external services, and clearly
//  match each product's category. Replace any of them anytime
//  via the admin panel (upload a real photo or paste a link).
// ============================================================

const UPLOAD_DIR = config.uploadDir;
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Escape text for safe inclusion in SVG/XML.
function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Per-category line-art icon (drawn on a 600×450 canvas, centred ~300,190).
const ICONS = {
  gpus: `
    <g stroke="#e11d2a" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <rect x="170" y="150" width="270" height="120" rx="10" fill="#e11d2a11"/>
      <circle cx="240" cy="210" r="34"/>
      <circle cx="355" cy="210" r="34"/>
      <path d="M240 188v44M218 210h44M355 188v44M333 210h44" stroke-width="4"/>
      <path d="M180 270v34M210 270v34M420 270v20"/>
    </g>`,
  cpus: `
    <g stroke="#e11d2a" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <rect x="230" y="120" width="150" height="150" rx="10" fill="#e11d2a11"/>
      <rect x="262" y="152" width="86" height="86" rx="6"/>
      <path d="M260 120v-22M305 120v-22M350 120v-22M260 270v22M305 270v22M350 270v22
               M230 152h-22M230 195h-22M230 238h-22M380 152h22M380 195h22M380 238h22"/>
    </g>`,
  cases: `
    <g stroke="#e11d2a" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <rect x="235" y="110" width="130" height="200" rx="10" fill="#e11d2a11"/>
      <circle cx="268" cy="140" r="6" fill="#e11d2a"/>
      <path d="M295 134h45M295 150h45"/>
      <rect x="262" y="186" width="76" height="76" rx="6"/>
      <path d="M300 200v48M276 224h48" stroke-width="4"/>
    </g>`,
  ram: `
    <g stroke="#e11d2a" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path d="M160 160h280v90a18 18 0 0 1-18 18H178a18 18 0 0 1-18-18z" fill="#e11d2a11"/>
      <path d="M190 185h40v34h-40zM250 185h40v34h-40zM310 185h40v34h-40zM370 185h36v34h-36" stroke-width="4"/>
      <path d="M210 268v26M260 268v26M310 268v26M360 268v26"/>
    </g>`,
  'power supplies': `
    <g stroke="#e11d2a" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <rect x="175" y="140" width="250" height="150" rx="10" fill="#e11d2a11"/>
      <circle cx="250" cy="215" r="48"/>
      <path d="M250 215l30-20M250 215l-22 28M250 215l-8-34" stroke-width="4"/>
      <rect x="350" y="180" width="46" height="30" rx="4"/>
      <path d="M362 210v18M384 210v18" stroke-width="4"/>
    </g>`,
  coolers: `
    <g stroke="#e11d2a" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <circle cx="300" cy="195" r="92" fill="#e11d2a11"/>
      <circle cx="300" cy="195" r="20"/>
      <path d="M300 175c40-30 64-6 0 20M300 215c-40 30-64 6 0-20M320 195c30 40 6 64-20 0M280 195c-30-40-6-64 20 0"/>
    </g>`,
  storage: `
    <g stroke="#e11d2a" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <rect x="185" y="150" width="230" height="120" rx="12" fill="#e11d2a11"/>
      <circle cx="300" cy="210" r="34"/>
      <circle cx="300" cy="210" r="6" fill="#e11d2a"/>
      <path d="M300 210l24-18" stroke-width="4"/>
      <circle cx="382" cy="248" r="6" fill="#e11d2a"/>
    </g>`,
  prebuilt: `
    <g stroke="#e11d2a" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <rect x="160" y="120" width="190" height="130" rx="8" fill="#e11d2a11"/>
      <path d="M235 250h40M225 280h60"/>
      <rect x="372" y="135" width="72" height="145" rx="8" fill="#e11d2a11"/>
      <circle cx="408" cy="160" r="5" fill="#e11d2a"/>
      <rect x="388" y="200" width="40" height="40" rx="4"/>
    </g>`,
};

const LABELS = {
  gpus: 'Graphics Card',
  cpus: 'Processor',
  cases: 'PC Case',
  ram: 'Memory',
  'power supplies': 'Power Supply',
  coolers: 'Cooler',
  storage: 'Storage',
  prebuilt: 'Pre-Built PC',
};

function buildSvg({ name, category }) {
  const icon = ICONS[category] || ICONS.cpus;
  const label = (LABELS[category] || category).toUpperCase();
  // Wrap long names onto a second line.
  const maxLen = 26;
  let line1 = esc(name);
  let line2 = '';
  if (name.length > maxLen) {
    const cut = name.lastIndexOf(' ', maxLen);
    const at = cut > 12 ? cut : maxLen;
    line1 = esc(name.slice(0, at).trim());
    line2 = esc(name.slice(at).trim());
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#15151a"/>
      <stop offset="1" stop-color="#0c0c10"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.42" r="0.5">
      <stop offset="0" stop-color="#e11d2a" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#e11d2a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="600" height="450" fill="url(#bg)"/>
  <rect width="600" height="450" fill="url(#glow)"/>
  <g opacity="0.06" stroke="#ffffff" stroke-width="1">
    ${Array.from({ length: 11 }, (_, i) => `<line x1="${i * 60}" y1="0" x2="${i * 60}" y2="450"/>`).join('')}
    ${Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="${i * 60}" x2="600" y2="${i * 60}"/>`).join('')}
  </g>
  ${icon}
  <text x="300" y="${line2 ? 350 : 360}" text-anchor="middle" fill="#f0f0f5"
        font-family="Inter, Segoe UI, sans-serif" font-size="30" font-weight="700">${line1}</text>
  ${line2 ? `<text x="300" y="386" text-anchor="middle" fill="#f0f0f5" font-family="Inter, Segoe UI, sans-serif" font-size="30" font-weight="700">${line2}</text>` : ''}
  <text x="300" y="${line2 ? 414 : 398}" text-anchor="middle" fill="#e11d2a"
        font-family="Inter, Segoe UI, sans-serif" font-size="15" font-weight="600"
        letter-spacing="3">${label}</text>
</svg>`;
}

async function run() {
  const [products] = await pool.query('SELECT id, name, category, image_url FROM products');

  let made = 0;
  let skipped = 0;
  for (const p of products) {
    // Don't clobber a real image the admin already uploaded/pasted.
    if (p.image_url && !p.image_url.includes('/uploads/gen-')) {
      skipped++;
      continue;
    }
    const svg = buildSvg(p);
    const filename = `gen-${p.id}.svg`;
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), svg, 'utf8');
    await pool.query('UPDATE products SET image_url = ? WHERE id = ?', [
      `/uploads/${filename}`,
      p.id,
    ]);
    made++;
  }

  console.log(`✓ Generated images for ${made} product(s).`);
  if (skipped) console.log(`  Skipped ${skipped} product(s) that already had a custom image.`);
  await pool.end();
}

run().catch((err) => {
  console.error('✗ Image generation failed:', err.message);
  process.exit(1);
});
