import { Link } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts.js';
import ProductGrid from '../components/ProductGrid.jsx';
import Spinner from '../components/Spinner.jsx';
import { CATEGORIES } from '../constants/categories.js';

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line">
      {/* Decorative red glow */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-brand/10 blur-3xl" />

      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="max-w-2xl">
          <span className="badge">Built for performance</span>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-content sm:text-5xl lg:text-6xl">
            Power your next{' '}
            <span className="text-brand">extreme</span> build.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-content-muted">
            Hand-picked GPUs, CPUs, cases, memory and more — plus ready-to-go
            custom PCs. Everything you need to build a rig that performs.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/gpus" className="btn-primary">Shop GPUs</Link>
            <Link to="/prebuilt" className="btn-ghost">Browse Pre-Built PCs</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function CategoryStrip() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h2 className="mb-6 text-2xl font-bold text-content">Shop by category</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
        {CATEGORIES.map((c) => (
          <Link
            key={c.slug}
            to={`/${c.path}`}
            className="card flex items-center justify-center px-3 py-5 text-center text-sm font-semibold text-content transition hover:border-brand hover:text-brand"
          >
            {c.label}
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  // Show the most recent products as "featured".
  const { products, loading, error } = useProducts();
  const featured = products.slice(0, 8);

  return (
    <div>
      <Hero />
      <CategoryStrip />

      <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-content">Featured products</h2>
            <p className="text-sm text-content-muted">Fresh additions to the store.</p>
          </div>
        </div>

        {loading ? (
          <Spinner label="Loading featured products…" />
        ) : error ? (
          <div className="card border-brand/40 bg-brand/5 p-6 text-center text-brand">
            {error}
          </div>
        ) : (
          <ProductGrid
            products={featured}
            emptyMessage="No products yet — the admin hasn't added any."
          />
        )}
      </section>
    </div>
  );
}
