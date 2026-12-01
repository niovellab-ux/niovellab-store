import { motion } from 'framer-motion';
import { Truck, Banknote, ShieldCheck, Lock } from 'lucide-react';

// Mobile ma 1 line ma fit karva mate label thoda short karya che
const items = [
  { Icon: Truck, label: 'Free Shipping' },
  { Icon: Banknote, label: 'COD Available' },
  { Icon: ShieldCheck, label: 'Hygienically Sealed' },
  { Icon: Lock, label: 'Secure Pay' },
];

const TrustStrip = () => (
  <section aria-label="Store assurances" className="border-y border-[#E4E4E7] bg-white">
    {/* Mobile ma padding ekdam nanu (py-3) ane 1 line ma badhu (flex justify-between) */}
    <div className="mx-auto flex w-full max-w-7xl items-start justify-between gap-1 overflow-x-auto scrollbar-hide px-3 py-3 md:grid md:grid-cols-4 md:gap-y-6 md:px-8 md:py-6">
      {items.map(({ Icon, label }, i) => (
        <motion.div
          key={label}
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-20px' }}
          transition={{ duration: 0.4, delay: i * 0.05, ease: 'easeOut' }}
          className="flex min-w-[72px] flex-[1] flex-col items-center gap-1.5 text-center md:min-w-0 md:gap-2"
        >
          {/* Icon size nanu karyu che mobile mate */}
          <Icon className="h-4 w-4 md:h-5 md:w-5 text-[#111111]" aria-hidden="true" />
          
          {/* Text size ekdam nanu ane tight karyu che */}
          <span className="text-[8.5px] sm:text-[9px] md:text-[11px] font-extrabold uppercase leading-tight tracking-wider md:tracking-[0.15em] text-[#52525B]">
            {label}
          </span>
        </motion.div>
      ))}
    </div>
  </section>
);

export default TrustStrip;
