import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/hooks/useCart';
import { useLanguage } from '@/context/LanguageContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useWishlistContext } from '@/context/WishlistContext';
import SearchAutocomplete from '@/components/SearchAutocomplete';
import CurrencySelector from '@/components/CurrencySelector';
import {
  ShoppingCart, Heart, Sun, Moon, Menu, X, ChevronDown,
  Trash2, ArrowRight, User, LogOut,
} from '@/components/icons';

const LANG_LABELS = { en: 'EN', fr: 'FR', ar: 'AR' };

function userInitials(name) {
  if (!name?.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

function toggleDarkMode() {
  document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
}

/* ─── Mini Cart Dropdown ─────────────────────────────────── */
function MiniCart({ onClose }) {
  const { items, updateQuantity, removeItem, total, itemCount } = useCart();
  const { format } = useCurrency();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
        <ShoppingCart className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" strokeWidth={1.25} />
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Your cart is empty</p>
        <p className="text-xs text-gray-500 mt-1 mb-4">Add products to start your reservation</p>
        <Link
          to="/products"
          onClick={onClose}
          className="text-xs font-semibold text-primary-800 dark:text-primary-300 hover:underline"
        >
          Browse Products →
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col" style={{ maxHeight: '80vh' }}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-primary-800 dark:text-primary-300" />
          <span className="font-semibold text-sm text-gray-900 dark:text-white">Cart</span>
          <span className="text-xs text-gray-500">{itemCount} item{itemCount !== 1 ? 's' : ''}</span>
        </div>
        <Link
          to="/cart"
          onClick={onClose}
          className="text-xs text-primary-800 dark:text-primary-300 hover:underline font-medium"
        >
          View all
        </Link>
      </div>

      <div className="overflow-y-auto flex-1 px-3 py-2 space-y-1">
        {items.map((item) => {
          const productId = item.productId || item.product_id;
          const price = parseFloat(item.price || 0);
          return (
            <div key={productId} className="flex gap-3 items-center py-2 border-b border-gray-50 dark:border-gray-800 last:border-0">
              <div className="w-12 h-12 rounded-md bg-gray-100 dark:bg-gray-800 overflow-hidden shrink-0">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                ) : null}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-900 dark:text-white truncate">{item.name}</p>
                <p className="text-xs text-gray-500">{format(price)} · qty {item.quantity}</p>
                <div className="flex items-center gap-1 mt-1">
                  <button
                    type="button"
                    onClick={() => updateQuantity(productId, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                    className="w-5 h-5 rounded border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 hover:border-primary-800 hover:text-primary-800 disabled:opacity-30 transition-colors text-xs"
                  >−</button>
                  <span className="text-xs font-semibold text-gray-900 dark:text-white w-5 text-center tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(productId, item.quantity + 1)}
                    disabled={item.quantity >= (item.stock || 99)}
                    className="w-5 h-5 rounded border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 hover:border-primary-800 hover:text-primary-800 disabled:opacity-30 transition-colors text-xs"
                  >+</button>
                </div>
              </div>
              <div className="shrink-0 flex flex-col items-end gap-1.5">
                <span className="text-xs font-semibold text-gray-900 dark:text-white tabular-nums">{format(price * item.quantity)}</span>
                <button
                  type="button"
                  onClick={() => removeItem(productId)}
                  className="text-gray-300 hover:text-red-500 transition-colors"
                  aria-label="Remove"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-gray-100 dark:border-gray-800 px-4 py-3 space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-500">Subtotal</span>
          <span className="text-base font-semibold text-gray-900 dark:text-white tabular-nums">{format(total)}</span>
        </div>
        <button
          type="button"
          onClick={() => { onClose(); navigate('/checkout'); }}
          className="w-full bg-primary-800 hover:bg-primary-900 text-white text-sm font-medium py-2 rounded-md transition-colors flex items-center justify-center gap-1.5"
        >
          Checkout
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ─── Navbar ─────────────────────────────────────────────── */
export default function Navbar() {
  const { user, logout, isAdmin, isStaff } = useAuth();
  const { itemCount } = useCart();
  const { lang, setLanguage, t } = useLanguage();
  const wishlist = useWishlistContext();
  const wishlistCount = wishlist?.wishlist?.length ?? 0;
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  const userMenuRef = useRef(null);
  const cartRef = useRef(null);

  useEffect(() => {
    const stored = localStorage.getItem('theme');
    if (stored === 'dark') { document.documentElement.classList.add('dark'); setIsDark(true); }
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
      if (cartRef.current && !cartRef.current.contains(e.target)) setCartOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const close = () => { setMobileOpen(false); setUserMenuOpen(false); setCartOpen(false); };

  const handleLogout = async () => {
    close();
    await logout();
    navigate('/login');
  };

  const handleDark = () => { toggleDarkMode(); setIsDark((d) => !d); };

  const navLinkClass = ({ isActive }) =>
    isActive
      ? 'text-primary-800 dark:text-primary-300 font-semibold text-sm'
      : 'text-gray-600 dark:text-gray-400 hover:text-primary-800 dark:hover:text-primary-300 text-sm font-medium transition-colors';

  const iconBtn = 'p-2 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-700 dark:hover:text-gray-200 transition-colors';

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-gray-950/95 backdrop-blur border-b border-gray-200 dark:border-gray-800">
      <div className="page-container">
        <div className="flex items-center justify-between h-20 gap-6">

          {/* Logo — boxed, sized to match the new asset */}
          <Link to="/" onClick={close} className="flex items-center gap-3 shrink-0">
            <div className="bg-white rounded-md p-1.5 border border-gray-200 dark:border-gray-700 shadow-sm">
              <img src="/logo.png" alt="" className="h-16 w-auto block" />
            </div>
            <span className="hidden sm:flex flex-col text-base font-semibold tracking-tight text-gray-900 dark:text-white leading-none">
              <span>Tunis-Carthage</span>
              <span className="text-gray-500 dark:text-gray-400 text-[11px] font-medium uppercase tracking-widest mt-0.5">Duty Free</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            <NavLink to="/" end className={navLinkClass}>{t('nav_home')}</NavLink>
            <NavLink to="/products" className={navLinkClass}>{t('nav_products')}</NavLink>
            {user && !isAdmin && !isStaff && <NavLink to="/reservations" className={navLinkClass}>{t('nav_reservations')}</NavLink>}
            {(isAdmin || isStaff) && (
              <NavLink to={isAdmin ? '/admin/dashboard' : '/staff'} className={navLinkClass}>
                {isAdmin ? t('nav_admin') : t('nav_staff')}
              </NavLink>
            )}
          </nav>

          {/* Search */}
          <SearchAutocomplete className="hidden lg:block flex-1 max-w-sm" />

          {/* Right side */}
          <div className="flex items-center gap-1">

            <button onClick={handleDark} className={iconBtn} aria-label="Toggle theme">
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="hidden sm:block">
              <CurrencySelector />
            </div>

            {/* Language selector — compact pill group */}
            <div className="hidden sm:flex items-center rounded-md border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
              {['fr', 'en', 'ar'].map((l) => (
                <button
                  key={l}
                  onClick={() => setLanguage(l)}
                  className={`px-2 py-1.5 font-medium transition-colors ${
                    lang === l
                      ? 'bg-primary-800 text-white'
                      : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {LANG_LABELS[l]}
                </button>
              ))}
            </div>

            {/* Cart */}
            {user && (
              <div className="relative" ref={cartRef}>
                <button
                  type="button"
                  onClick={() => { setCartOpen((o) => !o); setUserMenuOpen(false); }}
                  className={`relative ${iconBtn}`}
                  aria-label="Cart"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {itemCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary-800 text-white text-[10px] rounded-full flex items-center justify-center font-semibold">
                      {itemCount > 9 ? '9+' : itemCount}
                    </span>
                  )}
                </button>
                {cartOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 shadow-md animate-slide-down overflow-hidden">
                    <MiniCart onClose={() => setCartOpen(false)} />
                  </div>
                )}
              </div>
            )}

            {/* Wishlist */}
            {user && (
              <Link to="/wishlist" onClick={close} className={`relative ${iconBtn}`} aria-label="Wishlist">
                <Heart className="w-4 h-4" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-accent text-white text-[10px] rounded-full flex items-center justify-center font-semibold">
                    {wishlistCount > 9 ? '9+' : wishlistCount}
                  </span>
                )}
              </Link>
            )}

            {/* User menu */}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => { setUserMenuOpen((o) => !o); setCartOpen(false); }}
                  className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus:outline-none"
                  aria-expanded={userMenuOpen}
                >
                  <div className="w-7 h-7 rounded-full overflow-hidden bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 flex items-center justify-center text-xs font-semibold shrink-0">
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      userInitials(user.name)
                    )}
                  </div>
                  <span className="hidden sm:block text-sm font-medium text-gray-700 dark:text-gray-200 max-w-[100px] truncate">{user.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-64 origin-top-right bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-md animate-menu overflow-hidden">
                    {/* Identity header */}
                    <div className="flex items-center gap-3 px-3 py-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30">
                      <div className="w-9 h-9 rounded-full overflow-hidden bg-primary-100 dark:bg-primary-900/40 text-primary-800 dark:text-primary-200 flex items-center justify-center text-xs font-semibold shrink-0">
                        {user.avatar_url ? (
                          <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
                        ) : (
                          userInitials(user.name)
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-accent/10 text-accent-dark dark:text-accent-light shrink-0">
                        {isAdmin ? 'Admin' : isStaff ? 'Staff' : 'Traveler'}
                      </span>
                    </div>

                    {/* Menu items */}
                    <div className="py-1.5">
                      <NavLink
                        to="/profile"
                        onClick={close}
                        className={({ isActive }) => `menu-item ${isActive ? 'menu-item-active' : ''}`}
                      >
                        <User className="w-3.5 h-3.5 opacity-70" />
                        {t('nav_profile')}
                      </NavLink>
                      {!isAdmin && !isStaff && (
                        <NavLink
                          to="/reservations"
                          onClick={close}
                          className={({ isActive }) => `menu-item ${isActive ? 'menu-item-active' : ''}`}
                        >
                          <ShoppingCart className="w-3.5 h-3.5 opacity-70" />
                          {t('nav_reservations')}
                        </NavLink>
                      )}
                      {isAdmin && (
                        <Link to="/admin/dashboard" onClick={close} className="menu-item text-primary-800 dark:text-primary-200 font-medium">
                          {t('nav_admin')} ↗
                        </Link>
                      )}
                      {isStaff && (
                        <Link to="/staff" onClick={close} className="menu-item text-primary-800 dark:text-primary-200 font-medium">
                          {t('nav_staff')} ↗
                        </Link>
                      )}
                    </div>

                    <div className="border-t border-gray-100 dark:border-gray-800 py-1.5">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="menu-item menu-item-danger w-full text-left"
                      >
                        <LogOut className="w-3.5 h-3.5 opacity-70" />
                        {t('nav_logout')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-1">
                <Link to="/login" className="text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-primary-800 px-3 py-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  {t('nav_login')}
                </Link>
                <Link to="/register" className="text-sm font-medium bg-primary-800 hover:bg-primary-900 text-white px-3 py-1.5 rounded-md transition-colors">
                  {t('nav_register')}
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileOpen((o) => !o)}
              className={`md:hidden ${iconBtn}`}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <nav className="md:hidden border-t border-gray-200 dark:border-gray-800 py-3 flex flex-col gap-0.5 animate-slide-down">
            <NavLink to="/" end onClick={close} className={({ isActive }) => `px-3 py-2 rounded-md text-sm ${isActive ? 'bg-gray-100 dark:bg-gray-800 text-primary-800 dark:text-primary-300 font-semibold' : 'text-gray-700 dark:text-gray-300'}`}>{t('nav_home')}</NavLink>
            <NavLink to="/products" onClick={close} className={({ isActive }) => `px-3 py-2 rounded-md text-sm ${isActive ? 'bg-gray-100 dark:bg-gray-800 text-primary-800 dark:text-primary-300 font-semibold' : 'text-gray-700 dark:text-gray-300'}`}>{t('nav_products')}</NavLink>
            {user && !isAdmin && !isStaff && <NavLink to="/reservations" onClick={close} className={({ isActive }) => `px-3 py-2 rounded-md text-sm ${isActive ? 'bg-gray-100 dark:bg-gray-800 text-primary-800 dark:text-primary-300 font-semibold' : 'text-gray-700 dark:text-gray-300'}`}>{t('nav_reservations')}</NavLink>}
            {user && <NavLink to="/cart" onClick={close} className={({ isActive }) => `px-3 py-2 rounded-md text-sm ${isActive ? 'bg-gray-100 dark:bg-gray-800 text-primary-800 dark:text-primary-300 font-semibold' : 'text-gray-700 dark:text-gray-300'}`}>{t('nav_cart')} {itemCount > 0 && `(${itemCount})`}</NavLink>}
            {user && <NavLink to="/profile" onClick={close} className={({ isActive }) => `px-3 py-2 rounded-md text-sm ${isActive ? 'bg-gray-100 dark:bg-gray-800 text-primary-800 dark:text-primary-300 font-semibold' : 'text-gray-700 dark:text-gray-300'}`}>{t('nav_profile')}</NavLink>}
            {isAdmin && <Link to="/admin/dashboard" onClick={close} className="px-3 py-2 rounded-md text-sm text-primary-800 dark:text-primary-300 font-medium">{t('nav_admin')}</Link>}
            {isStaff && <Link to="/staff" onClick={close} className="px-3 py-2 rounded-md text-sm text-primary-800 dark:text-primary-300 font-medium">{t('nav_staff')}</Link>}
            {!user && (
              <>
                <Link to="/login" onClick={close} className="px-3 py-2 rounded-md text-sm text-gray-700 dark:text-gray-300">{t('nav_login')}</Link>
                <Link to="/register" onClick={close} className="px-3 py-2 rounded-md text-sm bg-primary-800 text-white font-medium">{t('nav_register')}</Link>
              </>
            )}
            {user && (
              <button onClick={handleLogout} className="px-3 py-2 rounded-md text-sm text-red-600 text-left">{t('nav_logout')}</button>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
