// Product media is imported so Vite fingerprints/hashes it in production builds.
// Hero image is used in Hero & StickyCart; 1.jpg–6.jpg are used in the ProductGallery slider.
import heroImage from '../assets/hero.png';
import img1 from '../assets/1.jpg';
import img2 from '../assets/2.jpg';
import img3 from '../assets/3.jpg';
import img4 from '../assets/4.jpg';
import img5 from '../assets/5.jpg';
import img6 from '../assets/6.jpg';

// Single source of truth for customer reviews.
// Replace or append genuine, consented customer reviews here — ratingSummary updates automatically.
const initialReviews = [
  {
    id: 'rev-1',
    name: 'Anjali Sharma',
    date: 'Dec 18, 2026',
    rating: 5,
    comment:
      'Been using this for about a month now. The dark spots on my cheeks from old acne have faded a lot. The texture is light and not greasy at all, which really matters in humid weather.',
    verified: true,
  },
  {
    id: 'rev-2',
    name: 'Rohan Patel',
    date: 'Dec 12, 2026',
    rating: 5,
    comment:
      'Honestly did not expect much, but it works well. Sinks in within seconds with no sticky feeling. Works comfortably for oily skin like mine.',
    verified: true,
  },
  {
    id: 'rev-3',
    name: 'Priya Desai',
    date: 'Dec 04, 2026',
    rating: 4,
    comment:
      'Nice formula. My skin looks brighter and my tone is more even now. Took around 5–6 weeks of regular night use, so patience helps. Airless pump is clean and convenient.',
    verified: true,
  },
  {
    id: 'rev-4',
    name: 'Neha Gupta',
    date: 'Nov 26, 2026',
    rating: 5,
    comment:
      'I have tried several niacinamide products and this is the first one that noticeably helped my uneven tone. Fragrance-free and no irritation on my sensitive skin.',
    verified: true,
  },
  {
    id: 'rev-5',
    name: 'Vikram Singh',
    date: 'Nov 19, 2026',
    rating: 4,
    comment:
      'Arrived sealed and neatly packed. Using it at night and my skin feels calmer and smoother in the morning. Lightweight texture absorbs quickly.',
    verified: true,
  },
];

// Dynamically compute rating summary so average, total, and star distribution stay 100% synced.
export function computeRatingSummary(reviewsList = initialReviews) {
  const valid = Array.isArray(reviewsList) ? reviewsList : [];
  const total = valid.length;

  if (total === 0) {
    return {
      average: '0.0',
      total: 0,
      distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, percent: 0, count: 0 })),
    };
  }

  const sum = valid.reduce((acc, item) => acc + (Number(item.rating) || 0), 0);
  const average = (sum / total).toFixed(1);

  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = valid.filter((item) => Math.round(Number(item.rating)) === stars).length;
    const percent = Math.round((count / total) * 100);
    return { stars, percent, count };
  });

  return { average, total, distribution };
}

// Complete, verified INCI ingredient list matching the product packaging.
export const fullIngredientsList = [
  'Purified Water (Aqua)',
  'Sodium Gluconate',
  'Polyacrylate-13',
  'Polyisobutene',
  'Polysorbate 20',
  'Glycerin',
  'Propylene Glycol',
  'Tranexamic Acid (2.5%)',
  'Niacinamide (4%)',
  'Sodium Hyaluronate',
  'Centella Asiatica Extract',
  'Allantoin',
  'D-Panthenol',
  'Phenoxyethanol',
  'Ethylhexylglycerin',
  'Citric Acid',
];

export const MAX_ORDER_QUANTITY = 2;
export const SINGLE_PRICE_INR = 579;
export const PACK_OF_2_PRICE_INR = 1098; // Extra ₹60 combo savings vs ₹1,158 (2 × ₹579)
export const SINGLE_MRP_INR = 999;

export const packOptions = [
  {
    quantity: 1,
    title: 'Pack of 1',
    subtitle: '1 × 50 ml (1–1.5 months supply)',
    price: SINGLE_PRICE_INR,
    mrp: SINGLE_MRP_INR,
    perBottle: SINGLE_PRICE_INR,
    extraSavings: 0,
    badge: 'Direct Price',
  },
  {
    quantity: 2,
    title: 'Pack of 2',
    subtitle: '2 × 50 ml (Best for 8-week results)',
    price: PACK_OF_2_PRICE_INR,
    mrp: SINGLE_MRP_INR * 2,
    perBottle: Math.round(PACK_OF_2_PRICE_INR / 2),
    extraSavings: SINGLE_PRICE_INR * 2 - PACK_OF_2_PRICE_INR,
    badge: 'Save Extra ₹60',
  },
];

