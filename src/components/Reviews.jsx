import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Check, X, Edit3 } from 'lucide-react';
import Reveal from './Reveal';

// Initial Dummy Data (Indian Names, No 1-star)
const initialReviews = [
  { id: '1', name: 'Anjali Sharma', date: 'Oct 15, 2026', rating: 5, comment: 'Been using this for about a month now. The dark spots on my cheeks from old acne have faded a lot. The texture is light and not greasy at all, which actually matters in Chennai humidity.' },
  { id: '2', name: 'Rohan Patel', date: 'Oct 10, 2026', rating: 5, comment: 'Honestly did not expect much, but it works. Sinks in within seconds, no sticky feeling. Good for oily skin like mine.' },
  { id: '3', name: 'Priya Desai', date: 'Sep 28, 2026', rating: 4, comment: 'Nice product. My skin looks brighter and my tone is more even now. Took a good 6 weeks though, so you have to be patient. Jar is simple and neat.' },
  { id: '4', name: 'Neha Gupta', date: 'Sep 15, 2026', rating: 5, comment: 'I have tried so many niacinamide serums and this is the first one that actually did something for my uneven tone. No irritation on my sensitive skin either.' },
  { id: '5', name: 'Vikram Singh', date: 'Sep 02, 2026', rating: 4, comment: 'Arrived with the seal intact and the packaging felt premium. Using it at night and my skin barrier feels calmer. Wish the bottle was a little bigger.' },
];

const ratingSummary = {
  average: 4.8,
  total: 124,
  distribution: [
    { stars: 5, percent: 85 },
    { stars: 4, percent: 12 },
    { stars: 3, percent: 3 },
    { stars: 2, percent: 0 },
    { stars: 1, percent: 0 },
  ],
};

const ReviewCard = ({ rev }) => (
  <div className="w-[85%] sm:w-[300px] shrink-0 snap-center rounded-[2rem] border border-[#E4E4E7] bg-white p-6 shadow-sm md:w-[360px] md:snap-start transition-all hover:shadow-md">
    <div className="mb-4 flex items-center gap-3">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4F4F5] font-serif text-lg font-bold text-[#111111]">
        {rev.name.charAt(0)}
      </div>
      <div>
        <p className="font-semibold text-[#111111]">{rev.name}</p>
        <p className="text-[11px] text-[#71717A] font-medium">{rev.date}</p>
      </div>
      <span className="ml-auto flex items-center gap-1 rounded-full bg-[#F4F4F5] px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-[#111111]">
        <Check className="h-3 w-3 text-[#111111]" />
        Verified
      </span>
    </div>

    <div className="mb-3 flex gap-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < rev.rating ? 'fill-[#111111] text-[#111111]' : 'fill-[#E4E4E7] text-[#E4E4E7]'}`}
        />
      ))}
    </div>

    <p className="text-sm italic leading-relaxed text-[#52525B]">"{rev.comment}"</p>
  </div>
);

