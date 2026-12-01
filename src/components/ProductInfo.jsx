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

  return <span ref={ref}>{display}{suffix}</span>;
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
  { q: 'How long before I see results?', a: 'With consistent nightly use, skin feels smoother and more hydrated within 1–2 weeks. You usually start to see dark spots and uneven tone fade around 4 to 8 weeks.' },
  { q: 'Can I use it with other actives?', a: 'Yes, Tranexamic Acid and Niacinamide sit well with most ingredients. Just avoid layering it directly with strong exfoliating acids (like high-strength AHAs/BHAs) or pure Vitamin C in the same night routine, as that can irritate your skin.' },
  { q: 'Is it suitable for sensitive skin?', a: 'Yes. It is fragrance-free and has soothing ingredients like Centella Asiatica Extract, Allantoin and D-Panthenol. Still, do a patch test before your first use.' },
  { q: 'When do I apply it?', a: 'Apply a pea-sized amount onto clean, dry skin, preferably at night. Because it is a hydrating gel-cream, most skin types do not need an extra moisturizer on top.' },
];

const patchTestNote = productData.safetyNote;

// Framer motion animation variants (Smooth Stagger Effect)
const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 250, damping: 25 } },
};

const FaqItem = ({ faq }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 md:px-6 md:py-5 text-left transition-colors hover:bg-[#F4F4F5]"
      >
        <span className="font-serif text-base md:text-lg font-semibold text-[#111111]">{faq.q}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.3 }}>
          <ChevronDown className="h-5 w-5 text-[#111111]" />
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
            <p className="px-5 pb-5 md:px-6 md:pb-6 text-[13px] md:text-sm leading-relaxed text-[#52525B]">{faq.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ProductInfo = () => {
  return (
    <section className="bg-white px-4 py-16 sm:px-6 md:py-24 lg:px-8 overflow-hidden">
      <div className="mx-auto max-w-7xl">
        
        {/* — The Science — */}
        <div id="science" className="scroll-mt-24">
          <Reveal className="mx-auto mb-10 md:mb-14 max-w-2xl text-center">
            <p className="mb-2 md:mb-3 text-[10px] md:text-xs font-bold uppercase tracking-[0.3em] text-[#71717A]">The Science</p>
            <h2 className="mb-3 md:mb-4 font-serif text-3xl font-bold text-[#111111] md:text-4xl lg:text-5xl">
              Actives That Get Along
            </h2>
            <p className="text-[13px] md:text-base text-[#52525B] font-medium px-4">
              Two well-known actives, paired at strengths your skin can actually handle.
            </p>
          </Reveal>

          {/* Horizontal Swipe for Mobile */}
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-6 md:grid md:grid-cols-2 md:gap-6 md:pb-0 md:overflow-visible scrollbar-hide">
            {ingredients.map((ing, i) => {
              const Icon = ing.icon;
              return (
                <motion.div
                  key={ing.name}
                  variants={cardVariants}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: "-50px" }}
                  custom={i}
                  className="relative flex-shrink-0 snap-center w-[85%] sm:w-[320px] md:w-auto rounded-[2rem] border border-[#E4E4E7] bg-white p-6 md:p-8 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:border-[#111111] hover:shadow-xl"
                >
                  <div className="mb-5 flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4F4F5] text-[#111111]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="font-serif text-3xl md:text-4xl font-bold text-[#111111]">
                      <CountUp value={ing.percent} decimals={ing.decimals} />
                    </span>
                  </div>
                  <h3 className="mb-1 font-serif text-xl md:text-2xl font-bold text-[#111111]">{ing.name}</h3>
                  <p className="mb-3 text-[9px] md:text-[11px] font-bold uppercase tracking-widest text-[#71717A]">
                    {ing.tagline}
                  </p>
                  <p className="mb-5 text-xs md:text-sm leading-relaxed text-[#52525B] font-medium">{ing.body}</p>
                  <div className="flex flex-wrap gap-2 border-t border-[#E4E4E7] pt-4">
                    {ing.labels.map((label) => (
                      <span key={label} className="rounded-full bg-[#F4F4F5] px-3 py-1 text-[9px] md:text-[10px] font-bold uppercase tracking-wider text-[#111111]">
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
            <div className="rounded-[2rem] bg-[#111111] p-6 md:p-8 text-center text-white shadow-lg border border-[#111111]">
              <h3 className="mb-2 md:mb-3 font-serif text-xl md:text-2xl font-bold">Why together?</h3>
              <p className="mx-auto max-w-2xl text-[13px] md:text-sm leading-relaxed text-white/80">
                Tranexamic Acid (2.5%) goes after stubborn dark spots and pigmentation, while Niacinamide
                (4%) smooths pore appearance and evens out your tone. With Centella Asiatica, Hyaluronic
                Acid and D-Panthenol added in, this night gel-cream brightens while it soothes and
                hydrates your skin overnight.
              </p>
            </div>
          </Reveal>
        </div>

        {/* — How to Use — */}
        <div id="how-to-use" className="mt-16 md:mt-24 scroll-mt-24 border-t border-[#E4E4E7] pt-16 md:pt-20">
          <Reveal className="mx-auto mb-10 max-w-2xl text-center">
            <p className="mb-2 text-[10px] md:text-xs font-bold uppercase tracking-[0.3em] text-[#71717A]">How to Use</p>
            <h2 className="font-serif text-3xl font-bold text-[#111111] md:text-4xl lg:text-5xl">Four Simple Steps</h2>
          </Reveal>

          {/* Mobile horizontal swipe instead of vertical list */}
          <div className="relative">
            {/* Desktop horizontal line */}
            <div className="absolute left-0 right-0 top-6 hidden h-px bg-[#E4E4E7] md:block" />
            <motion.div
              className="absolute left-0 right-0 top-6 hidden h-px bg-[#111111] md:block"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 1.4, ease: 'easeOut' }}
              style={{ transformOrigin: 'left center' }}
            />

            <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-6 md:flex-row md:gap-6 md:pb-0 scrollbar-hide">
              {howToUseSteps.map((step, i) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.title}
                    variants={cardVariants}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true }}
                    custom={i}
                    className="relative z-10 flex-shrink-0 snap-center w-[75%] sm:w-[250px] md:w-auto md:flex-1 flex flex-col items-center text-center bg-white md:bg-transparent rounded-2xl md:rounded-none p-5 md:p-0 shadow-sm md:shadow-none border border-[#E4E4E7] md:border-none"
                  >
                    <div className="mb-4 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl md:rounded-full border border-[#E4E4E7] bg-[#F4F4F5] text-[#111111]">
                      <Icon className="h-5 w-5 text-[#111111]" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-serif text-lg font-bold text-[#111111]">{step.title}</h3>
                      <p className="text-[13px] md:text-sm leading-relaxed text-[#52525B] font-medium">{step.body}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>

        {/* — Results Timeline — */}
        <div className="mt-16 md:mt-24 border-t border-[#E4E4E7] pt-16 md:pt-20">
          <Reveal className="mx-auto mb-10 max-w-2xl text-center">
            <p className="mb-2 text-[10px] md:text-xs font-bold uppercase tracking-[0.3em] text-[#71717A]">Results Timeline</p>
            <h2 className="font-serif text-3xl font-bold text-[#111111] md:text-4xl lg:text-5xl">What to Expect</h2>
          </Reveal>

          {/* Horizontal Swipe Carousel */}
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-6 md:grid md:grid-cols-3 md:gap-6 md:pb-0 scrollbar-hide">
            {resultsTimeline.map((r, i) => (
              <motion.div
                key={r.week}
                variants={cardVariants}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-50px" }}
                custom={i}
                className="flex-shrink-0 snap-center w-[80%] sm:w-[280px] md:w-auto rounded-3xl border border-[#E4E4E7] bg-white p-6 md:p-8 text-center shadow-sm"
              >
                <span className="mb-4 inline-block rounded-full bg-[#F4F4F5] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#111111]">
                  {r.week}
                </span>
                <h3 className="mb-2 font-serif text-xl md:text-2xl font-bold text-[#111111]">{r.title}</h3>
                <p className="text-[13px] md:text-sm text-[#52525B] font-medium">{r.body}</p>
              </motion.div>
            ))}
          </div>
          <p className="mt-4 md:mt-6 text-center text-[10px] md:text-xs font-bold uppercase tracking-widest text-[#71717A]">
            * Results vary from person to person.
          </p>
        </div>

        {/* — FAQ — */}
        <div id="faq" className="mx-auto mt-16 md:mt-24 max-w-3xl scroll-mt-24 border-t border-[#E4E4E7] pt-16 md:pt-20">
          <Reveal className="mb-10 text-center">
            <p className="mb-2 text-[10px] md:text-xs font-bold uppercase tracking-[0.3em] text-[#71717A]">FAQ</p>
            <h2 className="font-serif text-3xl font-bold text-[#111111] md:text-4xl lg:text-5xl">Common Questions</h2>
          </Reveal>

          <div className="space-y-3 md:space-y-4">
            {faqs.map((faq, i) => (
              <Reveal key={faq.q} delay={i * 0.08}>
                <FaqItem faq={faq} />
              </Reveal>
            ))}
          </div>

          {/* Safety note */}
          <p className="mt-8 rounded-2xl border border-[#E4E4E7] bg-white px-5 py-4 text-center text-[11px] md:text-xs leading-relaxed text-[#52525B] font-medium">
            {patchTestNote}
          </p>
        </div>
      </div>
    </section>
  );
};

export default ProductInfo;
