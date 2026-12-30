import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import TrustStrip from './components/TrustStrip';
import ProductGallery from './components/ProductGallery';
import Benefits from './components/Benefits';
import ProductInfo from './components/ProductInfo';
import Reviews from './components/Reviews';
import Contact from './components/Contact';
import Footer from './components/Footer';
import StickyCart from './components/StickyCart';
import CheckoutModal from './components/CheckoutModal';
import OrdersDashboard from './components/OrdersDashboard';
import PolicyPage from './components/PolicyPage';
import { MAX_ORDER_QUANTITY } from './data/product';
import { getPolicyByPath, normalizePathname } from './data/policies';

export function getStoredUser() {
  try {
    const raw = localStorage.getItem('niovel_user');
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      localStorage.removeItem('niovel_user');
      return null;
    }

    const email = typeof parsed.email === 'string' ? parsed.email.trim() : '';
    const name = typeof parsed.name === 'string' ? parsed.name.trim() : '';

    if (!email || !email.includes('@') || !name) {
      localStorage.removeItem('niovel_user');
      return null;
    }

    if (parsed.exp && Number.isFinite(Number(parsed.exp))) {
      const expiryMs = Number(parsed.exp) < 1e12 ? Number(parsed.exp) * 1000 : Number(parsed.exp);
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
}

const clampQuantity = (val) =>
  Math.min(MAX_ORDER_QUANTITY, Math.max(1, Math.round(Number(val) || 1)));

function App() {
  const [pathname, setPathname] = useState(() =>
    normalizePathname(typeof window !== 'undefined' ? window.location.pathname : '/'),
  );
  const [quantity, setQuantityState] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [stickyCartVisible, setStickyCartVisible] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const navigate = useCallback((toPath) => {
    const target = normalizePathname(toPath);
    if (typeof window !== 'undefined' && normalizePathname(window.location.pathname) !== target) {
      window.history.pushState({}, '', target);
    }
    setPathname(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Support direct /contact-us visits by smoothly scrolling to the Contact section
  useEffect(() => {
    if (pathname === '/contact-us' || pathname === '/contact') {
      const id = setTimeout(() => {
        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [pathname]);

  const setQuantity = useCallback((next) => {
    setQuantityState((prev) => {
      const computed = typeof next === 'function' ? next(prev) : next;
      return clampQuantity(computed);
    });
  }, []);

  const addToCart = useCallback((qty = 1) => {
    const safeQty = clampQuantity(qty);
    setQuantityState(safeQty);
    setCartCount((count) => Math.min(MAX_ORDER_QUANTITY, count + safeQty));
  }, []);

  // Guest Checkout: open CheckoutModal immediately without forcing Google login.
  const openCheckout = useCallback((requestedQty) => {
    if (typeof requestedQty === 'number' && Number.isFinite(requestedQty)) {
      setQuantityState(clampQuantity(requestedQty));
    }
    setIsCheckoutOpen(true);
  }, []);

  const closeCheckout = useCallback(() => setIsCheckoutOpen(false), []);

  // 1. Admin Dashboard route (/admin or /orders)
  if (pathname === '/admin' || pathname === '/orders') {
    return <OrdersDashboard />;
  }

  // 2. Dedicated Razorpay-compliant Legal Policy routes
  const activePolicy = getPolicyByPath(pathname);
  if (activePolicy) {
    return <PolicyPage policy={activePolicy} onNavigate={navigate} />;
  }

  // 3. Main Storefront
  return (
    <div id="top" className="min-h-screen">
      <Navbar
        cartCount={cartCount}
        onCartClick={() => openCheckout()}
        showLoginModal={showLoginModal}
        setShowLoginModal={setShowLoginModal}
      />

      <main>
        <Hero
          onAddToCart={addToCart}
          onBuyNow={openCheckout}
          quantity={quantity}
          setQuantity={setQuantity}
        />
        <TrustStrip />
        <ProductGallery />
        <Benefits />
        <ProductInfo />
        <Reviews />
        <Contact />
      </main>

      <Footer stickyCartVisible={stickyCartVisible} onNavigate={navigate} />

      <StickyCart
        onBuyNow={openCheckout}
        quantity={quantity}
        setQuantity={setQuantity}
        onVisibleChange={setStickyCartVisible}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={closeCheckout}
        quantity={quantity}
        setQuantity={setQuantity}
      />
    </div>
  );
}

export default App;