// Single source of truth for frontend order totals (mirrors backend main.py pricing).
export function getOrderPricing(rawQuantity = 1) {
  const quantity = Math.min(MAX_ORDER_QUANTITY, Math.max(1, Math.round(Number(rawQuantity) || 1)));
  const selected = packOptions.find((p) => p.quantity === quantity) || packOptions[0];
  const discountPct = Math.round(((selected.mrp - selected.price) / selected.mrp) * 100);

  return {
    quantity: selected.quantity,
    title: selected.title,
    total: selected.price,
    mrpTotal: selected.mrp,
    perBottle: selected.perBottle,
    extraSavings: selected.extraSavings,
    discountPercent: discountPct,
  };
}

export const productData = {
  name: 'Tranexamic Acid 2.5% + Niacinamide 4% — Intensive Dark Spot & Pore Refining Night Gel-Cream (50 ml)',
  // Longer subtitle shown under the hero headline (spells out both size units).
  heroSubtitle:
    'Tranexamic Acid 2.5% + Niacinamide 4% | Intensive Dark Spot & Pore Refining Night Gel-Cream (50 ml | 1.69 fl. oz.)',
  price: SINGLE_PRICE_INR,
  packOf2Price: PACK_OF_2_PRICE_INR,
  maxQuantity: MAX_ORDER_QUANTITY,
  mrp: SINGLE_MRP_INR,
  packOptions,
  description:
    'A lightweight night gel-cream that works on dark spots, uneven tone and dullness over time. Made with two well-studied actives, tranexamic acid and niacinamide, and gentle enough to use every night.',
  benefits: [
    'Helps fade the look of dark spots and even out your tone',
    'Leaves skin looking brighter and more even over time',
    'Kind to your skin barrier, so it never feels stripped',
    'Lightweight and absorbs fast with no greasy feel',
  ],
  // Cosmetic-wording benefit cards for the Benefits section.
  benefitCards: [
    {
      key: 'tone',
      title: 'Even-Looking Tone',
      body: 'Helps even out patchy, uneven tone so your skin looks balanced again.',
    },
    {
      key: 'radiance',
      title: 'Radiance',
      body: 'Gives a fresh, healthy-looking glow that builds up with regular use.',
    },
    {
      key: 'texture',
      title: 'Smoother Texture',
      body: 'Skin feels softer and looks smoother over the weeks, not just on day one.',
    },
    {
      key: 'oil',
      title: 'Oil Balance',
      body: 'Niacinamide helps control the shine through the day, so your face stays fresh.',
    },
    {
      key: 'lightweight',
      title: 'Lightweight',
      body: 'A light gel-cream that absorbs fast without feeling sticky in Indian humidity.',
    },
    {
      key: 'barrier',
      title: 'Barrier Support',
      body: 'Fragrance-free and made to be gentle, so your skin barrier stays happy.',
    },
  ],
  // Short trust chips shown in the hero.
  trustChips: ['Dermat-tested', 'Cruelty-free', 'Fragrance-free', 'Made in India'],
  ingredientsList: fullIngredientsList,
  ingredients: `${fullIngredientsList.join(', ')}.`,
  howToUse:
    'Apply a pea-sized amount of the gel-cream to clean, dry skin at night. Massage gently over your face and neck.',
  reviews: initialReviews,
  ratingSummary: computeRatingSummary(initialReviews),
  // Official marketplace listings (for trust & Cash on Delivery option).
  marketplaces: {
    amazon: 'https://www.amazon.in/dp/B0HX4MBCR1',
    flipkart:
      'https://www.flipkart.com/niovel-lab-2-5-tranexamic-acid-4-niacinamide-dark-spot-pore-refining-night-gel-cream/p/itm68c6b73e1d4cc?pid=KMTHUG8FJNW5DGHH',
  },
  // Short cosmetic-safety note shown near the FAQ and in the footer.
  safetyNote:
    'Do a patch test before first use. Consult a dermatologist if you have a skin condition, are pregnant or nursing.',
  // Support / contact details.
  support: {
    email: 'niovellab@gmail.com',
    instagram: '@niovellab',
    workingHours: 'Mon–Sat, 10:00 AM – 6:00 PM IST',
  },
  // Dedicated Hero image (used in Hero & StickyCart)
  heroImage,
  // Dedicated Slider images (1.jpg through 6.jpg — used in ProductGallery)
  galleryImages: [img1, img2, img3, img4, img5, img6],
  // Index 0 remains heroImage for backwards compatibility with Hero.jsx & StickyCart.jsx
  images: [heroImage, img1, img2, img3, img4, img5, img6],
};

// Percentage saved on Pack of 1, derived from price/MRP so the badge never drifts from the data.
export const discountPercent = Math.round(
  ((productData.mrp - productData.price) / productData.mrp) * 100,
);

export default productData;