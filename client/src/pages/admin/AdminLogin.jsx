import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Logo from '../../components/Logo.jsx';

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/admin';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/login', { username, password });
      if (data.account.role !== 'admin') {
        toast.error('These credentials are not for an admin account.');
        return;
      }
      login(data.token, data.account);
      toast.success(`Welcome back, ${data.account.username}!`);
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex justify-center">
          <Logo />
        </Link>

        <form onSubmit={handleSubmit} className="card space-y-5 p-8">
          <div>
            <h1 className="text-2xl font-bold text-content">Admin sign in</h1>
            <p className="mt-1 text-sm text-content-muted">
              Manage the Xtreme Hardware catalog.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-content">
              Username
            </label>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-content">
              Password
            </label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>

          <Link
            to="/"
            className="block text-center text-sm text-content-muted transition hover:text-brand"
          >
            ← Back to store
          </Link>
        </form>
      </div>
    </div>
  );
}
