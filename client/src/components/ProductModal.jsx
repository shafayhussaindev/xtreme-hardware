import { useEffect } from 'react';
import { resolveImage } from '../api/client.js';
import { categoryBySlug } from '../constants/categories.js';
import { formatPrice } from './ProductCard.jsx';
import { useBuild } from '../context/BuildContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Full product detail shown in a modal overlay.
export default function ProductModal({ product, onClose }) {
  const { addItem, setOpen } = useBuild();
  const { isUser, isAdmin } = useAuth();
  // Close on Escape; lock background scroll while open.
  useEffect(() => {
    if (!product) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [product, onClose]);

  if (!product) return null;

  const img = resolveImage(product.image_url);
  const category = categoryBySlug[product.category];

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="card relative max-h-[90vh] w-full max-w-3xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 rounded-full border border-line bg-surface/80 p-2 text-content-muted transition hover:text-brand"
          aria-label="Close"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>

        <div className="grid gap-0 md:grid-cols-2">
          <div className="aspect-square w-full overflow-hidden bg-surface md:rounded-l-xl">
            {img ? (
              <img src={img} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-content-muted">
                No image
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 p-6">
            {category && <span className="badge w-fit">{category.label}</span>}
            <h2 className="text-2xl font-bold text-content">{product.name}</h2>
            <p className="text-3xl font-extrabold text-brand">
              {formatPrice(product.price)}
            </p>
            <p className="whitespace-pre-line leading-relaxed text-content-muted">
              {product.description || 'No description provided.'}
            </p>
            <button
              className="btn-primary mt-auto w-full"
              disabled={isAdmin}
              onClick={async () => {
                const ok = await addItem(product);
                if (ok) {
                  onClose();
                  setOpen(true); // reveal the build drawer
                }
              }}
            >
              {isAdmin
                ? 'Admins manage products'
                : isUser
                  ? 'Add to Build'
                  : 'Sign in to Add to Build'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
