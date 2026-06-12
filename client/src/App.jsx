import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import CategoryPage from './pages/CategoryPage.jsx';
import SearchResults from './pages/SearchResults.jsx';
import MyOrders from './pages/MyOrders.jsx';
import NotFound from './pages/NotFound.jsx';
import AdminLogin from './pages/admin/AdminLogin.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminOrders from './pages/admin/AdminOrders.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { CATEGORIES } from './constants/categories.js';

export default function App() {
  return (
    <Routes>
      {/* Public site (wrapped in shared navbar/footer layout) */}
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="search" element={<SearchResults />} />
        <Route path="orders" element={<MyOrders />} />
        {CATEGORIES.map((c) => (
          <Route
            key={c.slug}
            path={c.path}
            element={<CategoryPage category={c} />}
          />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Admin (no public layout) */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/orders"
        element={
          <ProtectedRoute>
            <AdminOrders />
          </ProtectedRoute>
        }
      />
      <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
