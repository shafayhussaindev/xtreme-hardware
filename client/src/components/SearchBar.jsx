import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { resolveImage } from '../api/client.js';
import { categoryBySlug } from '../constants/categories.js';
import { formatPrice } from './ProductCard.jsx';
import ProductModal from './ProductModal.jsx';

// Live product search for the navbar. Fetches the catalog once, filters as you
// type, shows a suggestions dropdown, and opens a product on click. Enter (or
// "See all results") navigates to the full /search results page.
export default function SearchBar({ onNavigate }) {
  const [query, setQuery] = useState('');
  const [all, setAll] = useState([]);
  const [focused, setFocused] = useState(false);
  const [selected, setSelected] = useState(null); // product for the modal
  const containerRef = useRef(null);
  const navigate = useNavigate();

  // Load the catalog once (used for client-side filtering).
  useEffect(() => {
    let active = true;
    api
      .get('/products')
      .then(({ data }) => active && setAll(data))
      .catch(() => {/* search just stays empty if this fails */});
    return () => {
      active = false;
    };
  }, []);

  // Close the dropdown when clicking outside.
  useEffect(() => {
    const onClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return all
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [query, all]);

  const goToResults = () => {
    const q = query.trim();
    if (!q) return;
    setFocused(false);
    onNavigate?.();
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      goToResults();
    } else if (e.key === 'Escape') {
      setQuery('');
      setFocused(false);
    }
  };

  const openProduct = (product) => {
    setSelected(product);
    setFocused(false);
    setQuery('');
  };

  const showDropdown = focused && query.trim().length > 0;

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-content-muted">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" strokeLinecap="round" />
          </svg>
        </span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search products…"
          className="input py-2 pl-9 pr-9"
          aria-label="Search products"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-content-muted transition hover:text-brand"
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-line bg-surface shadow-xl">
          {matches.length === 0 ? (
            <p className="px-4 py-5 text-center text-sm text-content-muted">
              No products match “{query.trim()}”.
            </p>
          ) : (
            <>
              <ul className="max-h-80 overflow-y-auto">
                {matches.map((p) => {
                  const img = resolveImage(p.image_url);
                  const cat = categoryBySlug[p.category];
                  return (
                    <li key={p.id}>
                      <button
                        onClick={() => openProduct(p)}
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-surface-alt"
                      >
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-line bg-surface-alt">
                          {img ? (
                            <img src={img} alt={p.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-content-muted">
                              —
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-content">{p.name}</p>
                          <p className="text-xs text-content-muted">{cat?.label || p.category}</p>
                        </div>
                        <span className="text-sm font-semibold text-brand">
                          {formatPrice(p.price)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <button
                onClick={goToResults}
                className="block w-full border-t border-line px-4 py-2.5 text-center text-sm font-semibold text-brand transition hover:bg-surface-alt"
              >
                See all results for “{query.trim()}”
              </button>
            </>
          )}
        </div>
      )}

      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
