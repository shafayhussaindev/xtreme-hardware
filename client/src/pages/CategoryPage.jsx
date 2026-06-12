import { useProducts } from '../hooks/useProducts.js';
import ProductGrid from '../components/ProductGrid.jsx';
import Spinner from '../components/Spinner.jsx';

// Generic page used for every category. The parent route passes the
// matching category object from constants/categories.js.
export default function CategoryPage({ category }) {
  const { products, loading, error } = useProducts(category.slug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8 border-b border-line pb-6">
        <span className="badge">{products.length} item{products.length === 1 ? '' : 's'}</span>
        <h1 className="mt-3 text-3xl font-extrabold text-content sm:text-4xl">
          {category.label}
        </h1>
        <p className="mt-2 text-content-muted">{category.tagline}</p>
      </header>

      {loading ? (
        <Spinner label={`Loading ${category.label}…`} />
      ) : error ? (
        <div className="card border-brand/40 bg-brand/5 p-6 text-center text-brand">
          {error}
        </div>
      ) : (
        <ProductGrid
          products={products}
          emptyMessage={`No ${category.label} listed yet.`}
        />
      )}
    </div>
  );
}
