import { createContext, useContext, useCallback, useEffect, useState } from 'react';
import api from '../api/client.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const BuildContext = createContext(null);

// Manages the logged-in shopper's "build" (cart). All state is backed by the
// server (the build_items table), so it persists across sessions/devices.
export function BuildProvider({ children }) {
  const { isUser } = useAuth();
  const { toast } = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false); // build drawer visibility

  // Load the build whenever a shopper signs in; clear it on sign-out.
  const refresh = useCallback(async () => {
    if (!isUser) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/build');
      setItems(data);
    } catch {
      /* keep whatever we had; surfaced elsewhere if needed */
    } finally {
      setLoading(false);
    }
  }, [isUser]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addItem = async (product) => {
    if (!isUser) {
      toast.error('Please sign in as a customer to add to your build.');
      return false;
    }
    try {
      await api.post('/build', { productId: product.id });
      await refresh();
      toast.success(`Added “${product.name}” to your build.`);
      return true;
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not add to build.');
      return false;
    }
  };

  const removeItem = async (productId) => {
    try {
      await api.delete(`/build/${productId}`);
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not remove item.');
    }
  };

  const clear = async () => {
    try {
      await api.delete('/build');
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not clear build.');
    }
  };

  // Derived totals.
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const total = items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);

  return (
    <BuildContext.Provider
      value={{
        items,
        count,
        total,
        loading,
        open,
        setOpen,
        addItem,
        removeItem,
        clear,
        refresh,
      }}
    >
      {children}
    </BuildContext.Provider>
  );
}

export function useBuild() {
  const ctx = useContext(BuildContext);
  if (!ctx) throw new Error('useBuild must be used within a BuildProvider');
  return ctx;
}
