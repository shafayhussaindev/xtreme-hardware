import { useState } from 'react';
import { createPortal } from 'react-dom';
import { resolveImage } from '../api/client.js';
import { useBuild } from '../context/BuildContext.jsx';
import { formatPrice } from './ProductCard.jsx';
import CheckoutModal from './CheckoutModal.jsx';

// Slide-out panel listing the items in the current user's build (cart).
export default function BuildDrawer() {
  const { items, total, count, open, setOpen, removeItem, clear } = useBuild();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  return (
    <>
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[97] flex justify-end bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
          >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-content">Your Build</h2>
            <p className="text-xs text-content-muted">
              {count} item{count === 1 ? '' : 's'}
            </p>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="rounded-full border border-line p-2 text-content-muted transition hover:text-brand"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-content-muted">
              <span className="text-4xl">🛠️</span>
              <p className="font-semibold text-content">Your build is empty.</p>
              <p className="text-sm">
                Browse parts and hit “Add to Build” to start a rig.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const img = resolveImage(item.image_url);
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 rounded-lg border border-line bg-surface-alt p-3"
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-line bg-surface">
                      {img ? (
                        <img
                          src={img}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-content-muted">
                          —
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-content">
                        {item.name}
                      </p>
                      <p className="text-sm text-content-muted">
                        {formatPrice(item.price)}
                        {item.quantity > 1 && (
                          <span className="text-brand"> × {item.quantity}</span>
                        )}
                      </p>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-content-muted transition hover:border-brand hover:text-brand"
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="space-y-3 border-t border-line px-5 py-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-content-muted">Estimated total</span>
              <span className="text-xl font-extrabold text-brand">
                {formatPrice(total)}
              </span>
            </div>
            <button
              className="btn-primary w-full"
              onClick={() => {
                setOpen(false);
                setCheckoutOpen(true);
              }}
            >
              Checkout
            </button>
            <button
              className="w-full text-center text-sm text-content-muted transition hover:text-brand"
              onClick={clear}
            >
              Clear build
            </button>
          </div>
        )}
          </aside>
        </div>,
          document.body
        )}

      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </>
  );
}
