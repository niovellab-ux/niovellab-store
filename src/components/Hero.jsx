import { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ShoppingBag, Sparkles, Star, Leaf, ExternalLink, Check } from 'lucide-react';
import { getOrderPricing, packOptions, productData } from '../data/product';

// Staggered fade-up used across the copy column.
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] },
});

// Low-opacity monochrome decorative shapes drifting with a light pointer parallax (desktop only).
const FloatingDecor = ({ sx, sy, reduce }) => {
  const x1 = useTransform(sx, (v) => v * 0.6);
  const y1 = useTransform(sy, (v) => v * 0.6);
  const x2 = useTransform(sx, (v) => v * -0.9);
  const y2 = useTransform(sy, (v) => v * -0.9);
  const x3 = useTransform(sx, (v) => v * 1.2);
  const y3 = useTransform(sy, (v) => v * 1.2);

  const dots = [
    { style: { x: x1, y: y1 }, className: 'left-0 top-16 h-3 w-3 bg-ink/25' },
    { style: { x: x2, y: y2 }, className: 'right-2 top-6 h-2.5 w-2.5 bg-ink/30' },
    { style: { x: x3, y: y3 }, className: 'bottom-16 left-4 h-2 w-2 bg-ink/20' },
  ];

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden md:block">
      {dots.map((dot, i) => (
        <motion.span
          key={i}
          style={reduce ? undefined : dot.style}
          className={`absolute rounded-full shadow-[0_0_12px_rgba(17,17,17,0.18)] ${
            reduce ? '' : 'animate-float'
          } ${dot.className}`}
        />
      ))}
      <motion.span
        style={reduce ? undefined : { x: x2, y: y2 }}
        className={`absolute bottom-8 right-0 text-ink/20 ${reduce ? '' : 'animate-float-slow'}`}
      >
        <Leaf className="h-6 w-6" />
      </motion.span>
      <motion.span
        style={reduce ? undefined : { x: x1, y: y3 }}
        className={`absolute right-6 top-24 text-ink/15 ${reduce ? '' : 'animate-float'}`}
      >
        <Sparkles className="h-4 w-4" />
      </motion.span>
    </div>
  );
};

