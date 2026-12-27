import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Grid3X3,
  Heart,
  Menu,
  Package,
  Search,
  ShoppingCart,
  User,
  X,
  LogOut,
  ShieldCheck,
  Home,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BrandLogo } from '../common/BrandLogo';
import { api } from '../../services/api';
import { formatINR, getPrimaryImage } from '../../utils/format';
import { dismissAnnouncement, setCartDrawerOpen, setMobileMenuOpen, setSearchOpen } from '../../store/uiSlice';
import { logoutUser } from '../../store/authSlice';
import { resetCartState, hydrateGuestCart } from '../../store/cartSlice';
import { clearWishlistLocal, fetchWishlist } from '../../store/wishlistSlice';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/#categories', label: 'Categories' },
  { to: '/offers', label: 'Offers' },
  { to: '/account/orders', label: 'My Orders' },
  { to: '/contact', label: 'Contact' },
];

export function Header() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector((s) => s.auth);
  const itemCount = useSelector((s) => s.cart.itemCount);
  const wishlistCount = useSelector((s) => s.wishlist.products.length);
  const { mobileMenuOpen, searchOpen, announcementDismissed, settings } = useSelector((s) => s.ui);

  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  // Debounced live search autocomplete
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const timer = setTimeout(() => {
      api
        .get('/products', { params: { search: q, limit: 5 } })
        .then((res) => setSuggestions(res.data.data.products || []))
        .catch(() => setSuggestions([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    dispatch(setSearchOpen(false));
    setSuggestOpen(false);
    if (q) {
      navigate(`/shop?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/shop');
    }
  };

  const handleLogout = async () => {
    setAccountOpen(false);
    await dispatch(logoutUser());
    dispatch(resetCartState());
    dispatch(hydrateGuestCart());
    dispatch(clearWishlistLocal());
    dispatch(fetchWishlist());
    toast.success('Signed out successfully');
    navigate('/');
  };

  const showAnnouncement = settings?.announcementBar?.enabled && !announcementDismissed;

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Announcement Bar */}
      <AnimatePresence initial={false}>
        {showAnnouncement && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-navy text-white"
          >
            <div className="container-app flex items-center justify-between gap-3 py-2 text-xs">
              <div className="flex flex-1 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
                <span className="text-slate-200">{settings.announcementBar.message}</span>
                {settings.announcementBar.ctaLink && (
                  <Link
                    to={settings.announcementBar.ctaLink}
                    className="font-semibold text-electric hover:underline"
                  >
                    {settings.announcementBar.ctaLabel || 'Explore'}
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={() => dispatch(dismissAnnouncement())}
                aria-label="Dismiss announcement"
                className="rounded p-0.5 text-slate-400 transition hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Nav */}
      <div
        className={`border-b transition-all duration-200 ${
          scrolled
            ? 'border-slate-200/90 bg-white/95 shadow-nav backdrop-blur-md'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="container-app flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => dispatch(setMobileMenuOpen(!mobileMenuOpen))}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="rounded-lg p-2 text-navy hover:bg-slate-100 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <BrandLogo size="sm" />
          </div>

          {/* Desktop Links */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/' || link.to === '/#categories'}
                className={({ isActive }) =>
                  `relative px-3 py-2 text-sm font-medium transition-colors ${
                    isActive && link.to !== '/#categories' ? 'text-primary' : 'text-slate-700 hover:text-navy'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {link.label}
                    {isActive && link.to !== '/#categories' && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-primary"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Always-visible Desktop Search with Live Autocomplete */}
          <div className="relative hidden max-w-xs flex-1 xl:block">
            <form onSubmit={handleSearch} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSuggestOpen(true)}
                onBlur={() => setTimeout(() => setSuggestOpen(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSuggestOpen(true);
                }}
                placeholder="Search paints, wires, drills..."
                aria-label="Quick product search"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-ink placeholder:text-slate-400 transition focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </form>
            <AnimatePresence>
              {suggestOpen && searchQuery.trim().length >= 2 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
                >
                  {suggestions.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-muted">No quick matches for &ldquo;{searchQuery}&rdquo;</p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {suggestions.map((p) => (
                        <li key={p._id}>
                          <Link
                            to={`/product/${p.slug}`}
                            onClick={() => {
                              setSuggestOpen(false);
                              setSearchQuery('');
                            }}
                            className="flex items-center gap-3 px-3 py-2.5 text-left transition hover:bg-slate-50"
                          >
                            <img src={getPrimaryImage(p)} alt="" className="h-10 w-10 shrink-0 rounded-md bg-slate-100 object-cover" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-navy">{p.name}</p>
                              <p className="truncate text-[11px] text-muted">{p.brandId?.name}</p>
                            </div>
                            <span className="shrink-0 text-xs font-bold text-navy">{formatINR(p.pricePaise)}</span>
                          </Link>
                        </li>
                      ))}
                      <li>
                        <button
                          type="button"
                          onMouseDown={handleSearch}
                          className="w-full bg-slate-50 px-3 py-2 text-center text-xs font-semibold text-primary hover:bg-primary-50"
                        >
                          View all results for &ldquo;{searchQuery}&rdquo;
                        </button>
                      </li>
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => dispatch(setSearchOpen(!searchOpen))}
              aria-label="Search products"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 hover:text-navy xl:hidden"
            >
              <Search className="h-5 w-5" />
            </button>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlistCount})`}
              className="relative hidden h-10 w-10 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 hover:text-navy sm:flex"
            >
              <Heart className="h-5 w-5" />
              {wishlistCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => dispatch(setCartDrawerOpen(true))}
              aria-label={`Shopping cart (${itemCount} items)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 hover:text-navy"
            >
              <ShoppingCart className="h-5 w-5" />
              <AnimatePresence mode="wait">
                {itemCount > 0 && (
                  <motion.span
                    key={itemCount}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    className="absolute right-1 top-1 flex h-4 min-w-[1.1rem] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white"
                  >
                    {itemCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {/* Account dropdown */}
            <div className="relative">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((o) => !o)}
                    className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-2.5 text-sm font-medium text-navy transition hover:bg-slate-50"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                      {user?.firstName?.[0]?.toUpperCase() || 'U'}
                    </span>
                    <span className="hidden max-w-[90px] truncate sm:inline">{user?.firstName}</span>
                  </button>
                  <AnimatePresence>
                    {accountOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setAccountOpen(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
                        >
                          <div className="border-b border-slate-100 px-4 py-3">
                            <p className="truncate text-sm font-semibold text-navy">
                              {user?.firstName} {user?.lastName}
                            </p>
                            <p className="truncate text-xs text-muted">{user?.email}</p>
                          </div>
                          <div className="py-1.5">
                            {user?.role === 'admin' && (
                              <Link
                                to="/admin"
                                onClick={() => setAccountOpen(false)}
                                className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-primary hover:bg-primary-50"
                              >
                                <ShieldCheck className="h-4 w-4" /> Admin Dashboard
                              </Link>
                            )}
                            <Link
                              to="/account"
                              onClick={() => setAccountOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                            >
                              <User className="h-4 w-4" /> My Account
                            </Link>
                            <Link
                              to="/account/orders"
                              onClick={() => setAccountOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                            >
                              <Package className="h-4 w-4" /> My Orders
                            </Link>
                            <Link
                              to="/wishlist"
                              onClick={() => setAccountOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                            >
                              <Heart className="h-4 w-4" /> Wishlist
                            </Link>
                            <button
                              type="button"
                              onClick={handleLogout}
                              className="flex w-full items-center gap-2.5 border-t border-slate-100 px-4 py-2 text-sm text-danger hover:bg-red-50"
                            >
                              <LogOut className="h-4 w-4" /> Sign Out
                            </button>
                          </div>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <Link
                  to="/login"
                  aria-label="Sign in"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-navy px-2.5 text-sm font-semibold text-white transition hover:bg-primary sm:px-3.5"
                >
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign In</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Expandable Search Panel */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-slate-200 bg-slate-50"
            >
              <form onSubmit={handleSearch} className="container-app flex gap-2 py-3">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search paints, copper wires, drills, LED bulbs, SKU..."
                    autoFocus
                    className="input-field pl-10"
                  />
                </div>
                <button type="submit" className="btn-primary shrink-0">
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => dispatch(setSearchOpen(false))}
                  aria-label="Close search"
                  className="btn-secondary px-3"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => dispatch(setMobileMenuOpen(false))}
              className="fixed inset-0 bg-navy/60"
            />
            <motion.nav
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col bg-white p-5 shadow-2xl"
              aria-label="Mobile menu"
            >
              <div className="mb-6 flex items-center justify-between">
                <BrandLogo size="sm" />
                <button
                  type="button"
                  onClick={() => dispatch(setMobileMenuOpen(false))}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    onClick={() => dispatch(setMobileMenuOpen(false))}
                    className={({ isActive }) =>
                      `rounded-lg px-3 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-primary-50 text-primary' : 'text-slate-700 hover:bg-slate-100'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
                <Link
                  to="/wishlist"
                  onClick={() => dispatch(setMobileMenuOpen(false))}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Wishlist ({wishlistCount})
                </Link>
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => dispatch(setMobileMenuOpen(false))}
                    className="mt-2 rounded-lg bg-primary-50 px-3 py-2.5 text-sm font-semibold text-primary"
                  >
                    Admin Dashboard
                  </Link>
                )}
              </div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}

export function MobileBottomNav() {
  const dispatch = useDispatch();
  const itemCount = useSelector((s) => s.cart.itemCount);
  const { isAuthenticated } = useSelector((s) => s.auth);

  const navClass = ({ isActive }) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition ${
      isActive ? 'text-primary' : 'text-slate-500'
    }`;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden"
      aria-label="Mobile bottom navigation"
    >
      <NavLink to="/" end className={navClass}>
        <Home className="h-5 w-5" />
        <span>Home</span>
      </NavLink>
      <NavLink to="/shop" className={navClass}>
        <Grid3X3 className="h-5 w-5" />
        <span>Categories</span>
      </NavLink>
      <button
        type="button"
        onClick={() => dispatch(setSearchOpen(true))}
        className="flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium text-slate-500"
      >
        <Search className="h-5 w-5" />
        <span>Search</span>
      </button>
      <button
        type="button"
        onClick={() => dispatch(setCartDrawerOpen(true))}
        className="relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium text-slate-500"
      >
        <span className="relative">
          <ShoppingCart className="h-5 w-5" />
          {itemCount > 0 && (
            <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">
              {itemCount}
            </span>
          )}
        </span>
        <span>Cart</span>
      </button>
      <NavLink to={isAuthenticated ? '/account' : '/login'} className={navClass}>
        <User className="h-5 w-5" />
        <span>Account</span>
      </NavLink>
    </nav>
  );
}
