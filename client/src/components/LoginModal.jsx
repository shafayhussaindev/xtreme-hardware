import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

// A login / sign-up popup used from the navbar.
//   • Admin credentials      → logs in and opens the admin panel.
//   • Existing user creds     → logs in as that shopper (build persists).
//   • "Create account" mode   → registers a new shopper in the database.
export default function LoginModal({ open, onClose }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Reset on open; close on Escape; lock scroll.
  useEffect(() => {
    if (!open) return;
    setUsername('');
    setPassword('');
    setMode('login');
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error('Please enter a username and password.');
      return;
    }
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const { data } = await api.post('/auth/register', {
          username: username.trim(),
          password,
        });
        login(data.token, data.account);
        toast.success(`Welcome, ${data.account.username}! Your account is ready.`);
        onClose();
        return;
      }

      // Login mode — backend tells us whether this is an admin or a user.
      const { data } = await api.post('/auth/login', {
        username: username.trim(),
        password,
      });
      login(data.token, data.account);

      if (data.account.role === 'admin') {
        toast.success(`Welcome back, ${data.account.username}!`);
        onClose();
        navigate('/admin');
      } else {
        toast.success(`Signed in as ${data.account.username}.`);
        onClose();
      }
    } catch (err) {
      toast.error(
        err.response?.data?.error ||
          'Something went wrong. Is the server running?'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isRegister = mode === 'register';

  return createPortal(
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="card w-full max-w-md space-y-5 p-7 sm:p-8"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-content">
              {isRegister ? 'Create account' : 'Sign in'}
            </h2>
            <p className="mt-1 text-sm text-content-muted">
              {isRegister
                ? 'Register as a shopper to save your build.'
                : 'Log in to Xtreme Hardware.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-line p-2 text-content-muted transition hover:text-brand"
            aria-label="Close"
          >
            ✕
          </button>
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
            autoFocus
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
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            required
          />
          {isRegister && (
            <p className="mt-1.5 text-xs text-content-muted">
              At least 4 characters.
            </p>
          )}
        </div>

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting
            ? isRegister
              ? 'Creating…'
              : 'Signing in…'
            : isRegister
              ? 'Create account'
              : 'Sign in'}
        </button>

        <p className="text-center text-sm text-content-muted">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => setMode(isRegister ? 'login' : 'register')}
            className="font-semibold text-brand hover:underline"
          >
            {isRegister ? 'Sign in' : 'Create one'}
          </button>
        </p>
      </form>
    </div>,
    document.body
  );
}
