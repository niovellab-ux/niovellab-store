// src/components/Navbar.jsx
import { useState, useEffect } from 'react';
import { ShoppingBag, Menu, X, Sparkles, User, LogOut, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleLogin, googleLogout } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';
import { productData } from '../data/product';

const navLinks = [
  { label: 'Benefits', href: '#benefits' },
  { label: 'Science', href: '#science' },
  { label: 'How to Use', href: '#how-to-use' },
  { label: 'Reviews', href: '#reviews' },
  { label: 'Contact', href: '#contact' },
];

const getSafeStoredUser = () => {
  try {
    const raw = localStorage.getItem('niovel_user');
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      localStorage.removeItem('niovel_user');
      return null;
    }

    const name = typeof parsed.name === 'string' ? parsed.name.trim() : '';
    const email = typeof parsed.email === 'string' ? parsed.email.trim() : '';

    if (!name || !email || !email.includes('@')) {
      localStorage.removeItem('niovel_user');
      return null;
    }

    if (parsed.exp && Number.isFinite(Number(parsed.exp))) {
      const expiryMs =
        Number(parsed.exp) < 1e12 ? Number(parsed.exp) * 1000 : Number(parsed.exp);
      if (Date.now() >= expiryMs) {
        localStorage.removeItem('niovel_user');
        return null;
      }
    }

    return {
      ...parsed,
      name,
      email,
    };
  } catch {
    try {
      localStorage.removeItem('niovel_user');
    } catch {
      // Ignore storage cleanup errors
    }
    return null;
  }
};

const getLastOrderId = () => {
  try {
    const id = localStorage.getItem('last_verified_order_id');
    return id && id.trim() ? id.trim() : '';
  } catch {
    return '';
  }
};

