// Single source of truth for categories on the client. The `slug` matches the
// backend ENUM value (and ?category= query); `path` is the route segment.
export const CATEGORIES = [
  { slug: 'gpus', label: 'GPUs', path: 'gpus', tagline: 'Graphics cards for every build' },
  { slug: 'cpus', label: 'CPUs', path: 'cpus', tagline: 'Processors that keep up' },
  { slug: 'cases', label: 'Cases', path: 'cases', tagline: 'Chassis with style and airflow' },
  { slug: 'ram', label: 'RAM', path: 'ram', tagline: 'Fast, reliable memory' },
  { slug: 'power supplies', label: 'Power Supplies', path: 'power-supplies', tagline: 'Clean, stable power' },
  { slug: 'coolers', label: 'Coolers', path: 'coolers', tagline: 'Keep your temps in check' },
  { slug: 'storage', label: 'Storage', path: 'storage', tagline: 'SSDs and HDDs for every need' },
  { slug: 'prebuilt', label: 'Pre-Built PCs', path: 'prebuilt', tagline: 'Ready-to-game machines' },
];

// Lookups by route path and by slug.
export const categoryByPath = Object.fromEntries(
  CATEGORIES.map((c) => [c.path, c])
);
export const categoryBySlug = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c])
);
