import { resolveImage } from '../api/client.js';
import { categoryBySlug } from '../constants/categories.js';

function formatPrice(price) {
  const n = Number(price);
  return Number.isFinite(n)
    ? n.toLocaleString(undefined, { style: 'currency', currency: 'USD' })
    : '—';
}

function truncate(text, max = 110) {
  if (!text) return '';
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

// A single product tile. Clicking it opens the detail modal (via onSelect).
export default function ProductCard({ product, onSelect }) {
  const img = resolveImage(product.image_url);
  const category = categoryBySlug[product.category];

  return (
    <button
      onClick={() => onSelect(product)}
      className="card group flex flex-col overflow-hidden text-left transition hover:-translate-y-1 hover:border-brand/60 hover:shadow-lg hover:shadow-brand/5 focus:outline-none focus:ring-2 focus:ring-brand-400"
    >
      <div className="skeuo-well relative aspect-[4/3] w-full overflow-hidden">
        {img ? (
          <img
            src={img}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-content-muted">
            <span className="text-sm">No image</span>
          </div>
        )}
        {category && (
          <span className="absolute left-3 top-3 badge backdrop-blur">
            {category.label}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-semibold leading-snug text-content line-clamp-1">
          {product.name}
        </h3>
        <p className="flex-1 text-sm text-content-muted">
          {truncate(product.description)}
        </p>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-lg font-bold text-brand">
            {formatPrice(product.price)}
          </span>
          <span className="text-sm font-medium text-content-muted transition group-hover:text-brand">
            View →
          </span>
        </div>
      </div>
    </button>
  );
}

export { formatPrice };
