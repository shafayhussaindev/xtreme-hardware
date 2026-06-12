import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { CATEGORIES } from '../constants/categories.js';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-surface-alt">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-content-muted">
            Premium PC components and custom-built machines. Built by enthusiasts,
            for enthusiasts.
          </p>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-content">
            Shop
          </h3>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link
                  to={`/${c.path}`}
                  className="text-content-muted transition hover:text-brand"
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-content">
            Company
          </h3>
          <ul className="space-y-2 text-sm text-content-muted">
            <li>About Xtreme Hardware</li>
            <li>Custom PC Builds</li>
            <li>Warranty &amp; Support</li>
            <li>
              <Link to="/admin" className="transition hover:text-brand">
                Admin Portal
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-5 text-center text-xs text-content-muted sm:px-6">
          © {new Date().getFullYear()} Xtreme Hardware. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
