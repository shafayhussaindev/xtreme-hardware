import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatPrice } from '../components/ProductCard.jsx';
import { StatusBadge } from '../constants/orders.jsx';
import Spinner from '../components/Spinner.jsx';
import ConfirmDialog from './admin/ConfirmDialog.jsx';

// A shopper may cancel an order only while it's still pending or processing.
const CANCELLABLE = ['pending', 'processing'];

function formatDate(value) {
  // SQLite stores 'YYYY-MM-DD HH:MM:SS' (UTC). Render it readably.
  const d = new Date(String(value).replace(' ', 'T') + 'Z');
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
}

export default function MyOrders() {
  const { isUser } = useAuth();
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toCancel, setToCancel] = useState(null); // order pending cancellation
  const [cancelling, setCancelling] = useState(false);

  const handleCancel = async () => {
    if (!toCancel) return;
    setCancelling(true);
    try {
      await api.put(`/orders/${toCancel.id}/cancel`);
      setOrders((list) =>
        list.map((o) => (o.id === toCancel.id ? { ...o, status: 'cancelled' } : o))
      );
      toast.success(`Order #${toCancel.id} cancelled.`);
      setToCancel(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not cancel order.');
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    if (!isUser) {
      setLoading(false);
      return;
    }
    let active = true;
    api
      .get('/orders')
      .then(({ data }) => active && setOrders(data))
      .catch(
        (err) =>
          active &&
          setError(err.response?.data?.error || 'Could not load your orders.')
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [isUser]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <header className="mb-8 border-b border-line pb-6">
        <h1 className="text-3xl font-extrabold text-content sm:text-4xl">My Orders</h1>
        <p className="mt-2 text-content-muted">Track the builds you've ordered.</p>
      </header>

      {!isUser ? (
        <div className="card p-10 text-center">
          <p className="text-lg font-semibold text-content">
            Sign in to view your orders.
          </p>
          <p className="mt-1 text-sm text-content-muted">
            Use the Login button in the navbar (or create an account).
          </p>
          <Link to="/" className="btn-primary mt-6">Back to store</Link>
        </div>
      ) : loading ? (
        <Spinner label="Loading your orders…" />
      ) : error ? (
        <div className="card border-brand/40 bg-brand/5 p-6 text-center text-brand">
          {error}
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-10 text-center">
          <span className="text-4xl">📦</span>
          <p className="mt-2 text-lg font-semibold text-content">No orders yet.</p>
          <p className="mt-1 text-sm text-content-muted">
            Add parts to your build and check out to place your first order.
          </p>
          <Link to="/" className="btn-primary mt-6">Shop now</Link>
        </div>
      ) : (
        <ul className="space-y-5">
          {orders.map((o) => (
            <li key={o.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <div>
                  <p className="font-bold text-content">Order #{o.id}</p>
                  <p className="text-xs text-content-muted">{formatDate(o.created_at)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={o.status} />
                  <span className="text-lg font-extrabold text-brand">
                    {formatPrice(o.total)}
                  </span>
                </div>
              </div>

              <ul className="mt-4 space-y-1.5 text-sm">
                {o.items.map((it) => (
                  <li key={it.product_id ?? it.product_name} className="flex justify-between gap-3">
                    <span className="text-content">
                      {it.product_name}
                      {it.quantity > 1 && (
                        <span className="text-content-muted"> × {it.quantity}</span>
                      )}
                    </span>
                    <span className="text-content-muted">
                      {formatPrice(Number(it.price) * it.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-content-muted">
                  Shipping to {o.full_name}, {o.address}, {o.city}
                  {o.postal_code ? ` ${o.postal_code}` : ''}, {o.country}
                </p>
                {CANCELLABLE.includes(o.status) ? (
                  <button
                    onClick={() => setToCancel(o)}
                    className="shrink-0 rounded-md border border-brand/50 px-3 py-1.5 text-xs font-medium text-brand transition hover:bg-brand hover:text-white"
                  >
                    Cancel order
                  </button>
                ) : o.status === 'cancelled' ? (
                  <span className="shrink-0 text-xs font-medium text-content-muted">
                    Cancelled
                  </span>
                ) : (
                  <span className="shrink-0 text-xs text-content-muted">
                    Can no longer be cancelled
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toCancel)}
        title="Cancel this order?"
        message={`Order #${toCancel?.id} (${formatPrice(toCancel?.total || 0)}) will be cancelled. This can't be undone.`}
        confirmLabel="Cancel order"
        busy={cancelling}
        onCancel={() => setToCancel(null)}
        onConfirm={handleCancel}
      />
    </div>
  );
}
