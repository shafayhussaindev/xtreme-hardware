import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts.js';
import ProductGrid from '../components/ProductGrid.jsx';
import Spinner from '../components/Spinner.jsx';

// Full-page results for a navbar search. Reads ?q= and filters the catalog by
// name or description.
export default function SearchResults() {
  const [params] = useSearchParams();
  const q = (params.get('q') || '').trim();

  const { products, loading, error } = useProducts();

  const results = useMemo(() => {
    const needle = q.toLowerCase();
    if (!needle) return [];
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        (p.description || '').toLowerCase().includes(needle)
    );
  }, [products, q]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8 border-b border-line pb-6">
        <span className="badge">
          {results.length} result{results.length === 1 ? '' : 's'}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-content sm:text-4xl">
          {q ? <>Search: “{q}”</> : 'Search'}
        </h1>
        {!q && (
          <p className="mt-2 text-content-muted">
            Type a product name in the search bar above.
          </p>
        )}
      </header>

      {loading ? (
        <Spinner label="Searching…" />
      ) : error ? (
        <div className="card border-brand/40 bg-brand/5 p-6 text-center text-brand">
          {error}
        </div>
      ) : (
        <ProductGrid
          products={results}
          emptyMessage={q ? `No products match “${q}”.` : 'Start typing to search.'}
        />
      )}
    </div>
  );
}
