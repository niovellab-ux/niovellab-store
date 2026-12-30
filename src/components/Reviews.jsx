import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Check, X, Edit3 } from 'lucide-react';
import Reveal from './Reveal';
import { productData, computeRatingSummary } from '../data/product';

const STORAGE_KEY = 'niovel_user_reviews_v2';

const getSafeStoredUser = () => {
  try {
    const raw = localStorage.getItem('niovel_user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.name && parsed.email) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

const ReviewCard = ({ rev }) => (
  <div className="card-shell w-[280px] shrink-0 snap-start shadow-sm transition-all hover:shadow-md sm:w-[300px] md:w-[360px]">
    <div className="mb-4 flex items-center gap-3">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-mist font-serif text-lg font-bold text-ink">
        {(rev.name || 'N').charAt(0).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold leading-tight text-ink">{rev.name}</p>
        <p className="type-meta font-medium">{rev.date}</p>
      </div>
      {rev.verified !== false && (
        <span className="type-badge ml-auto flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-mist px-2 py-1 text-ink">
          <Check className="h-3 w-3 text-ink" />
          Verified
        </span>
      )}
    </div>

    <div className="mb-3 flex gap-1" aria-label={`Rated ${rev.rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < rev.rating ? 'fill-ink text-ink' : 'fill-line text-line'}`}
        />
      ))}
    </div>

    <p className="type-body-sm italic">&ldquo;{rev.comment}&rdquo;</p>
  </div>
);

const Reviews = () => {
  const [reviews, setReviews] = useState(productData.reviews);
  const [paused, setPaused] = useState(false);
  const trackRef = useRef(null);

  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [newReview, setNewReview] = useState({ name: '', rating: 5, comment: '' });
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    try {
      const savedReviews = localStorage.getItem(STORAGE_KEY);
      if (savedReviews) {
        const parsed = JSON.parse(savedReviews);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setReviews(parsed);
        }
      }
    } catch {
      // Fall back cleanly to productData.reviews
    }
  }, []);

  const ratingSummary = useMemo(() => computeRatingSummary(reviews), [reviews]);

  useEffect(() => {
    if (paused || isReviewModalOpen || window.innerWidth < 768) return;
    const id = setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 1) {
        el.scrollLeft = 0;
      } else {
        el.scrollLeft += 1;
      }
    }, 40);
    return () => clearInterval(id);
  }, [paused, isReviewModalOpen]);

  const handleWriteReviewClick = () => {
    setNotice('');
    const parsedUser = getSafeStoredUser();

    if (!parsedUser) {
      setNotice('Please sign in from the top menu first to write a review.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const hasPurchased = localStorage.getItem('has_purchased') === 'true';
    if (!hasPurchased) {
      setNotice('Reviews are open to verified buyers after placing an order.');
      return;
    }

    setNewReview((prev) => ({ ...prev, name: parsedUser.name }));
    setFormError('');
    setIsReviewModalOpen(true);
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!newReview.name.trim() || !newReview.comment.trim()) {
      setFormError('Please fill in all fields.');
      return;
    }

    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const newRevObj = {
      id: `rev-${Date.now()}`,
      name: newReview.name.trim(),
      date: today,
      rating: newReview.rating,
      comment: newReview.comment.trim(),
      verified: true,
    };

    const updatedReviews = [newRevObj, ...reviews];
    setReviews(updatedReviews);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedReviews));
    } catch {
      // Ignore storage quota errors
    }

    setNewReview({ name: '', rating: 5, comment: '' });
    setFormError('');
    setIsReviewModalOpen(false);
  };

  return (
    <section id="reviews" className="scroll-mt-24 overflow-x-clip bg-white section-y">
      <div className="section-shell">
        <Reveal className="mb-8 flex flex-col items-center text-center md:mb-14">
          <p className="type-eyebrow mb-2 md:mb-3">Real Experiences</p>
          <h2 className="type-h2 lg:text-5xl">Customer Love</h2>

          <button
            type="button"
            onClick={handleWriteReviewClick}
            className="btn btn-outline mt-6"
          >
            <Edit3 className="h-3.5 w-3.5" /> Write a Review
          </button>

          {notice && (
            <p className="mt-3 rounded-lg bg-mist px-3 py-2 text-xs font-medium text-ink">
              {notice}
            </p>
          )}
        </Reveal>

        {/* Rating summary — synced directly with reviews */}
        <div className="card-shell mb-8 grid items-center gap-4 shadow-sm md:mb-16 md:grid-cols-2 md:gap-10">
          <Reveal className="flex flex-col items-center text-center md:items-start md:text-left">
            <div className="font-serif text-5xl font-bold text-ink md:text-6xl">
              {ratingSummary.average}
            </div>
            <div className="my-3 flex justify-center gap-1.5 text-ink">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-6 w-6 fill-ink text-ink" />
              ))}
            </div>
            <p className="type-body font-medium">
              Based on {ratingSummary.total} verified {ratingSummary.total === 1 ? 'review' : 'reviews'}
            </p>
          </Reveal>

          <Reveal delay={0.1} className="space-y-2.5 md:space-y-3">
            {ratingSummary.distribution.map((row) => (
              <div key={row.stars} className="flex items-center gap-2 sm:gap-3">
                <span className="w-3.5 shrink-0 text-xs font-bold text-ink sm:w-4">
                  {row.stars}
                </span>
                <Star className="h-3.5 w-3.5 shrink-0 fill-ink text-ink" />
                <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-mist">
                  <motion.div
                    className="h-full rounded-full bg-ink"
                    initial={{ width: 0 }}
                    whileInView={{ width: `${row.percent}%` }}
                    viewport={{ once: true, margin: '-80px' }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                  />
                </div>
                <span className="w-9 shrink-0 text-right text-[11px] font-bold text-subtle sm:w-10">
                  {row.percent}%
                </span>
              </div>
            ))}
          </Reveal>
        </div>

        {/* Auto-scrolling carousel / Swipeable — bleeds to screen edges on mobile */}
        <div
          className="-mx-4 snap-x snap-mandatory overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          <div ref={trackRef} className="flex gap-4 pb-6 md:gap-6">
            {reviews.map((rev) => (
              <ReviewCard key={rev.id} rev={rev} />
            ))}
          </div>
        </div>
      </div>

      {/* Write a Review Modal */}
      <AnimatePresence>
        {isReviewModalOpen && (
          <div
            className="modal-backdrop items-center justify-center p-4"
            onClick={() => setIsReviewModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="modal-panel relative max-w-md p-6 shadow-xl sm:p-8"
            >
              <button
                type="button"
                aria-label="Close review modal"
                onClick={() => setIsReviewModalOpen(false)}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-mist text-ink transition-colors hover:bg-ink hover:text-white sm:right-5 sm:top-5"
              >
                <X className="h-4 w-4" />
              </button>

              <h3 className="mb-2 font-serif text-2xl font-bold text-ink">Write a Review</h3>
              <p className="type-body mb-6 font-medium">Share your experience with Niovel Lab.</p>

              <form onSubmit={handleReviewSubmit} className="space-y-5">
                <div>
                  <label className="field-label">Your Name</label>
                  <input
                    type="text"
                    value={newReview.name}
                    readOnly
                    className="w-full cursor-not-allowed rounded-xl border border-line bg-mist px-4 py-3 text-sm text-muted focus:outline-none"
                    title="Name is securely fetched from your verified account"
                  />
                </div>

                <div>
                  <label className="field-label">Rating</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} stars`}
                        onClick={() => setNewReview({ ...newReview, rating: star })}
                        className="focus:outline-none"
                      >
                        <Star
                          className={`h-8 w-8 transition-colors ${
                            newReview.rating >= star
                              ? 'fill-ink text-ink'
                              : 'fill-line text-line'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="field-label">Your Review</label>
                  <textarea
                    rows="3"
                    value={newReview.comment}
                    onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                    placeholder="Tell us what you loved about it..."
                    className="field bg-offwhite"
                  />
                </div>

                {formError && <p className="text-xs font-medium text-red-500">{formError}</p>}

                <button type="submit" className="btn btn-primary btn-block">
                  Submit Review
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default Reviews;