const Reviews = () => {
  const [reviews, setReviews] = useState(initialReviews);
  const [paused, setPaused] = useState(false);
  const trackRef = useRef(null);

  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [newReview, setNewReview] = useState({ name: '', rating: 5, comment: '' });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const savedReviews = localStorage.getItem('niovel_user_reviews');
    if (savedReviews) {
      try {
        setReviews(JSON.parse(savedReviews));
      } catch (e) {
        console.error("Failed to parse reviews", e);
      }
    }
  }, []);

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

  // Navu Logic: Purchase verification check!
  const handleWriteReviewClick = () => {
    const savedUser = localStorage.getItem('niovel_user');
    
    // Check 1: User login che ke nahi?
    if (!savedUser) {
      alert("Please Sign In from the top menu first to write a review!");
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Check 2: User e kharekhar order karyo che ke nahi?
    const hasPurchased = localStorage.getItem('has_purchased');
    if (!hasPurchased) {
      alert("You can only write a review after purchasing the product. Become a Verified Buyer first!");
      return;
    }

    // Jo banne sachu hoy to j Modal khulse
    const parsedUser = JSON.parse(savedUser);
    setNewReview(prev => ({ ...prev, name: parsedUser.name })); // Auto-fill name
    setIsReviewModalOpen(true);
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!newReview.name.trim() || !newReview.comment.trim()) {
      setFormError('Please fill in all fields.');
      return;
    }

    const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const newRevObj = {
      id: Date.now().toString(),
      name: newReview.name,
      date: today,
      rating: newReview.rating,
      comment: newReview.comment
    };

    const updatedReviews = [newRevObj, ...reviews];
    setReviews(updatedReviews);
    localStorage.setItem('niovel_user_reviews', JSON.stringify(updatedReviews));
    
    setNewReview({ name: '', rating: 5, comment: '' });
    setFormError('');
    setIsReviewModalOpen(false);
  };

  return (
    <section id="reviews" className="scroll-mt-24 bg-white px-4 py-16 sm:px-6 md:py-28 lg:px-8 overflow-hidden">
      <div className="mx-auto max-w-7xl">
        <Reveal className="mb-10 md:mb-14 text-center flex flex-col items-center">
          <p className="mb-2 md:mb-3 text-[10px] md:text-xs font-bold uppercase tracking-[0.3em] text-[#71717A]">Real Experiences</p>
          <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold text-[#111111]">Customer Love</h2>
          
          <button 
            onClick={handleWriteReviewClick}
            className="mt-6 flex items-center gap-2 rounded-full border border-[#111111] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
          >
            <Edit3 className="h-3.5 w-3.5" /> Write a Review
          </button>
        </Reveal>

        {/* Rating summary */}
        <div className="mb-12 md:mb-16 grid items-center gap-8 md:gap-10 md:grid-cols-2 bg-white rounded-[2rem] p-8 border border-[#E4E4E7] shadow-sm">
          <Reveal className="text-center md:text-left flex flex-col items-center md:items-start">
            <div className="font-serif text-5xl md:text-6xl font-bold text-[#111111]">{ratingSummary.average}</div>
            <div className="my-3 flex justify-center gap-1.5 text-[#111111]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-6 w-6 fill-[#111111] text-[#111111]" />
              ))}
            </div>
            <p className="text-[13px] md:text-sm font-medium text-[#52525B]">Based on {ratingSummary.total + (reviews.length - initialReviews.length)} verified reviews</p>
          </Reveal>

          <Reveal delay={0.1} className="space-y-3">
            {ratingSummary.distribution.map((row) => (
              <div key={row.stars} className="flex items-center gap-3">
                <span className="w-4 text-xs font-bold text-[#111111]">{row.stars}</span>
                <Star className="h-3.5 w-3.5 fill-[#111111] text-[#111111]" />
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F4F4F5]">
                  <motion.div
                    className="h-full rounded-full bg-[#111111]"
                    initial={{ width: 0 }}
                    whileInView={{ width: `${row.percent}%` }}
                    viewport={{ once: true, margin: '-80px' }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                  />
                </div>
                <span className="w-10 text-right text-[11px] font-bold text-[#71717A]">{row.percent}%</span>
              </div>
            ))}
          </Reveal>
        </div>

        {/* Auto-scrolling carousel / Swipeable */}
        <div
          className="overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          <div ref={trackRef} className="flex gap-4 md:gap-6 pb-6">
            {reviews.map((rev) => (
              <ReviewCard key={rev.id} rev={rev} />
            ))}
          </div>
        </div>
      </div>

      {/* Write a Review Modal */}
      <AnimatePresence>
        {isReviewModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className="relative w-full max-w-md rounded-[2rem] bg-white p-8 shadow-xl border border-[#E4E4E7]"
            >
              <button
                onClick={() => setIsReviewModalOpen(false)}
                className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F4F5] text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
              
              <h3 className="font-serif text-2xl font-bold text-[#111111] mb-2">Write a Review</h3>
              <p className="text-[13px] text-[#52525B] mb-6 font-medium">Share your experience with Niovel Lab.</p>

              <form onSubmit={handleReviewSubmit} className="space-y-5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5">Your Name</label>
                  <input 
                    type="text" 
                    value={newReview.name}
                    readOnly
                    className="w-full rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] px-4 py-3 text-sm text-[#52525B] focus:outline-none cursor-not-allowed"
                    title="Name is securely fetched from your verified account"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5">Rating</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewReview({...newReview, rating: star})}
                        className="focus:outline-none"
                      >
                        <Star className={`h-8 w-8 transition-colors ${newReview.rating >= star ? 'fill-[#111111] text-[#111111]' : 'fill-[#E4E4E7] text-[#E4E4E7]'}`} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5">Your Review</label>
                  <textarea 
                    rows="3"
                    value={newReview.comment}
                    onChange={(e) => setNewReview({...newReview, comment: e.target.value})}
                    placeholder="Tell us what you loved about it..."
                    className="w-full rounded-xl border border-[#E4E4E7] bg-[#F7F7F7] px-4 py-3 text-sm focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                  />
                </div>

                {formError && <p className="text-xs text-red-500 font-medium">{formError}</p>}

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#111111] py-4 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#27272A]"
                >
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
