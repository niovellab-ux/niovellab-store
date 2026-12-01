// Product media is imported so Vite fingerprints/hashes it in production builds.
import heroImage from '../assets/hero.png';
import img2 from '../assets/2.webp';
import img3 from '../assets/3.webp';
import img4 from '../assets/4.webp';
import img5 from '../assets/5.webp';
import img6 from '../assets/6.webp';
import img7 from '../assets/7.webp';
import productVideo from '../assets/vd.mp4';

export const productData = {
  name: 'Tranexamic Acid 2.5% + Niacinamide 4% — Intensive Dark Spot & Pore Refining Night Gel-Cream (50 ml)',
  // Longer subtitle shown under the hero headline (spells out both size units).
  heroSubtitle:
    'Tranexamic Acid 2.5% + Niacinamide 4% | Intensive Dark Spot & Pore Refining Night Gel-Cream (50 ml | 1.69 fl. oz.)',
  price: 599,
  mrp: 999,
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
  ingredients:
    'Aqua, Niacinamide (4%), Tranexamic Acid (2.5%), Glycerin, Propanediol, Sodium Hyaluronate, Phenoxyethanol, Ethylhexylglycerin.',
  howToUse:
    'Apply a pea-sized amount of the gel-cream to clean, dry skin at night. Massage gently over your face and neck.',
  ratingSummary: {
    average: 4.8,
    total: 124,
    distribution: [
      { stars: 5, percent: 82 },
      { stars: 4, percent: 12 },
      { stars: 3, percent: 4 },
      { stars: 2, percent: 1 },
      { stars: 1, percent: 1 },
    ],
  },
  // ⚠️ PLACEHOLDER REVIEWS — these are illustrative sample copy, NOT real customers.
  // Replace every entry below with genuine, consented customer reviews (and matching
  // ratingSummary numbers) before launch.
  reviews: [
    {
      id: 1,
      name: 'Sarah T.',
      rating: 5,
      comment:
        'I have had these dark spots for years and this is the first thing that actually made a difference. Two months in and my skin looks brighter.',
      date: '2024-02-15',
    },
    {
      id: 2,
      name: 'Priya M.',
      rating: 5,
      comment: "Love the texture. It's so light and sinks in right away. No sticky feeling at all.",
      date: '2024-01-28',
    },
    {
      id: 3,
      name: 'Emily R.',
      rating: 4,
      comment: 'Took a few weeks to see it, but my skin tone does look more even now. Will buy again.',
      date: '2024-01-10',
    },
    {
      id: 4,
      name: 'Ananya S.',
      rating: 5,
      comment: 'My dark spots look lighter and my tone is much more even. Very happy with it.',
      date: '2024-02-02',
    },
    {
      id: 5,
      name: 'Meera K.',
      rating: 4,
      comment: 'Nice glow and no irritation. Takes a few weeks, but it is worth sticking with it.',
      date: '2023-12-19',
    },
    {
      id: 6,
      name: 'Jordan L.',
      rating: 5,
      comment: 'Brightens my skin and leaves it softer. My face just looks healthier now.',
      date: '2023-12-07',
    },
  ],
  // Short cosmetic-safety note shown near the FAQ and in the footer.
  safetyNote:
    'Do a patch test before first use. Consult a dermatologist if you have a skin condition, are pregnant or nursing.',
  // Support / contact details.
  support: {
    email: 'niovellab@gmail.com',
    instagram: '@niovellab',
    workingHours: 'Mon–Sat, 10:00 AM – 6:00 PM IST',
  },
  images: [heroImage, img2, img3, img4, img5, img6, img7, productVideo],
};

// Percentage saved, derived from price/MRP so the badge never drifts from the data.
export const discountPercent = Math.round(
  ((productData.mrp - productData.price) / productData.mrp) * 100,
);

export default productData;
