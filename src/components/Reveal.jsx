import { motion } from 'framer-motion';

// Reusable scroll-reveal wrapper: fades in and rises 24px, once, on entering the viewport.
// `delay` (seconds) enables staggering between siblings.
const Reveal = ({ children, className, delay = 0 }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-80px' }}
    transition={{ duration: 0.6, delay, ease: 'easeOut' }}
  >
    {children}
  </motion.div>
);

export default Reveal;