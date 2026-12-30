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
  <section id="benefits" className="scroll-mt-24 bg-offwhite section-y overflow-x-clip">
    <div className="section-shell">
      
      {/* Header Section */}
      <Reveal className="mx-auto mb-8 md:mb-16 max-w-2xl text-center">
        <p className="type-eyebrow mb-3">
          Key Benefits
        </p>
        <h2 className="type-h2 mb-4 lg:text-5xl">
          What It Does for Your Skin
        </h2>
        <p className="type-body font-medium px-4">
          Gentle enough to use every day. Stick with it for a few weeks and results will differ from
          person to person.
        </p>
      </Reveal>

      {/* 
        Mobile View: Horizontal Swipe Carousel (bleeds to the screen edges)
        Desktop View: 3 Column Grid 
      */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-50px" }}
        className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-8 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 md:grid md:grid-cols-2 md:gap-6 md:pb-0 md:overflow-visible lg:grid-cols-3"
      >
        {productData.benefitCards.map((benefit) => {
          const Icon = iconByKey[benefit.key] ?? Sparkles;
          return (
            <motion.div 
              key={benefit.key} 
              variants={cardVariants}
              className="group relative flex-shrink-0 snap-start w-[85%] sm:w-[320px] md:w-auto h-full rounded-3xl border border-line bg-white p-5 md:p-8 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:border-ink hover:shadow-[0_15px_40px_rgba(0,0,0,0.12)] overflow-hidden"
            >
              {/* Decorative glow that appears behind the card on hover */}
              <div className="absolute -inset-4 rounded-full bg-ink/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <div className="relative z-10">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-mist text-ink transition-colors duration-500 group-hover:bg-ink group-hover:text-white">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="type-h3 mb-2">
                  {benefit.title}
                </h3>
                <p className="type-body-sm font-medium">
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
