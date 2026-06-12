import { useState } from 'react';
import ProductCard from './ProductCard.jsx';
import ProductModal from './ProductModal.jsx';

// Reusable grid + detail-modal used by every category page and the home page.
// `emptyMessage` lets each page customise its empty state.
export default function ProductGrid({ products, emptyMessage = 'No products yet.' }) {
  const [selected, setSelected] = useState(null);

  if (!products.length) {
    return (
      <div className="card flex flex-col items-center gap-2 px-6 py-16 text-center">
        <span className="text-4xl">📦</span>
        <p className="text-lg font-semibold text-content">{emptyMessage}</p>
        <p className="text-sm text-content-muted">
          Check back soon — new gear lands often.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} onSelect={setSelected} />
        ))}
      </div>
      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </>
  );
}