const Navbar = ({ cartCount = 0, onCartClick, showLoginModal, setShowLoginModal }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('#benefits');
  const [hoveredLink, setHoveredLink] = useState(null);

  const [user, setUser] = useState(() => getSafeStoredUser());
  const [showProfileDrawer, setShowProfileDrawer] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [lastOrderId, setLastOrderId] = useState(() => getLastOrderId());

  // Sync auth & recent order state across tabs
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === 'niovel_user') {
        const current = getSafeStoredUser();
        setUser(current);
        if (!current) setShowProfileDrawer(false);
      }
      if (e.key === 'last_verified_order_id') {
        setLastOrderId(getLastOrderId());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Refresh latest order ID whenever the profile drawer opens
  useEffect(() => {
    if (showProfileDrawer) {
      setLastOrderId(getLastOrderId());
    }
  }, [showProfileDrawer]);

  // Clear login error when modal opens/closes
  useEffect(() => {
    if (!showLoginModal) setLoginError('');
  }, [showLoginModal]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 20);
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable > 0 ? (scrollTop / scrollable) * 100 : 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const sections = navLinks
      .map((link) => document.getElementById(link.href.slice(1)))
      .filter(Boolean);
    if (sections.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(`#${entry.target.id}`);
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  // Lock background scroll & support Escape key while any overlay is open
  useEffect(() => {
    const overlayOpen = menuOpen || showProfileDrawer || showLoginModal;
    if (!overlayOpen) return undefined;

    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setShowProfileDrawer(false);
        setShowLoginModal(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen, showProfileDrawer, showLoginModal, setShowLoginModal]);

  const handleLoginSuccess = (credentialResponse) => {
    try {
      if (!credentialResponse?.credential) {
        throw new Error('Missing Google sign-in credential.');
      }
      const decoded = jwtDecode(credentialResponse.credential);
      if (!decoded?.email || !decoded?.name) {
        throw new Error('Incomplete account details returned by Google.');
      }

      const userData = {
        name: String(decoded.name).trim(),
        email: String(decoded.email).trim(),
        picture: decoded.picture || '',
        exp: decoded.exp || null,
      };

      try {
        localStorage.setItem('niovel_user', JSON.stringify(userData));
      } catch {
        // Continue in-memory if storage is blocked
      }

      setUser(userData);
      setLoginError('');
      setShowLoginModal(false);
    } catch {
      setLoginError('Could not complete Google Sign-In. Please try again.');
    }
  };

  const handleLogout = () => {
    try {
      googleLogout();
    } catch {
      // Ignore logout SDK errors
    }
    try {
      localStorage.removeItem('niovel_user');
    } catch {
      // Ignore storage cleanup errors
    }
    setUser(null);
    setShowProfileDrawer(false);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-50 w-full transition-all duration-300 ${
          isScrolled ? 'px-2 pt-1 pb-1 sm:px-6 lg:px-12' : 'px-3 pt-1.5 pb-1.5 sm:px-6 sm:pt-4 lg:px-12'
        }`}
      >
        <div
          className={`relative mx-auto max-w-7xl transition-all duration-500 rounded-t-[16px] rounded-b-[24px] sm:rounded-t-[24px] sm:rounded-b-[42px] border border-line ${
            isScrolled
              ? 'bg-white/85 py-1.5 px-3 sm:py-2.5 sm:px-8 shadow-[0_10px_30px_-15px_rgba(0,0,0,0.22)] backdrop-blur-xl'
              : 'bg-white/80 py-2 px-3.5 sm:py-4 sm:px-10 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.12)] backdrop-blur-md'
          }`}
        >
          <div className="pointer-events-none absolute top-0 left-6 right-6 sm:left-12 sm:right-12 h-px bg-gradient-to-r from-transparent via-edge to-transparent" />

          <div className="relative flex items-center justify-between gap-2 sm:gap-4 h-10 sm:h-12">
            {/* Mobile Menu Button — consistent icon button */}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="btn-icon btn-icon-plain rounded-xl border-ink bg-ink text-white hover:bg-graphite shadow-sm md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <a
              href="#top"
              className="group flex items-center gap-2 sm:gap-3.5 focus:outline-none"
            >
              <div className="hidden md:flex relative h-11 w-11 items-center justify-center rounded-tl-[20px] rounded-br-[20px] rounded-tr-[6px] rounded-bl-[6px] bg-[#000000] border border-graphite shadow-md transition-transform duration-300 group-hover:scale-105">
                <span className="font-serif text-lg font-bold text-white">N</span>
                <Sparkles className="absolute -top-1 -right-1 h-3.5 w-3.5 text-ink" />
              </div>

              <div className="flex flex-col">
                <span className="font-serif text-lg sm:text-2xl font-bold tracking-wide text-ink sm:text-[28px] leading-none">
                  NIOVEL LAB
                </span>
                <span className="mt-0.5 sm:mt-1 text-[7px] sm:text-[9px] font-bold uppercase tracking-[0.2em] sm:tracking-[0.3em] text-subtle">
                  Clinical Skincare
                </span>
              </div>
            </a>

            <nav
              onMouseLeave={() => setHoveredLink(null)}
              className="hidden items-center gap-1.5 rounded-t-[18px] rounded-b-[30px] bg-ink p-1.5 px-2.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.4),0_4px_15px_rgba(0,0,0,0.18)] border border-graphite md:flex"
            >
              {navLinks.map((link) => {
                const isActive = activeSection === link.href;
                const isHovered = hoveredLink === link.href;

                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setActiveSection(link.href)}
                    onMouseEnter={() => setHoveredLink(link.href)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`relative z-10 px-4 py-2 text-xs lg:text-[13px] tracking-wider uppercase transition-colors duration-300 ${
                      isActive
                        ? 'text-ink font-bold'
                        : 'text-white/85 font-medium hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="royalActivePill"
                        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                        className="absolute inset-0 -z-10 rounded-t-[12px] rounded-b-[22px] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.35)]"
                      />
                    )}

                    {!isActive && isHovered && (
                      <motion.span
                        layoutId="royalHoverPill"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        className="absolute inset-0 -z-10 rounded-t-[12px] rounded-b-[22px] bg-graphite border border-white/10"
                      />
                    )}
                    {link.label}
                  </a>
                );
              })}
            </nav>

            {/* Profile & Cart Icons — aligned on one baseline */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={() => (user ? setShowProfileDrawer(true) : setShowLoginModal(true))}
                className="group relative btn-icon rounded-tl-[10px] rounded-br-[10px] rounded-tr-[18px] rounded-bl-[18px] sm:rounded-tl-[14px] sm:rounded-br-[14px] sm:rounded-tr-[26px] sm:rounded-bl-[26px] bg-ink border-ink text-white shadow-sm transition-all duration-300 hover:shadow-md overflow-hidden"
                aria-label="User Profile"
              >
                {user?.picture ? (
                  <img
                    src={user.picture}
                    alt={`${user.name || 'Signed-in user'} profile photo`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white transition-transform duration-300 group-hover:scale-110" />
                )}
              </button>

              <button
                type="button"
                onClick={onCartClick}
                id="cart-button"
                className="btn-icon group relative flex h-10 w-10 sm:h-auto sm:w-auto items-center justify-center gap-2 sm:gap-3 rounded-tl-[10px] rounded-br-[10px] rounded-tr-[18px] rounded-bl-[18px] sm:rounded-tl-[14px] sm:rounded-br-[14px] sm:rounded-tr-[26px] sm:rounded-bl-[26px] bg-ink sm:pl-4 sm:pr-2.5 sm:py-2 text-white border border-graphite shadow-sm transition-all duration-300 hover:shadow-md hover:border-ink"
                aria-label="Cart"
              >
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-white transition-transform duration-300 group-hover:scale-110" />
                  <span className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-white sm:inline">
                    Bag
                  </span>
                </div>

                <motion.span
                  key={cartCount}
                  initial={{ scale: 1.5 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                  className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white px-1 text-[9px] font-extrabold text-ink shadow-inner sm:static sm:h-7 sm:min-w-[28px] sm:px-2 sm:text-xs"
                >
                  {cartCount}
                </motion.span>
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="absolute bottom-0 left-6 right-6 sm:left-10 sm:right-10 h-[2px] sm:h-[3px] overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-ink transition-[width] duration-150 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </header>

      {/* Google Login Modal */}
      <AnimatePresence>
        {showLoginModal && (
          <div
            className="modal-backdrop items-center justify-center p-4"
            onClick={() => setShowLoginModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="modal-panel relative w-full max-w-sm max-h-[90vh] overflow-y-auto p-5 sm:p-8 text-center rounded-[2rem] sm:rounded-tl-[24px] sm:rounded-br-[24px] sm:rounded-tr-[42px] sm:rounded-bl-[42px] shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
            >
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="absolute right-4 top-4 btn-icon btn-icon-plain h-8 w-8 sm:h-9 sm:w-9"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto mb-4 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-[14px] sm:rounded-tl-[12px] sm:rounded-br-[12px] sm:rounded-tr-[20px] sm:rounded-bl-[20px] bg-ink border border-graphite shadow-md">
                <User className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-ink mb-1 sm:mb-2">
                Sign In
              </h3>
              <p className="text-[11px] sm:text-xs text-muted mb-6 sm:mb-8 font-medium">
                Sign in to save your details, track your orders, and write a review.
              </p>

              <div className="flex justify-center">
                <GoogleLogin
                  onSuccess={handleLoginSuccess}
                  onError={() =>
                    setLoginError('Google Sign-In failed or was cancelled. Please try again.')
                  }
                  shape="pill"
                  theme="filled_black"
                  text="continue_with"
                />
              </div>

              {loginError && (
                <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-600">
                  {loginError}
                </p>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Profile Drawer */}
      <AnimatePresence>
        {showProfileDrawer && user && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowProfileDrawer(false)}
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed right-0 top-0 bottom-0 z-[70] flex w-[85%] max-w-md flex-col bg-ink text-white shadow-2xl rounded-l-[24px] sm:rounded-l-[36px] border-l border-graphite"
            >
              <div className="flex items-center justify-between p-5 sm:p-6 border-b border-white/10">
                <div>
                  <span className="font-serif text-xl sm:text-2xl font-bold text-white block leading-none">
                    My Account
                  </span>
                  <span className="mt-1 block text-[8px] sm:text-[9px] uppercase tracking-[0.28em] text-faint font-semibold">
                    Verified Member
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfileDrawer(false)}
                  aria-label="Close account drawer"
                  className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/15 text-white transition-colors hover:bg-white hover:text-ink"
                >
                  <X className="h-4 w-4 sm:h-5 sm:w-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 flex items-center gap-3 sm:gap-4 bg-charcoal mx-4 sm:mx-6 mt-4 sm:mt-6 rounded-[12px] sm:rounded-tl-[16px] sm:rounded-br-[16px] sm:rounded-tr-[4px] sm:rounded-bl-[4px] border border-graphite">
                {user.picture ? (
                  <img
                    src={user.picture}
                    alt={`${user.name || 'Signed-in user'} profile photo`}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 sm:h-16 sm:w-16 rounded-full border border-[#3F3F46] shadow-md p-0.5 object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="flex h-12 w-12 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full border border-[#3F3F46] bg-ink font-serif text-xl font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="overflow-hidden">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-white truncate">
                    {user.name}
                  </h3>
                  <p className="text-[10px] sm:text-[11px] font-medium tracking-wide text-faint truncate">
                    {user.email}
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
                <h4 className="mb-3 sm:mb-4 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] text-faint">
                  ✦ Recent Orders ✦
                </h4>

                {lastOrderId ? (
                  <div className="rounded-[10px] sm:rounded-tl-[12px] sm:rounded-br-[12px] sm:rounded-tr-[4px] sm:rounded-bl-[4px] border border-graphite bg-charcoal p-3 sm:p-4 shadow-sm mb-3 sm:mb-4 transition-colors hover:border-white/25">
                    <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3 border-b border-white/10 pb-2 sm:pb-3">
                      <span className="truncate text-[10px] sm:text-[11px] font-semibold text-white/75 tracking-wider">
                        {lastOrderId}
                      </span>
                      <span className="shrink-0 rounded-full bg-white px-2 py-0.5 sm:px-2.5 sm:py-1 text-[8px] sm:text-[9px] font-extrabold text-ink uppercase tracking-wider">
                        Confirmed
                      </span>
                    </div>
                    <div className="flex gap-3 sm:gap-4 items-center">
                      <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-lg bg-[#000000] flex shrink-0 items-center justify-center border border-graphite">
                        <Package className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-serif font-bold text-white leading-tight">
                          Intensive Dark Spot Gel-Cream
                        </p>
                        <p className="text-[10px] sm:text-xs text-faint font-medium mt-1">
                          Direct Prepaid • ₹{productData.price.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-graphite bg-charcoal/70 p-4 text-center">
                    <Package className="mx-auto mb-2 h-6 w-6 text-faint" />
                    <p className="text-xs font-semibold text-white">No recent orders yet</p>
                    <p className="mt-1 text-[11px] text-faint">
                      Once you place a prepaid order, your latest Order / Payment ID will appear here.
                    </p>
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-6 border-t border-white/10 bg-ink">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-[12px] sm:rounded-tl-[14px] sm:rounded-br-[14px] sm:rounded-tr-[26px] sm:rounded-bl-[26px] border border-white/20 bg-charcoal px-4 py-3 sm:py-3.5 text-[10px] sm:text-xs font-bold uppercase tracking-[0.15em] text-white hover:bg-white hover:text-ink transition-all duration-300"
                >
                  <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Sign Out
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
            />
            <motion.aside
              className="fixed right-0 top-0 bottom-0 z-[70] flex w-[78vw] max-w-xs flex-col overflow-y-auto overscroll-contain bg-ink px-6 py-8 shadow-2xl rounded-l-[24px] border-l border-graphite md:hidden"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 250 }}
            >
              <div className="flex justify-end mb-8 sm:mb-12">
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="text-white p-1 transition-transform active:scale-90"
                  aria-label="Close menu"
                >
                  <X className="h-6 w-6 stroke-[2]" />
                </button>
              </div>

              <nav className="flex flex-col gap-5 sm:gap-6">
                {navLinks.map((link) => {
                  const isActive = activeSection === link.href;
                  return (
                    <a
                      key={link.href}
                      href={link.href}
                      onClick={() => {
                        setActiveSection(link.href);
                        setMenuOpen(false);
                      }}
                      className={`font-serif text-xl sm:text-2xl font-medium leading-none transition-all duration-300 ${
                        isActive
                          ? 'text-white italic ml-1'
                          : 'text-faint active:text-white'
                      }`}
                    >
                      {link.label}
                    </a>
                  );
                })}
              </nav>

              <div className="mt-auto pt-8 border-t border-white/10">
                <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-subtle">
                  ✦ Dermatologically Tested ✦
                </p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;