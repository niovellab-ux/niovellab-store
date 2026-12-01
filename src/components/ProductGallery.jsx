import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, ChevronLeft, ChevronRight } from 'lucide-react';
import { productData } from '../data/product';

// Build the gallery straight from the real product media (hero + 2–7 webp + video).
// The video is identified by its .mp4 extension; its poster/thumbnail reuses the hero shot.
const heroImage = productData.images[0];
const mediaData = productData.images.map((src, index) => {
  const isVideo = src.endsWith('.mp4');
  return {
    id: index,
    type: isVideo ? 'video' : 'image',
    src,
    thumb: isVideo ? heroImage : src,
  };
});

const ProductGallery = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  // Auto-play the gallery slowly
  useEffect(() => {
    if (isHovered) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % mediaData.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isHovered]);

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % mediaData.length);
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? mediaData.length - 1 : prev - 1));
  };

  return (
    <section className="w-full bg-white py-16 overflow-hidden">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        
        {/* Modern Minimal Header */}
        <div className="mb-10 text-center flex flex-col items-center">
          <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#71717A] mb-3">
            Pure Formulation
          </span>
          <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold text-[#111111] tracking-tight">
            The Texture & Results
          </h2>
        </div>

        {/* Cinematic Main View */}
        <div 
          className="relative w-full aspect-[4/5] sm:aspect-square md:aspect-[16/10] rounded-[2rem] md:rounded-[3rem] overflow-hidden shadow-2xl bg-[#F4F4F5] group"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Main Image/Video with Crossfade Animation */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeIndex}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} // Apple-like spring easing
              className="absolute inset-0 bg-[#F4F4F5]"
            >
              {mediaData[activeIndex].type === 'video' ? (
                <video
                  src={mediaData[activeIndex].src}
                  poster={heroImage}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  className="h-full w-full object-cover"
                />
              ) : (
                <img
                  src={mediaData[activeIndex].src}
                  alt={`Niovel Lab Intensive Dark Spot Gel-Cream — product view ${activeIndex + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Elegant Overlay Gradient for better contrast at bottom */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

          {/* Navigation Arrows (Desktop Hover) */}
          <button 
            onClick={handlePrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-black/30 backdrop-blur-md border border-white/40 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black/60 hover:scale-110 hidden md:flex z-10"
          >
            <ChevronLeft className="h-6 w-6 ml-1" />
          </button>
          
          <button 
            onClick={handleNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-black/30 backdrop-blur-md border border-white/40 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black/60 hover:scale-110 hidden md:flex z-10"
          >
            <ChevronRight className="h-6 w-6 mr-1" />
          </button>

          {/* Floating Glassmorphism Thumbnail Dock */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 w-full max-w-[90%] md:max-w-max">
            <div className="flex items-center gap-2 p-2 bg-white/80 backdrop-blur-xl border border-white/60 rounded-full shadow-[0_10px_40px_rgba(0,0,0,0.12)] overflow-x-auto scrollbar-hide">
              {mediaData.map((item, index) => {
                const isActive = activeIndex === index;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveIndex(index)}
                    className={`relative flex-shrink-0 h-12 w-12 md:h-14 md:w-14 rounded-full overflow-hidden transition-all duration-300 ${
                      isActive 
                        ? 'ring-2 ring-[#111111] ring-offset-2 ring-offset-transparent scale-100 shadow-md' 
                        : 'opacity-60 hover:opacity-100 hover:scale-105 scale-90'
                    }`}
                  >
                    <img
                      src={item.thumb}
                      alt={
                        item.type === 'video'
                          ? 'Niovel Lab Intensive Dark Spot Gel-Cream — product video'
                          : `Niovel Lab Intensive Dark Spot Gel-Cream — gallery image ${index + 1}`
                      }
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    {item.type === 'video' && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/70 bg-black/80">
                          <Play className="h-2.5 w-2.5 fill-white text-white" />
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default ProductGallery;