const Hero = ({ onAddToCart, onBuyNow, quantity, setQuantity }) => {
  const reduce = useReducedMotion();
  const fallbackImage = productData.images?.[0];
  const [imageOk, setImageOk] = useState(Boolean(fallbackImage));
  const [fly, setFly] = useState(null);
  const thumbRef = useRef(null);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 });
  const sy = useSpring(my, { stiffness: 60, damping: 20 });

  const pricing = getOrderPricing(quantity);

  const handlePointerMove = (e) => {
    if (reduce) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - rect.left) / rect.width - 0.5) * 24);
    my.set(((e.clientY - rect.top) / rect.height - 0.5) * 24);
  };

  const resetPointer = () => {
    mx.set(0);
    my.set(0);
  };

  const handleAddToCart = () => {
    const thumb = thumbRef.current;
    const cart = document.getElementById('cart-button');

    if (reduce || !thumb || !cart) {
      onAddToCart(pricing.quantity);
      return;
    }

    const from = thumb.getBoundingClientRect();
    const to = cart.getBoundingClientRect();

    setFly({
      left: from.left,
      top: from.top,
      width: from.width,
      height: from.height,
      dx: to.left + to.width / 2 - (from.left + from.width / 2),
      dy: to.top + to.height / 2 - (from.top + from.height / 2),
    });
  };

  const stars = Math.round(Number(productData.ratingSummary.average) || 0);

  return (
    <section
      id="hero"
      className="section-shell relative overflow-x-clip bg-white pb-10 pt-4 sm:pb-14 sm:pt-8 md:pb-20 md:pt-14"
    >
      <div className="grid grid-cols-1 items-center gap-6 sm:gap-10 lg:grid-cols-2 lg:gap-16">
        {/* Product Image — compact and clean on mobile, editorial parallax on desktop */}
        <motion.div
          className="order-1 lg:order-2"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetPointer}
        >
          <div className="relative mx-auto w-full max-w-[235px] sm:max-w-xs md:max-w-md md:pt-4">
            {/* Soft monochrome glow (desktop only for clean mobile performance) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-10 hidden rounded-full bg-ink/5 blur-3xl md:block"
            />
            {/* Rotating dashed ring (desktop only to prevent clutter on small screens) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-4 hidden rounded-full border border-dashed border-edge md:block ${
                reduce ? '' : 'animate-spin-slow'
              }`}
            />
            <FloatingDecor sx={sx} sy={sy} reduce={reduce} />

            <div
              ref={thumbRef}
              className={`relative aspect-[4/5] overflow-hidden rounded-t-full rounded-b-3xl border border-line bg-white shadow-[0_14px_34px_rgba(0,0,0,0.12)] md:rounded-b-[2rem] md:shadow-[0_20px_50px_rgba(0,0,0,0.15)] ${
                reduce ? '' : 'transition-transform duration-500 hover:scale-[1.02]'
              }`}
            >
              {imageOk && fallbackImage ? (
                <img
                  src={fallbackImage}
                  alt={`${productData.name} bottle`}
                  loading="eager"
                  decoding="async"
                  onError={() => setImageOk(false)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-offwhite p-6 text-center sm:p-8">
                  <span className="type-eyebrow">NIOVEL LAB</span>
                  <span className="type-h4 leading-snug">
                    Tranexamic Acid 2.5% + Niacinamide 4%
                  </span>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Copy & Purchase Controls */}
        <div className="order-2 flex flex-col items-center text-center md:items-start md:text-left lg:order-1">
          <motion.p {...fadeUp(0)} className="type-eyebrow mb-2 sm:mb-3">
            Targeted Dark Spot Skincare
          </motion.p>

          <motion.h1 {...fadeUp(0.08)} className="type-display">
            Clearer Skin.<br className="hidden md:block" /> Even Tone.{' '}
            <br className="hidden md:block" />
            <span className="italic text-muted">Backed by Science.</span>
          </motion.h1>

          <motion.p
            {...fadeUp(0.16)}
            className="type-body mt-3 max-w-lg font-medium sm:mt-4 md:mt-6"
          >
            {productData.heroSubtitle}
          </motion.p>

          {/* Rating */}
          <motion.div
            {...fadeUp(0.24)}
            className="mt-3.5 flex items-center justify-center gap-2 sm:mt-5 md:justify-start"
          >
            <div className="flex gap-0.5" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-3.5 w-3.5 sm:h-4 sm:w-4 md:h-5 md:w-5 ${
                    i < stars ? 'fill-ink text-ink' : 'fill-line text-line'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-semibold text-ink/80 sm:text-[13px] md:text-sm">
              {productData.ratingSummary.average}{' '}
              <span className="font-normal text-muted">
                ({productData.ratingSummary.total} verified reviews)
              </span>
            </span>
          </motion.div>

          {/* Trust chips */}
          <motion.ul
            {...fadeUp(0.32)}
            className="mt-4 flex flex-wrap justify-center gap-1.5 sm:mt-6 sm:gap-2 md:justify-start"
          >
            {productData.trustChips.map((chip) => (
              <li key={chip} className="pill pill-outline bg-white/85 shadow-sm">
                {chip}
              </li>
            ))}
          </motion.ul>

          {/* Dynamic Price Block */}
          <motion.div
            {...fadeUp(0.38)}
            className="mt-4 flex items-center justify-center gap-3 sm:mt-6 sm:gap-4 md:justify-start"
          >
            <span className="type-price">
              ₹{pricing.total.toLocaleString('en-IN')}
            </span>
            <div className="flex flex-col items-start justify-center">
              <span className="text-xs font-medium text-faint line-through sm:text-sm">
                ₹{pricing.mrpTotal.toLocaleString('en-IN')}
              </span>
              <span className="type-badge rounded-sm bg-ink px-2 py-0.5 text-white">
                SAVE {pricing.discountPercent}%
                {pricing.extraSavings > 0 ? ` • EXTRA ₹${pricing.extraSavings} OFF` : ' • DIRECT PRICE'}
              </span>
            </div>
          </motion.div>

          {/* Pack Selector (Max 2 bottles per order) + Action Buttons */}
          <motion.div
            {...fadeUp(0.45)}
            className="mt-4 flex w-full max-w-md flex-col gap-2.5 sm:mt-6 sm:gap-3"
          >
            {/* Pack of 1 vs Pack of 2 Cards */}
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Choose pack size">
              {packOptions.map((pack) => {
                const isSelected = pricing.quantity === pack.quantity;
                return (
                  <button
                    key={pack.quantity}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setQuantity(pack.quantity)}
                    className={`relative flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
                      isSelected
                        ? 'border-ink bg-ink text-white shadow-md'
                        : 'border-line bg-white text-ink hover:border-ink'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-xs font-bold uppercase tracking-wider">
                        {pack.title}
                      </span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </div>

                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="font-serif text-lg font-bold leading-none">
                        ₹{pack.price.toLocaleString('en-IN')}
                      </span>
                      <span
                        className={`text-[10px] line-through ${
                          isSelected ? 'text-white/60' : 'text-faint'
                        }`}
                      >
                        ₹{pack.mrp.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <span
                      className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                        isSelected
                          ? 'bg-white text-ink'
                          : 'bg-mist text-ink'
                      }`}
                    >
                      {pack.badge}
                    </span>

                    <span
                      className={`mt-1 text-[10px] leading-tight ${
                        isSelected ? 'text-white/75' : 'text-muted'
                      }`}
                    >
                      ₹{pack.perBottle}/bottle
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Primary Buy Now + Add to Bag */}
            <div className="flex w-full flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => onBuyNow(pricing.quantity)}
                className="btn btn-primary group relative min-h-[46px] flex-1 overflow-hidden shadow-[0_8px_20px_rgba(0,0,0,0.22)] sm:min-h-[48px]"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                  Buy {pricing.title} — ₹{pricing.total.toLocaleString('en-IN')}
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/20 opacity-0 transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100"
                />
              </button>

              <button
                type="button"
                onClick={handleAddToCart}
                className="btn btn-outline min-h-[44px] sm:min-h-[48px]"
              >
                Add to Bag
              </button>
            </div>

            {/* COD / Marketplace Side Option (Amazon & Flipkart) */}
            <div className="mt-0.5 rounded-2xl border border-line bg-offwhite/80 p-3 text-center md:text-left">
              <p className="text-[11px] font-medium text-muted">
                Prefer <strong className="text-ink">Cash on Delivery (COD)</strong>? Also available on:
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <a
                  href={productData.marketplaces.amazon}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pill pill-outline min-h-[36px] justify-center bg-white"
                >
                  Amazon <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={productData.marketplaces.flipkart}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pill pill-outline min-h-[36px] justify-center bg-white"
                >
                  Flipkart <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </motion.div>

          <motion.p
            {...fadeUp(0.56)}
            className="mt-3.5 text-[10px] font-semibold uppercase tracking-widest text-subtle sm:mt-5 md:text-xs"
          >
            Free shipping • Instant Guest Checkout • Max 2 bottles per order
          </motion.p>
        </div>
      </div>

      {/* Flying thumbnail animation */}
      {fly && (
        <motion.img
          src={fallbackImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none fixed z-[90] rounded-[2rem] border border-line object-cover shadow-xl"
          style={{ left: fly.left, top: fly.top, width: fly.width, height: fly.height }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: fly.dx, y: fly.dy, opacity: 0.1, scale: 0.08 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          onAnimationComplete={() => {
            setFly(null);
            onAddToCart(pricing.quantity);
          }}
        />
      )}
    </section>
  );
};

export default Hero;