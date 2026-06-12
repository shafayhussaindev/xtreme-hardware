import { useEffect, useState, useCallback } from 'react';
import api from '../api/client.js';

// Fetches products, optionally filtered by category slug.
// Returns { products, loading, error, refetch }.
export function useProducts(category) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = category ? { category } : {};
      const { data } = await api.get('/products', { params });
      setProducts(data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          'Could not load products. Is the server running?'
      );
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return { products, loading, error, refetch: fetchProducts };
}
