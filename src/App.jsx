import { useCallback, useState } from 'react';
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

function App() {
  const [quantity, setQuantity] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [stickyCartVisible, setStickyCartVisible] = useState(false);
  
  // Navu: Login Modal State illi thegedukollona
  const [showLoginModal, setShowLoginModal] = useState(false);

  const addToCart = useCallback((qty = 1) => {
    setCartCount((count) => count + qty);
  }, []);

  const openCheckout = useCallback(() => {
    const savedUser = localStorage.getItem('niovel_user');
    
    if (!savedUser) {
      // Alert thegedu, neeraavaagi Login Modal open maaduttiddeve
      setShowLoginModal(true);
      return; 
    }
    
    setIsCheckoutOpen(true);
  }, []);

  const closeCheckout = useCallback(() => setIsCheckoutOpen(false), []);

  return (
    <div id="top" className="min-h-screen">
      {/* Navu: Navbar ge login modal props pass maaduttiddeve */}
      <Navbar 
        cartCount={cartCount} 
        onCartClick={openCheckout} 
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

      <Footer stickyCartVisible={stickyCartVisible} />

      <StickyCart
        onBuyNow={openCheckout}
        quantity={quantity}
        setQuantity={setQuantity}
        onVisibleChange={setStickyCartVisible}
      />

      <CheckoutModal isOpen={isCheckoutOpen} onClose={closeCheckout} quantity={quantity} />
    </div>
  );
}

export default App;