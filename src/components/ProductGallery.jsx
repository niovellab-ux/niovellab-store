import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Volume2, VolumeX, ChevronLeft, ChevronRight } from 'lucide-react';
import { productData } from '../data/product';

// Use the dedicated slider images (1.jpg to 6.jpg) so hero.png stays exclusive to the Hero section.
const heroPoster = productData.heroImage || productData.images?.[0];
const sliderSource =
  Array.isArray(productData.galleryImages) && productData.galleryImages.length > 0
    ? productData.galleryImages
    : (productData.images || []).slice(1);

const mediaData = sliderSource.map((src, index) => {
  const isVideo = typeof src === 'string' && src.toLowerCase().endsWith('.mp4');
  return {
    id: index,
    type: isVideo ? 'video' : 'image',
    src,
    thumb: isVideo ? heroPoster : src,
  };
});

const SWIPE_THRESHOLD_PX = 45;

const ProductGallery = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const videoRef = useRef(null);
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  const totalSlides = mediaData.length;
  const currentMedia = mediaData[activeIndex] || mediaData[0];
  const isVideoSlide = currentMedia?.type === 'video';

  const handleNext = useCallback(() => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const handlePrev = useCallback(() => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev === 0 ? totalSlides - 1 : prev - 1));
  }, [totalSlides]);

  // Auto-advance images slowly; pause when user hovers/touches or watches a video slide
  useEffect(() => {
    if (isPaused || isVideoSlide || totalSlides <= 1) return undefined;
    const timer = setInterval(handleNext, 5000);
    return () => clearInterval(timer);
  }, [isPaused, isVideoSlide, totalSlides, handleNext]);

  // Reset video playback state whenever switching onto a video slide
  useEffect(() => {
    if (isVideoSlide) {
      setIsVideoPlaying(true);
    }
  }, [isVideoSlide]);

  if (!currentMedia) return null;

  const toggleVideoPlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setIsVideoPlaying(true);
    } else {
      vid.pause();
      setIsVideoPlaying(false);
    }
  };

  const toggleVideoMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  // Mobile swipe handlers
  const handleTouchStart = (e) => {
    setIsPaused(true);
    touchEndX.current = null;
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current !== null && touchEndX.current !== null) {
      const distance = touchStartX.current - touchEndX.current;
      if (distance > SWIPE_THRESHOLD_PX) {
        handleNext();
      } else if (distance < -SWIPE_THRESHOLD_PX) {
        handlePrev();
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
    setIsPaused(false);
  };

  return (
    <section className="section-y w-full overflow-x-clip bg-white" aria-label="Product gallery">
      <div className="section-shell max-w-3xl">
        {/* Modern Minimal Header */}
        <div className="mb-6 flex flex-col items-center text-center sm:mb-10">
          <span className="type-eyebrow mb-2 sm:mb-3">Pure Formulation</span>
          <h2 className="type-h2 lg:text-5xl">The Texture &amp; Results</h2>
        </div>

        {/* 1:1 Square Frame — matches square product infographics with zero cropping on mobile & desktop */}
        <div className="mx-auto w-full max-w-[540px] md:max-w-[620px]">
          <div
            className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-line bg-white shadow-[0_14px_40px_rgba(0,0,0,0.08)] sm:rounded-3xl"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {/* Slide Counter Badge */}
            <div className="pointer-events-none absolute right-3 top-3 z-20 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white backdrop-blur-md sm:right-4 sm:top-4">
              {activeIndex + 1} / {totalSlides}
            </div>

            {/* Main 1:1 Image/Video — object-contain guarantees zero text or edge clipping */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 flex items-center justify-center bg-white"
              >
                {isVideoSlide ? (
                  <div className="relative h-full w-full">
                    <video
                      ref={videoRef}
                      src={currentMedia.src}
                      poster={heroPoster}
                      autoPlay
                      loop
                      muted={isMuted}
                      playsInline
                      onPlay={() => setIsVideoPlaying(true)}
                      onPause={() => setIsVideoPlaying(false)}
                      onClick={toggleVideoPlay}
                      className="h-full w-full cursor-pointer object-contain bg-white"
                    />

                    {/* Clean Video Play/Pause & Mute Controls */}
                    <div className="absolute left-3 top-3 z-20 flex items-center gap-2 sm:left-4 sm:top-4">
                      <button
                        type="button"
                        onClick={toggleVideoPlay}
                        aria-label={isVideoPlaying ? 'Pause product video' : 'Play product video'}
                        className="flex h-9 items-center gap-1.5 rounded-full border border-white/40 bg-black/65 px-3 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/85"
                      >
                        {isVideoPlaying ? (
                          <>
                            <Pause className="h-3.5 w-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5 fill-white" /> Play
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={toggleVideoMute}
                        aria-label={isMuted ? 'Unmute product video' : 'Mute product video'}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-black/65 text-white backdrop-blur-md transition hover:bg-black/85"
                      >
                        {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                ) : (
                  <img
                    src={currentMedia.src}
                    alt={`Niovel Lab Intensive Dark Spot Gel-Cream — product view ${activeIndex + 1}`}
                    loading={activeIndex === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                )}
              </motion.div>
            </AnimatePresence>

            {/* Navigation Arrows */}
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous product media"
              className="absolute left-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/85 text-ink shadow-md backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-ink hover:text-white sm:left-3.5 sm:h-10 sm:w-10"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next product media"
              className="absolute right-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/85 text-ink shadow-md backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-ink hover:text-white sm:right-3.5 sm:h-10 sm:w-10"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Clean Thumbnail Strip BELOW the square image so zero infographic text is ever covered */}
          <div className="mt-4 flex justify-center sm:mt-5">
            <div
              role="tablist"
              aria-label="Product gallery thumbnails"
              className="flex max-w-full items-center gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2.5"
            >
              {mediaData.map((item, index) => {
                const isActive = activeIndex === index;
                const label =
                  item.type === 'video'
                    ? 'Show product video'
                    : `Show product image ${index + 1} of ${totalSlides}`;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-label={label}
                    aria-selected={isActive}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => setActiveIndex(index)}
                    className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border bg-white p-0.5 transition-all sm:h-16 sm:w-16 ${
                      isActive
                        ? 'border-ink opacity-100 shadow-md ring-2 ring-ink ring-offset-1'
                        : 'border-line opacity-65 hover:border-ink/50 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={item.thumb}
                      alt={
                        item.type === 'video'
                          ? 'Niovel Lab Intensive Dark Spot Gel-Cream — product video thumbnail'
                          : `Niovel Lab Intensive Dark Spot Gel-Cream — gallery thumbnail ${index + 1}`
                      }
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full rounded-lg object-contain"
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