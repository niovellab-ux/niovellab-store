import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useInView, animate } from 'framer-motion';
import {
  Sparkles,
  ShieldCheck,
  Droplets,
  Droplet,
  Heart,
  Sun,
  ChevronDown,
  FlaskConical,
} from 'lucide-react';
import Reveal from './Reveal';
import { productData } from '../data/product';

// Animated count-up number
const CountUp = ({ value, decimals = 0, suffix = '%' }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const [display, setDisplay] = useState('0');

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 1.4,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(latest.toFixed(decimals)),
    });
    return () => controls.stop();
  }, [inView, value, decimals]);

  return (
    <span ref={ref}>
      {display}
      {suffix}
    </span>
  );
};

const ingredients = [
  {
    name: 'Tranexamic Acid',
    percent: 2.5,
    decimals: 1,
    icon: Sparkles,
    tagline: 'Fades dark spots',
    body: 'Works on stubborn dark spots and uneven tone, so your skin looks clearer over time.',
    labels: ['Even tone', 'Radiance'],
  },
  {
    name: 'Niacinamide',
    percent: 4,
    decimals: 0,
    icon: ShieldCheck,
    tagline: 'Calms your barrier',
    body: 'Keeps your skin barrier happy and helps control oil, so your skin looks smoother and less shiny.',
    labels: ['Barrier', 'Oil balance'],
  },
];

const howToUseSteps = [
  { icon: Droplets, title: 'Cleanse', body: 'Start with a gentle cleanser and pat your skin completely dry.' },
  { icon: Droplet, title: 'Apply Gel-Cream', body: 'Take a pea-sized amount onto your fingertips and gently massage over your face and neck.' },
  { icon: Heart, title: 'Overnight Repair', body: 'Use it at night. The gel-cream absorbs fast and works on dark spots and pores while you sleep.' },
  { icon: Sun, title: 'Morning SPF', body: 'In the morning, always finish with a sunscreen. It protects the progress you are making.' },
];

const resultsTimeline = [
  { week: 'Week 1', title: 'Healthy Glow', body: 'Skin starts to feel smoother and better balanced.' },
  { week: 'Week 4', title: 'More Even Tone', body: 'You may start to see dark spots look lighter.' },
  { week: 'Week 8', title: 'Visibly Brighter', body: 'With regular use, your skin looks more even and brighter.' },
];

const faqs = [
  {
    q: 'How long before I see results?',
    a: 'With consistent nightly use, skin feels smoother and more hydrated within 1–2 weeks. You usually start to see dark spots and uneven tone fade around 4 to 8 weeks.',
  },
  {
    q: 'Can I use it with other actives?',
    a: 'Yes, Tranexamic Acid and Niacinamide sit well with most ingredients. Just avoid layering it directly with strong exfoliating acids (like high-strength AHAs/BHAs) or pure Vitamin C in the same night routine, as that can irritate your skin.',
  },
  {
    q: 'Is it suitable for sensitive skin?',
    a: 'Yes. It is fragrance-free and formulated with soothing ingredients including Centella Asiatica Extract, Allantoin, D-Panthenol, and Sodium Hyaluronate. Still, do a patch test before your first use.',
  },
  {
    q: 'When do I apply it?',
    a: 'Apply a pea-sized amount onto clean, dry skin, preferably at night. Because it is a hydrating gel-cream, most skin types do not need an extra moisturizer on top.',
  },
];

const patchTestNote = productData.safetyNote;

// Framer motion animation variants (Smooth Stagger Effect)
const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 250, damping: 25 } },
};

