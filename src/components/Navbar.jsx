import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sprout,
  ShoppingBasket,
  Menu,
  X,
  User,
  LogOut,
  ShieldCheck,
  LayoutDashboard,
  Bell,
  MessageSquareWarning,
} from 'lucide-react';
import { getDashboardPath } from '../context/AuthContext';

const NAV_LINKS = [
  { label: 'Home', type: 'section', target: '#home' },
  { label: 'Products', type: 'route', target: '/marketplace' },
  { label: 'Track Order', type: 'route', target: '/track-order' },
  { label: 'About Us', type: 'section', target: '#about-us' },
  { label: 'Farmers', type: 'section', target: '#farmers' },
  { label: 'Contact', type: 'section', target: '#contact' },
];

export default function Navbar({
  cartCount,
  onOpenCart,
  user,
  onLogout,
  activeSection,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (item) => {
    setMobileOpen(false);
    if (item.type === 'route') {
      navigate(item.target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.querySelector(item.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return;
    }

    const el = document.querySelector(item.target);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Top value proposition bar */}
      <div className="bg-[#0B2218] text-[#D8F3DC] text-xs py-2 px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#74C69D] shrink-0" />
            <span>
              Direct Farmer-to-Customer Marketplace • <strong>Verified direct farmer ledger</strong> on every basket
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-[#B7E4C7]">
            <span>Morning Harvested &lt; 18h Delivery</span>
            <span aria-hidden="true">•</span>
            <a
              href="#food-rescue"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick({ type: 'section', target: '#food-rescue' });
              }}
              className="underline decoration-[#74C69D]/60 underline-offset-2 hover:text-white transition-colors"
            >
              Smart Food Rescue Deals Live
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav
        className={`transition-all duration-300 border-b ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md shadow-sm border-[#DCE8E0]'
            : 'bg-white border-[#E8F0EB]'
        }`}
        aria-label="Main navigation"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 group shrink-0"
          >
            <span className="w-10 h-10 rounded-xl bg-[#1B4332] text-white flex items-center justify-center shadow-sm group-hover:bg-[#143627] transition-colors">
              <Sprout className="w-5 h-5 text-[#95D5B2]" />
            </span>
            <div className="leading-tight">
              <span className="block font-display font-bold text-lg tracking-tight text-[#143627]">
                Farm Fresh
              </span>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2D6A4F]">
                Fair Price
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.type === 'route'
                  ? location.pathname === item.target
                  : location.pathname === '/' && activeSection === item.target.slice(1);
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EDF5F0] text-[#1B4332] font-semibold'
                      : 'text-[#2D4237] hover:text-[#1B4332] hover:bg-[#F6FAF7]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Open shopping basket"
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D4E4DA] bg-[#F6FAF7] hover:bg-[#E7F2EC] text-[#1B4332] text-sm font-semibold transition-colors cursor-pointer"
            >
              <ShoppingBasket className="w-4 h-4" />
              <span className="hidden sm:inline">Basket</span>
              {cartCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#1B4332] text-white text-[11px] font-bold">
                  {cartCount}
                </span>
              )}
            </button>

            {user ? (
              <div className="hidden md:flex items-center gap-2 pl-1">
                <Link
                  to="/notifications"
                  title="Notification Center"
                  aria-label="Notification Center"
                  className="p-2 rounded-xl border border-[#DCE8E0] text-[#1B4332] hover:bg-[#EDF5F0] transition-colors"
                >
                  <Bell className="w-4 h-4" />
                </Link>
                <Link
                  to="/complaints"
                  title="Complaints & Support"
                  aria-label="Complaints and Support"
                  className="p-2 rounded-xl border border-[#DCE8E0] text-[#1B4332] hover:bg-[#EDF5F0] transition-colors"
                >
                  <MessageSquareWarning className="w-4 h-4" />
                </Link>
                <Link
                  to={getDashboardPath(user.role)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EDF5F0] hover:bg-[#DCE8E0] text-[#143627] text-sm font-semibold transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#2D6A4F]" />
                  <span className="max-w-[130px] truncate">{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Log out"
                  className="p-2 rounded-xl border border-[#DCE8E0] text-[#4A6356] hover:text-[#143627] hover:bg-[#F6FAF7] transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-[#1B4332] hover:bg-[#EDF5F0] transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#1B4332] text-white hover:bg-[#143627] shadow-sm transition-colors"
                >
                  Register
                </Link>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden p-2 rounded-xl border border-[#DCE8E0] text-[#1B4332] hover:bg-[#F6FAF7] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-[#E6EFE9] px-4 py-4 space-y-2 shadow-lg">
            {NAV_LINKS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className="w-full text-left block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#1F352A] hover:bg-[#EDF5F0] hover:text-[#1B4332] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            {user && (
              <div className="pt-2 border-t border-[#E6EFE9] grid grid-cols-2 gap-2">
                <Link
                  to="/notifications"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] text-xs font-semibold text-[#1B4332]"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Notifications</span>
                </Link>
                <Link
                  to="/complaints"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0] text-xs font-semibold text-[#1B4332]"
                >
                  <MessageSquareWarning className="w-3.5 h-3.5" />
                  <span>Complaints</span>
                </Link>
              </div>
            )}
            <div className="pt-3 border-t border-[#E6EFE9] flex items-center gap-2.5">
              {user ? (
                <>
                  <Link
                    to={getDashboardPath(user.role)}
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-[#EDF5F0] text-sm font-semibold text-[#143627]"
                  >
                    <User className="w-4 h-4 text-[#2D6A4F]" />
                    <span>{user.name} Dashboard</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      setMobileOpen(false);
                    }}
                    className="px-4 py-2 rounded-xl border border-[#DCE8E0] text-sm font-semibold text-[#1B4332]"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-xl border border-[#1B4332] text-sm font-semibold text-[#1B4332]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-xl bg-[#1B4332] text-sm font-semibold text-white"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
