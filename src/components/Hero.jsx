import { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ShoppingBag, Sparkles, Star, Leaf } from 'lucide-react';
import { discountPercent, productData } from '../data/product';

// Staggered fade-up used across the left column.
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }, // Smooth Apple-like ease
});

// Low-opacity monochrome decorative shapes drifting with a light pointer parallax.
const FloatingDecor = ({ sx, sy, reduce }) => {
  const x1 = useTransform(sx, (v) => v * 0.6);
  const y1 = useTransform(sy, (v) => v * 0.6);
  const x2 = useTransform(sx, (v) => v * -0.9);
  const y2 = useTransform(sy, (v) => v * -0.9);
  const x3 = useTransform(sx, (v) => v * 1.2);
  const y3 = useTransform(sy, (v) => v * 1.2);

  const dots = [
    { style: { x: x1, y: y1 }, className: 'left-0 top-16 h-3 w-3 bg-[#111111]/25' },
    { style: { x: x2, y: y2 }, className: 'right-2 top-6 h-2.5 w-2.5 bg-[#111111]/30' },
    { style: { x: x3, y: y3 }, className: 'bottom-16 left-4 h-2 w-2 bg-[#111111]/20' },
  ];

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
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
        className={`absolute bottom-8 right-0 text-[#111111]/20 ${reduce ? '' : 'animate-float-slow'}`}
      >
        <Leaf className="h-6 w-6" />
      </motion.span>
      <motion.span
        style={reduce ? undefined : { x: x1, y: y3 }}
        className={`absolute right-6 top-24 text-[#111111]/15 ${reduce ? '' : 'animate-float'}`}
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
      onAddToCart(quantity);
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

  const stars = Math.round(productData.ratingSummary.average);

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-white px-4 pb-16 pt-8 sm:px-6 md:pb-24 md:pt-16 lg:px-12"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-20">
        
        {/* — Left: Mobile Top Image (order-1), Desktop Right (lg:order-2) — */}
        <motion.div
          className="order-1 lg:order-2"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetPointer}
        >
          <div className="relative mx-auto w-full max-w-[280px] sm:max-w-sm md:max-w-md pt-4">
            {/* Soft monochrome modern glow */}
            <div
              aria-hidden="true"
              className="absolute -inset-6 md:-inset-10 rounded-full bg-[#111111]/5 blur-3xl"
            />
            {/* Rotating dashed ring */}
            <div
              aria-hidden="true"
              className={`absolute -inset-2 md:-inset-4 rounded-full border border-dashed border-[#D4D4D8] ${
                reduce ? '' : 'animate-spin-slow'
              }`}
            />
            <FloatingDecor sx={sx} sy={sy} reduce={reduce} />

            <div
              ref={thumbRef}
              className={`relative aspect-[4/5] overflow-hidden rounded-t-full rounded-b-[2rem] border border-[#E4E4E7] bg-white shadow-[0_20px_50px_rgba(0,0,0,0.15)] ${
                reduce ? '' : 'hover:scale-[1.02] transition-transform duration-500'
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
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#F7F7F7] p-8 text-center">
                  <span className="text-[10px] font-bold tracking-[0.25em] text-[#71717A]">
                    NIOVEL LAB
                  </span>
                  <span className="font-serif text-lg font-bold leading-snug text-[#111111]">
                    Tranexamic Acid 2.5% + Niacinamide 4%
                  </span>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* — Right: Copy & Purchase (order-2 on mobile, lg:order-1 on desktop) — */}
        <div className="order-2 lg:order-1 text-center md:text-left flex flex-col items-center md:items-start">
          <motion.p
            {...fadeUp(0)}
            className="mb-3 text-[10px] md:text-xs font-bold uppercase tracking-[0.3em] text-[#71717A]"
          >
            Targeted Dark Spot Skincare
          </motion.p>

          <motion.h1
            {...fadeUp(0.1)}
            className="font-serif text-[38px] leading-[1.1] sm:text-5xl lg:text-[64px] font-bold text-[#111111] tracking-tight"
          >
            Clearer Skin.<br className="hidden md:block"/> Even Tone. <br className="hidden md:block"/>
            <span className="italic text-[#52525B]">Backed by Science.</span>
          </motion.h1>

          <motion.p {...fadeUp(0.2)} className="mt-4 md:mt-6 text-sm md:text-base text-[#52525B] max-w-lg leading-relaxed font-medium">
            {productData.heroSubtitle}
          </motion.p>

          {/* Rating */}
          <motion.div {...fadeUp(0.3)} className="mt-5 flex items-center justify-center md:justify-start gap-2.5">
            <div className="flex gap-0.5" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 md:h-5 md:w-5 ${
                    i < stars ? 'fill-[#111111] text-[#111111]' : 'fill-[#E4E4E7] text-[#E4E4E7]'
                  }`}
                />
              ))}
            </div>
            <span className="text-[13px] md:text-sm font-semibold text-[#111111]/80">
              {productData.ratingSummary.average} <span className="font-normal text-[#52525B]">({productData.ratingSummary.total} verified reviews)</span>
            </span>
          </motion.div>

          {/* Trust chips - Modern scrollable/wrapping tags */}
          <motion.ul {...fadeUp(0.4)} className="mt-6 flex flex-wrap justify-center md:justify-start gap-2">
            {productData.trustChips.map((chip) => (
              <li
                key={chip}
                className="rounded-full border border-[#E4E4E7] bg-white/80 backdrop-blur-sm px-3.5 py-1.5 text-[9px] md:text-[10px] font-bold uppercase tracking-wider text-[#111111] shadow-sm"
              >
                {chip}
              </li>
            ))}
          </motion.ul>

          {/* Price block */}
          <motion.div {...fadeUp(0.5)} className="mt-8 flex items-center justify-center md:justify-start gap-4">
            <span className="font-serif text-[40px] md:text-5xl font-bold text-[#111111] leading-none">
              ₹{productData.price.toLocaleString('en-IN')}
            </span>
            <div className="flex flex-col items-start justify-center">
              <span className="text-sm font-medium text-[#A1A1AA] line-through">
                ₹{productData.mrp.toLocaleString('en-IN')}
              </span>
              <span className="rounded-sm bg-[#111111] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                SAVE {discountPercent}%
              </span>
            </div>
          </motion.div>

          {/* Action Buttons - Smart Mobile Layout */}
          <motion.div {...fadeUp(0.6)} className="mt-10 w-full max-w-md flex flex-col gap-3">
            
            {/* Row 1: Quantity + Add to Cart */}
            <div className="flex items-center gap-3 w-full">
              
              <div className="flex h-12 md:h-14 flex-[0.7] items-center justify-between overflow-hidden rounded-full border border-[#D4D4D8] bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="h-full w-10 flex items-center justify-center text-lg text-[#111111] transition-colors hover:bg-[#F7F7F7] active:bg-[#F4F4F5]"
                >
                  −
                </button>
                <span className="font-bold text-[#111111]" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="h-full w-10 flex items-center justify-center text-lg text-[#111111] transition-colors hover:bg-[#F7F7F7] active:bg-[#F4F4F5]"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="h-12 md:h-14 flex-[1.3] rounded-full border border-[#111111] bg-transparent text-[11px] md:text-xs font-bold uppercase tracking-widest text-[#111111] transition-all hover:bg-[#111111] hover:text-white active:scale-[0.98]"
              >
                Add to Bag
              </button>

            </div>

            {/* Row 2: Prominent Buy Now Button */}
            <button
              type="button"
              onClick={() => onBuyNow(quantity)}
              className="group relative h-14 md:h-16 w-full overflow-hidden rounded-full bg-[#111111] shadow-[0_8px_20px_rgba(0,0,0,0.25)] transition-transform active:scale-[0.98] border border-[#111111]"
            >
              <span className="relative z-10 flex h-full w-full items-center justify-center gap-2.5 text-xs md:text-sm font-extrabold uppercase tracking-[0.2em] text-white">
                <ShoppingBag className="h-4 w-4 md:h-5 md:w-5" aria-hidden="true" />
                Buy Now
              </span>
              {/* Shine Sweep */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/20 opacity-0 transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100"
              />
            </button>
          </motion.div>

          <motion.p {...fadeUp(0.7)} className="mt-5 text-[10px] md:text-xs font-semibold uppercase tracking-widest text-[#71717A]">
            Free shipping • COD available • Secure payment
          </motion.p>
        </div>

      </div>

      {/* Flying thumbnail animation */}
      {fly && (
        <motion.img
          src={fallbackImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none fixed z-[90] rounded-[2rem] object-cover shadow-xl border border-[#E4E4E7]"
          style={{ left: fly.left, top: fly.top, width: fly.width, height: fly.height }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: fly.dx, y: fly.dy, opacity: 0.1, scale: 0.08 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          onAnimationComplete={() => {
            setFly(null);
            onAddToCart(quantity);
          }}
        />
      )}
    </section>
  );
};

export default Hero;
