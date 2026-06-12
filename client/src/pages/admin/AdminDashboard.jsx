import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { resolveImage } from '../../api/client.js';
import { useProducts } from '../../hooks/useProducts.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CATEGORIES, categoryBySlug } from '../../constants/categories.js';
import { formatPrice } from '../../components/ProductCard.jsx';
import Logo from '../../components/Logo.jsx';
import Spinner from '../../components/Spinner.jsx';
import ProductFormModal from './ProductFormModal.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';

export default function AdminDashboard() {
  const { products, loading, error, refetch } = useProducts();
  const { account, logout } = useAuth();
  const { toast } = useToast();

  const [filter, setFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null); // product or null
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(
    () => (filter === 'all' ? products : products.filter((p) => p.category === filter)),
    [products, filter]
  );

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (product) => {
    setEditing(product);
    setFormOpen(true);
  };

  const handleSaved = () => {
    setFormOpen(false);
    setEditing(null);
    refetch();
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${toDelete.id}`);
      toast.success('Product deleted.');
      setToDelete(null);
      refetch();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface">
      {/* Admin top bar */}
      <header className="skeuo-bar sticky top-0 z-40">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/"><Logo /></Link>
            <span className="badge hidden sm:inline-block">Admin</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-content-muted sm:inline">
              {account?.username}
            </span>
            <Link to="/admin/orders" className="btn-ghost px-4 py-2 text-sm">
              Orders
            </Link>
            <Link to="/" className="btn-ghost px-4 py-2 text-sm">View store</Link>
            <button className="btn-ghost px-4 py-2 text-sm" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-content">Products</h1>
            <p className="text-sm text-content-muted">
              {products.length} total · showing {filtered.length}
            </p>
          </div>
          <button className="btn-primary" onClick={openCreate}>
            + Add product
          </button>
        </div>

        {/* Category filter */}
        <div className="mb-6 flex flex-wrap gap-2">
          <FilterChip active={filter === 'all'} onClick={() => setFilter('all')}>
            All
          </FilterChip>
          {CATEGORIES.map((c) => (
            <FilterChip
              key={c.slug}
              active={filter === c.slug}
              onClick={() => setFilter(c.slug)}
            >
              {c.label}
            </FilterChip>
          ))}
        </div>

        {loading ? (
          <Spinner label="Loading products…" />
        ) : error ? (
          <div className="card border-brand/40 bg-brand/5 p-6 text-center text-brand">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-lg font-semibold text-content">No products here yet.</p>
            <p className="mt-1 text-sm text-content-muted">
              Click “Add product” to create your first listing.
            </p>
          </div>
        ) : (
          <ProductTable
            products={filtered}
            onEdit={openEdit}
            onDelete={setToDelete}
          />
        )}
      </div>

      {formOpen && (
        <ProductFormModal
          product={editing}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete product?"
        message={`“${toDelete?.name}” will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete"
        busy={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function FilterChip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
        active
          ? 'border-brand bg-brand text-white'
          : 'border-line text-content-muted hover:border-brand hover:text-brand'
      }`}
    >
      {children}
    </button>
  );
}

function ProductTable({ products, onEdit, onDelete }) {
  return (
    <div className="card overflow-hidden">
      {/* Scroll horizontally on small screens */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-surface text-content-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Price</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const img = resolveImage(p.image_url);
              const cat = categoryBySlug[p.category];
              return (
                <tr key={p.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-line bg-surface">
                        {img ? (
                          <img src={img} alt={p.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-content-muted">
                            —
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-content">{p.name}</p>
                        <p className="max-w-xs truncate text-xs text-content-muted">
                          {p.description || 'No description'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="badge">{cat?.label || p.category}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-content">
                    {formatPrice(p.price)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-content transition hover:border-brand hover:text-brand"
                        onClick={() => onEdit(p)}
                      >
                        Edit
                      </button>
                      <button
                        className="rounded-md border border-brand/50 px-3 py-1.5 text-xs font-medium text-brand transition hover:bg-brand hover:text-white"
                        onClick={() => onDelete(p)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
