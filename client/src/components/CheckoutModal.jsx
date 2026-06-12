import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import api from '../api/client.js';
import { useBuild } from '../context/BuildContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatPrice } from './ProductCard.jsx';

// Checkout form. Collects shipping details, shows an order summary, and places
// the order from the user's build. On success the build is cleared and the
// shopper is taken to their orders page.
export default function CheckoutModal({ open, onClose }) {
  const { items, total, refresh, setOpen: setBuildOpen } = useBuild();
  const { account } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    address: '',
    city: '',
    postal_code: '',
    country: '',
    phone: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Prefill the name with the account username when opening.
  useEffect(() => {
    if (open) {
      setForm((f) => ({ ...f, full_name: f.full_name || account?.username || '' }));
      const onKey = (e) => e.key === 'Escape' && onClose();
      window.addEventListener('keydown', onKey);
      document.body.style.overflow = 'hidden';
      return () => {
        window.removeEventListener('keydown', onKey);
        document.body.style.overflow = '';
      };
    }
  }, [open, account, onClose]);

  if (!open) return null;

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', form);
      toast.success(`Order #${data.id} placed — thank you!`);
      await refresh(); // build is now empty
      setBuildOpen(false);
      onClose();
      navigate('/orders');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[98] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="card max-h-[92vh] w-full max-w-2xl overflow-y-auto p-6 sm:p-8"
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-content">Checkout</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-line p-2 text-content-muted transition hover:text-brand"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Order summary */}
        <div className="mb-6 rounded-lg border border-line bg-surface-alt p-4">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-content-muted">
            Order summary
          </h3>
          <ul className="space-y-1.5 text-sm">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span className="text-content">
                  {i.name}
                  {i.quantity > 1 && (
                    <span className="text-content-muted"> × {i.quantity}</span>
                  )}
                </span>
                <span className="font-medium text-content">
                  {formatPrice(Number(i.price) * i.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-line pt-3">
            <span className="font-semibold text-content">Total</span>
            <span className="text-lg font-extrabold text-brand">
              {formatPrice(total)}
            </span>
          </div>
        </div>

        {/* Shipping details */}
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-content-muted">
          Shipping details
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-content">Full name *</label>
            <input className="input" value={form.full_name} onChange={update('full_name')} required />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-content">Email *</label>
            <input type="email" className="input" value={form.email} onChange={update('email')} required />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-content">Address *</label>
            <input className="input" value={form.address} onChange={update('address')} required />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-content">City *</label>
            <input className="input" value={form.city} onChange={update('city')} required />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-content">Postal code</label>
            <input className="input" value={form.postal_code} onChange={update('postal_code')} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-content">Country *</label>
            <input className="input" value={form.country} onChange={update('country')} required />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-content">Phone</label>
            <input className="input" value={form.phone} onChange={update('phone')} />
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={submitting || items.length === 0}>
            {submitting ? 'Placing order…' : `Place order · ${formatPrice(total)}`}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
