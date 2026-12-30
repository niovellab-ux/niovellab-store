import { motion } from 'framer-motion';
import { Truck, BadgeCheck, ShieldCheck, Lock } from 'lucide-react';

// Short labels keep all four assurances on a single line on small phones.
const items = [
  { Icon: Truck, label: 'Free Shipping' },
  { Icon: BadgeCheck, label: 'Best Direct Price' },
  { Icon: ShieldCheck, label: 'Hygienically Sealed' },
  { Icon: Lock, label: '100% Secure Pay' },
];

const TrustStrip = () => (
  <section aria-label="Store assurances" className="border-y border-line bg-white">
    {/* Compact strip: bleed-scrolling one-liner on mobile, 4-up grid from md. */}
    <div className="section-shell section-y-tight">
      <div className="-mx-4 flex items-start justify-between gap-1 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 md:grid md:grid-cols-4 md:gap-y-6">
        {items.map(({ Icon, label }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-20px' }}
            transition={{ duration: 0.4, delay: i * 0.05, ease: 'easeOut' }}
            className="flex min-w-[72px] flex-[1] flex-col items-center gap-1.5 text-center md:min-w-0 md:gap-2"
          >
            <Icon className="h-4 w-4 text-ink md:h-5 md:w-5" aria-hidden="true" />

            <span className="type-badge leading-tight text-muted md:text-[11px] md:tracking-[0.15em]">
              {label}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default TrustStrip;