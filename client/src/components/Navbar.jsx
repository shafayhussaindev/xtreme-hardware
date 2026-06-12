import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import LoginModal from './LoginModal.jsx';
import SearchBar from './SearchBar.jsx';
import { CATEGORIES } from '../constants/categories.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useBuild } from '../context/BuildContext.jsx';

// Sun / moon icons for the theme toggle.
function ThemeIcon({ theme }) {
  return theme === 'dark' ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" strokeLinejoin="round" />
    </svg>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      onClick={toggleTheme}
      className="rounded-lg border border-line p-2 text-content transition hover:border-brand hover:text-brand"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
    >
      <ThemeIcon theme={theme} />
    </button>
  );
}

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition hover:text-brand ${
    isActive ? 'text-brand' : 'text-content-muted'
  }`;

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const { isLoggedIn, isAdmin, isUser, account, logout } = useAuth();
  const { count, setOpen: setBuildOpen } = useBuild();
  const navigate = useNavigate();

  // Label for whoever is currently signed in.
  const currentName = account?.username;

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  return (
    <header className="skeuo-bar sticky top-0 z-50">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        {/* Search (desktop) — takes the central space */}
        <div className="mx-4 hidden max-w-md flex-1 lg:block">
          <SearchBar />
        </div>

        <div className="flex items-center gap-2">
          {/* Build (cart) button — shoppers only */}
          {isUser && (
            <button
              onClick={() => setBuildOpen(true)}
              className="relative rounded-lg border border-line p-2 text-content transition hover:border-brand hover:text-brand"
              aria-label="Open your build"
              title="Your build"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3h2l2.4 12.3a1 1 0 0 0 1 .7h9.7a1 1 0 0 0 1-.8L21 7H6" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="9" cy="20" r="1" />
                <circle cx="18" cy="20" r="1" />
              </svg>
              {count > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold text-white">
                  {count}
                </span>
              )}
            </button>
          )}

          <ThemeToggle />

          {/* Account controls (desktop) */}
          {currentName ? (
            <div className="hidden items-center gap-2 sm:flex">
              {isUser && (
                <Link to="/orders" className="btn-ghost px-4 py-2 text-sm">
                  Orders
                </Link>
              )}
              {isAdmin && (
                <Link to="/admin" className="btn-ghost px-4 py-2 text-sm">
                  Admin panel
                </Link>
              )}
              <span className="text-sm text-content-muted">Hi, {currentName}</span>
              <button
                onClick={handleLogout}
                className="btn-ghost px-4 py-2 text-sm"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              onClick={() => setLoginOpen(true)}
              className="hidden btn-primary px-4 py-2 text-sm sm:inline-flex"
            >
              Login
            </button>
          )}

          {/* Mobile menu button */}
          <button
            className="rounded-lg border border-line p-2 text-content lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-line bg-surface lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col px-4 py-3 sm:px-6">
            {/* Search (mobile) */}
            <div className="mb-2">
              <SearchBar onNavigate={() => setOpen(false)} />
            </div>

            {/* Category links remain available in the mobile menu */}
            {CATEGORIES.map((c) => (
              <NavLink
                key={c.slug}
                to={`/${c.path}`}
                className={linkClass}
                onClick={() => setOpen(false)}
              >
                {c.label}
              </NavLink>
            ))}
            {/* Account controls (mobile) */}
            <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
              {currentName ? (
                <>
                  {isUser && (
                    <button
                      onClick={() => {
                        setOpen(false);
                        setBuildOpen(true);
                      }}
                      className="btn-ghost"
                    >
                      Your Build{count > 0 ? ` (${count})` : ''}
                    </button>
                  )}
                  {isUser && (
                    <NavLink
                      to="/orders"
                      className={linkClass}
                      onClick={() => setOpen(false)}
                    >
                      My Orders
                    </NavLink>
                  )}
                  {isAdmin && (
                    <NavLink
                      to="/admin"
                      className={linkClass}
                      onClick={() => setOpen(false)}
                    >
                      Admin panel
                    </NavLink>
                  )}
                  <span className="px-3 text-sm text-content-muted">
                    Signed in as {currentName}
                  </span>
                  <button onClick={handleLogout} className="btn-ghost">
                    Logout
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    setOpen(false);
                    setLoginOpen(true);
                  }}
                  className="btn-primary"
                >
                  Login
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </header>
  );
}
