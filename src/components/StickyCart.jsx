import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { productData } from '../data/product';

// Compact buy bar that appears once the hero has scrolled out of view.
// Renders as a full-width bottom bar on mobile and a floating pill on desktop.
const StickyCart = ({ onBuyNow, quantity, setQuantity, onVisibleChange }) => {
  const [isVisible, setIsVisible] = useState(false);
  const image = productData.images?.[0];
  const [imageOk, setImageOk] = useState(Boolean(image));

  // Reveal the bar only after the hero section leaves the viewport.
  useEffect(() => {
    const hero = document.getElementById('hero');
    if (!hero) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(!entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  // Let the parent know, so the floating email button can shift up.
  useEffect(() => {
    onVisibleChange?.(isVisible);
  }, [isVisible, onVisibleChange]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          className="fixed inset-x-0 bottom-0 z-40 md:pb-6"
        >
          <div className="mx-auto flex w-full items-center justify-between gap-3 border-t border-[#E4E4E7] bg-white/95 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-sm md:w-fit md:gap-6 md:rounded-2xl md:border md:px-5 md:py-3 md:shadow-[0_10px_30px_rgba(0,0,0,0.12)]">
            {/* Thumbnail + price */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F7F7F7]">
                {imageOk && image ? (
                  <img
                    src={image}
                    alt={`${productData.name} thumbnail`}
                    loading="lazy"
                    decoding="async"
                    onError={() => setImageOk(false)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-[8px] font-bold tracking-widest text-[#71717A]">
                    NL
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#111111] md:text-sm">
                  {productData.name}
                </p>
                <p className="mt-0.5 flex items-baseline gap-2 text-xs">
                  <span className="font-bold text-[#111111]">
                    ₹{productData.price.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[#71717A] line-through">
                    ₹{productData.mrp.toLocaleString('en-IN')}
                  </span>
                </p>
              </div>
            </div>

            {/* Quantity + action */}
            <div className="flex shrink-0 items-center gap-2 md:gap-3">
              <div className="hidden items-center overflow-hidden rounded-full border border-[#D4D4D8] bg-[#F7F7F7] sm:flex">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3 py-2 text-[#111111] transition-colors hover:bg-[#F4F4F5]"
                >
                  −
                </button>
                <span className="w-7 text-center text-xs font-medium text-[#111111]">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="px-3 py-2 text-[#111111] transition-colors hover:bg-[#F4F4F5]"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() => onBuyNow(quantity)}
                className="flex items-center gap-2 rounded-full bg-[#111111] px-5 py-3 text-xs font-bold uppercase tracking-widest text-white transition-transform hover:scale-[1.03]"
              >
                <ShoppingBag className="hidden h-4 w-4 sm:block" aria-hidden="true" />
                Buy Now
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default StickyCart;
