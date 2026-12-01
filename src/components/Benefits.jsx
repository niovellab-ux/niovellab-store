import { motion } from 'framer-motion';
import { Sparkles, Sun, Feather, Droplet, Wind, ShieldCheck } from 'lucide-react';
import Reveal from './Reveal';
import { productData } from '../data/product';

// Icon per benefit key defined in product.js.
const iconByKey = {
  tone: Sparkles,
  radiance: Sun,
  texture: Feather,
  oil: Droplet,
  lightweight: Wind,
  barrier: ShieldCheck,
};

// Framer motion animation variants (Smooth Stagger Effect)
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.15 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  show: { 
    opacity: 1, 
    y: 0, 
    scale: 1, 
    transition: { type: "spring", stiffness: 250, damping: 25 } 
  },
};

const Benefits = () => (
  // Mobile ma padding (py-16) karyu che jethi upar-niche ochhi jagya rokay
  <section id="benefits" className="scroll-mt-24 bg-[#F7F7F7] px-4 py-16 sm:px-6 md:py-28 lg:px-8 overflow-hidden">
    <div className="mx-auto max-w-7xl">
      
      {/* Header Section */}
      <Reveal className="mx-auto mb-10 md:mb-16 max-w-2xl text-center">
        <p className="mb-3 text-[10px] md:text-xs font-bold uppercase tracking-[0.3em] text-[#71717A]">
          Key Benefits
        </p>
        <h2 className="mb-4 font-serif text-3xl font-bold text-[#111111] md:text-4xl lg:text-5xl">
          What It Does for Your Skin
        </h2>
        <p className="text-sm md:text-base text-[#52525B] font-medium px-4">
          Gentle enough to use every day. Stick with it for a few weeks and results will differ from
          person to person.
        </p>
      </Reveal>

      {/* 
        Mobile View: Horizontal Swipe Carousel (jagya bachavva mate)
        Desktop View: 3 Column Grid 
      */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-50px" }}
        className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-8 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:pb-0 md:overflow-visible scrollbar-hide"
      >
        {productData.benefitCards.map((benefit, i) => {
          const Icon = iconByKey[benefit.key] ?? Sparkles;
          return (
            <motion.div 
              key={benefit.key} 
              variants={cardVariants}
              className="group relative flex-shrink-0 snap-center w-[85%] sm:w-[320px] md:w-auto h-full rounded-3xl border border-[#E4E4E7] bg-white p-6 md:p-8 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:border-[#111111] hover:shadow-[0_15px_40px_rgba(0,0,0,0.12)] overflow-hidden"
            >
              {/* Card no upar no zakkhas glow (Hover par dekhase) */}
              <div className="absolute -inset-4 rounded-full bg-[#111111]/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <div className="relative z-10">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4F4F5] text-[#111111] transition-colors duration-500 group-hover:bg-[#111111] group-hover:text-white">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mb-2 font-serif text-xl font-bold text-[#111111]">
                  {benefit.title}
                </h3>
                <p className="text-xs md:text-sm leading-relaxed text-[#52525B] font-medium">
                  {benefit.body}
                </p>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

    </div>
  </section>
);

export default Benefits;