const FaqItem = ({ faq }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full min-h-[40px] items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-mist sm:min-h-[44px] md:px-6 md:py-5"
      >
        <span className="type-h4">{faq.q}</span>
        <motion.span className="shrink-0" animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.3 }}>
          <ChevronDown className="h-5 w-5 text-ink" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <p className="type-body px-5 pb-5 md:px-6 md:pb-6">{faq.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ProductInfo = () => {
  const [showFullInci, setShowFullInci] = useState(false);

  return (
    <section className="bg-white section-y overflow-x-clip">
      <div className="section-shell">
        {/* — The Science — */}
        <div id="science" className="scroll-mt-24">
          <Reveal className="mx-auto mb-8 md:mb-14 max-w-2xl text-center">
            <p className="type-eyebrow mb-2 md:mb-3">The Science</p>
            <h2 className="type-h2 mb-3 md:mb-4 lg:text-5xl">Actives That Get Along</h2>
            <p className="type-body font-medium px-4">
              Two well-known actives, paired at strengths your skin can actually handle.
            </p>
          </Reveal>

          {/* Stacks to a single column on mobile; two columns from md up */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
            {ingredients.map((ing) => {
              const Icon = ing.icon;
              return (
                <motion.div
                  key={ing.name}
                  variants={cardVariants}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: '-50px' }}
                  className="card-shell relative shadow-sm transition-all duration-500 hover:-translate-y-2 hover:border-ink hover:shadow-xl"
                >
                  <div className="mb-5 flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mist text-ink">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="font-serif text-3xl md:text-4xl font-bold text-ink">
                      <CountUp value={ing.percent} decimals={ing.decimals} />
                    </span>
                  </div>
                  <h3 className="type-h3 mb-1">{ing.name}</h3>
                  <p className="type-badge mb-3 text-subtle">{ing.tagline}</p>
                  <p className="type-body-sm mb-5 font-medium">{ing.body}</p>
                  <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                    {ing.labels.map((label) => (
                      <span key={label} className="type-badge rounded-full bg-mist px-3 py-1 text-ink">
                        {label}
                      </span>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Why together strip */}
          <Reveal className="mt-4 md:mt-8">
            <div className="rounded-2xl bg-ink p-5 md:p-8 text-center text-white shadow-lg border border-ink">
              <h3 className="font-serif text-xl md:text-2xl font-bold mb-2 md:mb-3">Why together?</h3>
              <p className="type-body mx-auto max-w-2xl text-white/80">
                Tranexamic Acid (2.5%) targets stubborn dark spots and uneven tone, while Niacinamide
                (4%) refines pore appearance and balances oil. Supported by Sodium Hyaluronate,
                Centella Asiatica Extract, Allantoin, and D-Panthenol, this fragrance-free gel-cream
                brightens while soothing and hydrating your skin overnight.
              </p>
            </div>
          </Reveal>

          {/* Complete Verified Ingredients List (INCI Accordion) */}
          <Reveal className="mt-4 md:mt-6">
            <div className="overflow-hidden rounded-2xl border border-line bg-offwhite">
              <button
                type="button"
                onClick={() => setShowFullInci((prev) => !prev)}
                aria-expanded={showFullInci}
                className="flex w-full min-h-[44px] items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-mist md:px-6 md:py-4"
              >
                <span className="flex items-center gap-2.5">
                  <FlaskConical className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                  <span className="type-h4">Full Ingredient List (INCI)</span>
                </span>
                <motion.span
                  className="shrink-0"
                  animate={{ rotate: showFullInci ? 180 : 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <ChevronDown className="h-5 w-5 text-ink" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {showFullInci && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-line bg-white px-5 py-4 md:px-6 md:py-5">
                      <p className="type-body-sm font-medium leading-relaxed text-ink">
                        {productData.ingredients}
                      </p>
                      <p className="type-meta mt-2.5">
                        Fragrance-free • Paraben-free • Essential oil-free • 50 ml Airless Pump
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        </div>

        {/* — How to Use — */}
        <div id="how-to-use" className="mt-12 md:mt-24 scroll-mt-24 border-t border-line pt-12 md:pt-20">
          <Reveal className="mx-auto mb-8 md:mb-10 max-w-2xl text-center">
            <p className="type-eyebrow mb-2">How to Use</p>
            <h2 className="type-h2 lg:text-5xl">Four Simple Steps</h2>
          </Reveal>

          {/* Mobile horizontal swipe instead of vertical list */}
          <div className="relative">
            {/* Desktop horizontal line */}
            <div className="absolute left-0 right-0 top-6 hidden h-px bg-line md:block" />
            <motion.div
              className="absolute left-0 right-0 top-6 hidden h-px bg-ink md:block"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 1.4, ease: 'easeOut' }}
              style={{ transformOrigin: 'left center' }}
            />

            <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-6 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 md:flex-row md:gap-6 md:pb-0">
              {howToUseSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.title}
                    variants={cardVariants}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true }}
                    className="relative z-10 flex-shrink-0 snap-start w-[75%] sm:w-[250px] md:w-auto md:flex-1 flex flex-col items-center text-center bg-white md:bg-transparent rounded-2xl md:rounded-none p-5 md:p-0 shadow-sm md:shadow-none border border-line md:border-none"
                  >
                    <div className="mb-4 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl md:rounded-full border border-line bg-mist text-ink">
                      <Icon className="h-5 w-5 text-ink" />
                    </div>
                    <div>
                      <h3 className="type-h4 mb-1">{step.title}</h3>
                      <p className="type-body font-medium">{step.body}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>

        {/* — Results Timeline — */}
        <div className="mt-12 md:mt-24 border-t border-line pt-12 md:pt-20">
          <Reveal className="mx-auto mb-8 md:mb-10 max-w-2xl text-center">
            <p className="type-eyebrow mb-2">Results Timeline</p>
            <h2 className="type-h2 lg:text-5xl">What to Expect</h2>
          </Reveal>

          {/* Stacks to a single column on mobile; three columns from md up */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
            {resultsTimeline.map((r) => (
              <motion.div
                key={r.week}
                variants={cardVariants}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: '-50px' }}
                className="card-shell text-center shadow-sm"
              >
                <span className="type-badge mb-4 inline-block rounded-full bg-mist px-3 py-1 text-ink">
                  {r.week}
                </span>
                <h3 className="type-h3 mb-2">{r.title}</h3>
                <p className="type-body font-medium">{r.body}</p>
              </motion.div>
            ))}
          </div>
          <p className="type-eyebrow mt-4 md:mt-6 text-center">
            * Results vary from person to person.
          </p>
        </div>

        {/* — FAQ — */}
        <div id="faq" className="mx-auto mt-12 md:mt-24 max-w-3xl scroll-mt-24 border-t border-line pt-12 md:pt-20">
          <Reveal className="mb-8 md:mb-10 text-center">
            <p className="type-eyebrow mb-2">FAQ</p>
            <h2 className="type-h2 lg:text-5xl">Common Questions</h2>
          </Reveal>

          <div className="space-y-3 md:space-y-4">
            {faqs.map((faq, i) => (
              <Reveal key={faq.q} delay={i * 0.08}>
                <FaqItem faq={faq} />
              </Reveal>
            ))}
          </div>

          {/* Safety note */}
          <p className="type-body-sm mt-8 rounded-2xl border border-line bg-white px-5 py-4 text-center font-medium">
            {patchTestNote}
          </p>
        </div>
      </div>
    </section>
  );
};

export default ProductInfo;