import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPrice } from '../../components/ProductCard.jsx';
import { ORDER_STATUSES, StatusBadge } from '../../constants/orders.jsx';
import Logo from '../../components/Logo.jsx';
import Spinner from '../../components/Spinner.jsx';

function formatDate(value) {
  const d = new Date(String(value).replace(' ', 'T') + 'Z');
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function AdminOrders() {
  const { account, logout } = useAuth();
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    api
      .get('/orders/all')
      .then(({ data }) => setOrders(data))
      .catch((err) => setError(err.response?.data?.error || 'Could not load orders.'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const changeStatus = async (orderId, status) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status });
      setOrders((list) =>
        list.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      toast.success(`Order #${orderId} marked “${status}”.`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not update status.');
    }
  };

  const revenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total), 0);

  return (
    <div className="min-h-screen bg-surface">
      <header className="skeuo-bar sticky top-0 z-40">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/"><Logo /></Link>
            <span className="badge hidden sm:inline-block">Admin</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/admin" className="btn-ghost px-4 py-2 text-sm">Products</Link>
            <span className="hidden text-sm text-content-muted sm:inline">
              {account?.username}
            </span>
            <button className="btn-ghost px-4 py-2 text-sm" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-content">Orders</h1>
            <p className="text-sm text-content-muted">
              {orders.length} order{orders.length === 1 ? '' : 's'} ·{' '}
              <span className="font-semibold text-brand">{formatPrice(revenue)}</span> revenue
            </p>
          </div>
          <button className="btn-ghost px-4 py-2 text-sm" onClick={load}>
            Refresh
          </button>
        </div>

        {loading ? (
          <Spinner label="Loading orders…" />
        ) : error ? (
          <div className="card border-brand/40 bg-brand/5 p-6 text-center text-brand">
            {error}
          </div>
        ) : orders.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-lg font-semibold text-content">No orders yet.</p>
            <p className="mt-1 text-sm text-content-muted">
              Orders placed by customers will appear here.
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {orders.map((o) => (
              <li key={o.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                  <div>
                    <p className="font-bold text-content">
                      Order #{o.id}{' '}
                      <span className="font-normal text-content-muted">
                        · {o.username || 'user'}
                      </span>
                    </p>
                    <p className="text-xs text-content-muted">{formatDate(o.created_at)}</p>
                    <p className="mt-1 text-xs text-content-muted">
                      {o.full_name} · {o.email}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="text-lg font-extrabold text-brand">
                      {formatPrice(o.total)}
                    </span>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={o.status} />
                      <select
                        value={o.status}
                        onChange={(e) => changeStatus(o.id, e.target.value)}
                        className="input w-auto py-1.5 text-xs"
                        aria-label={`Update status for order ${o.id}`}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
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

                <p className="mt-4 text-xs text-content-muted">
                  Ship to: {o.address}, {o.city}
                  {o.postal_code ? ` ${o.postal_code}` : ''}, {o.country}
                  {o.phone ? ` · ${o.phone}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
