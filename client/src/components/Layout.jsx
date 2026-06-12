import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import BuildDrawer from './BuildDrawer.jsx';

// Shared chrome (navbar + footer) wrapping every public page.
export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <BuildDrawer />
    </div>
  );
}
