import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { getOrderPricing, MAX_ORDER_QUANTITY, productData } from '../data/product';

// Compact buy bar that appears once the hero has scrolled out of view.
// Renders as a full-width bottom bar on mobile and a floating pill on desktop.
const StickyCart = ({ onBuyNow, quantity, setQuantity, onVisibleChange }) => {
  const [isVisible, setIsVisible] = useState(false);
  const image = productData.images?.[0];
  const [imageOk, setImageOk] = useState(Boolean(image));

  const pricing = getOrderPricing(quantity);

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
          <div className="mx-auto flex w-full items-center justify-between gap-3 border-t border-line bg-white/95 px-3.5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-sm md:w-fit md:gap-6 md:rounded-2xl md:border md:px-5 md:py-3 md:shadow-[0_10px_30px_rgba(0,0,0,0.12)]">
            {/* Thumbnail + dynamic combo price */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-line bg-offwhite">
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
                  <span className="flex h-full w-full items-center justify-center text-[8px] font-bold tracking-widest text-subtle">
                    NL
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-ink md:text-sm">
                  {pricing.title} — Dark Spot Gel-Cream
                </p>
                <p className="mt-0.5 flex items-baseline gap-2 text-xs">
                  <span className="font-bold text-ink">
                    ₹{pricing.total.toLocaleString('en-IN')}
                  </span>
                  <span className="text-subtle line-through">
                    ₹{pricing.mrpTotal.toLocaleString('en-IN')}
                  </span>
                  {pricing.extraSavings > 0 && (
                    <span className="rounded bg-ink px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                      -₹{pricing.extraSavings}
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Pack 1 / Pack 2 quick toggle + Buy Now */}
            <div className="flex shrink-0 items-center gap-2 md:gap-3">
              <div className="hidden items-center overflow-hidden rounded-full border border-edge bg-offwhite sm:flex">
                <button
                  type="button"
                  disabled={pricing.quantity <= 1}
                  onClick={() => setQuantity(1)}
                  aria-label="Select Pack of 1"
                  className="px-3 py-2 text-ink transition-colors hover:bg-mist disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-7 text-center text-xs font-medium text-ink" aria-live="polite">
                  {pricing.quantity}
                </span>
                <button
                  type="button"
                  disabled={pricing.quantity >= MAX_ORDER_QUANTITY}
                  onClick={() => setQuantity(MAX_ORDER_QUANTITY)}
                  aria-label="Select Pack of 2"
                  className="px-3 py-2 text-ink transition-colors hover:bg-mist disabled:opacity-40"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() => onBuyNow(pricing.quantity)}
                className="btn btn-primary"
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