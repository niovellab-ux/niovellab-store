// Single source of truth for Niovel Lab business info and Razorpay-compliant legal policies.
// If Razorpay ever asks for your full street address from GST/Udyam, update `location` below once —
// it automatically updates Footer, Contact, and all Policy Pages.

export const businessInfo = {
  tradeName: 'Niovel Lab',
  location: 'Surat, Gujarat, India',
  email: 'niovellab@gmail.com',
  instagram: '@niovellab',
  instagramUrl: 'https://instagram.com/niovellab',
  workingHours: 'Mon–Sat, 10:00 AM – 6:00 PM IST',
  website: 'https://www.niovellab.com',
  lastUpdated: 'December 30, 2026',
};

export const policyPages = [
  {
    key: 'privacy',
    path: '/privacy-policy',
    aliases: ['/privacy'],
    label: 'Privacy Policy',
    title: 'Privacy Policy',
    intro:
      'Niovel Lab respects your privacy and is committed to protecting the personal details you share while shopping on niovellab.com.',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'We collect only the details necessary to process, ship, and support your order — including your full name, email address, 10-digit mobile number, and verified delivery address (House/Flat No., Street/Area, City, State, and 6-digit Pincode).',
      },
      {
        heading: '2. Payment Security',
        body: 'All online payments on niovellab.com are processed securely via Razorpay (UPI, Cards, NetBanking). Niovel Lab never sees, collects, or stores your card numbers, CVV, UPI PIN, or banking credentials.',
      },
      {
        heading: '3. How We Use Your Information',
        body: 'Your information is used strictly to confirm your order, send order confirmation and shipping updates via email, share delivery details with our courier partners, and respond to customer support requests. We never sell, rent, or trade your personal data to third parties for marketing.',
      },
      {
        heading: '4. Contact for Privacy Queries',
        body: 'To request correction or deletion of your order contact details, email us at niovellab@gmail.com (Mon–Sat, 10:00 AM – 6:00 PM IST).',
      },
    ],
  },
  {
    key: 'terms',
    path: '/terms-and-conditions',
    aliases: ['/terms'],
    label: 'Terms & Conditions',
    title: 'Terms & Conditions',
    intro:
      'Welcome to Niovel Lab (niovellab.com), operated from Surat, Gujarat, India. By accessing this website or placing an order, you agree to the following terms.',
    sections: [
      {
        heading: '1. Product & Pricing',
        body: 'All prices listed on niovellab.com are in Indian Rupees (INR) and are inclusive of applicable GST. Direct website orders are limited to a maximum of 2 units per order (Pack of 1 or Pack of 2) to ensure fresh stock and fair availability.',
      },
      {
        heading: '2. Payment Terms (100% Prepaid)',
        body: 'All orders placed directly on niovellab.com are 100% prepaid via Razorpay with free shipping across India. Customers who prefer Cash on Delivery (COD) may purchase from our official Amazon or Flipkart store listings linked on the website.',
      },
      {
        heading: '3. Accurate Delivery Details',
        body: 'Customers must enter a valid 6-digit Indian pincode, complete shipping address, active mobile number, and email address. Niovel Lab reserves the right to hold or cancel orders with incomplete, unverifiable, or fraudulent delivery details.',
      },
      {
        heading: '4. Intellectual Property & Governing Law',
        body: 'All brand assets, formulations, text, and product photography on this website belong to Niovel Lab. Any disputes arising from use of this website or orders placed here are subject to the laws of India and the jurisdiction of courts in Surat, Gujarat.',
      },
    ],
  },
  {
    key: 'refunds',
    path: '/cancellation-and-refund',
    aliases: ['/refund-policy', '/returns-and-refunds', '/cancellation-policy'],
    label: 'Cancellation & Refunds',
    title: 'Cancellation, Return & Refund Policy',
    intro:
      'At Niovel Lab, skincare hygiene and product safety are our highest priorities. Please review our clear cancellation and refund terms below.',
    sections: [
      {
        heading: '1. Order Cancellation (Before Dispatch Only)',
        body: 'You may request cancellation by emailing niovellab@gmail.com with your Order ID before your order is dispatched (typically within 6–12 hours of placing the order). Once a shipment has been packed and handed over to the courier partner, it cannot be cancelled.',
      },
      {
        heading: '2. Strict Hygiene & Non-Returnable Policy',
        body: 'Because skincare products are personal hygiene items, we do not accept returns, exchanges, or refunds once a package has been opened, unsealed, used, or delivered in normal intact condition. Returns are not accepted for change of mind or general personal preferences.',
      },
      {
        heading: '3. Eligible Cases for Refund or Replacement',
        bullets: [
          'Damaged, Leaking, Defective, or Unusable Product: If your product arrives damaged, broken, leaking, or non-usable, email niovellab@gmail.com within 48 hours of delivery with your Order ID and a clear unboxing video + photos showing the issue.',
          'Unopened & Tamper-Sealed Package: A return or refund may only be considered if the product package is completely unopened with its original tamper seal intact (for example, if a wrong item was delivered) and approved in writing by our support team.',
          'RTO (Return to Origin) / Courier Transit Issues: If a prepaid shipment is returned to us (RTO) by the courier partner due to courier serviceability failure, transit damage, or unusual courier delivery failure/delay outside the customer’s control, we will re-ship or process a refund once the unopened package reaches back to us. If RTO occurs due to an incorrect address or repeated delivery unavailability by the customer, actual two-way shipping/RTO charges may be deducted before refunding the balance.',
        ],
      },
      {
        heading: '4. Refund Processing Timeline',
        body: 'Once your cancellation, RTO receipt, or verified claim is approved, the refund is initiated immediately to your original payment method (UPI / Card / NetBanking) via Razorpay and typically reflects within 5–7 business days depending on your bank.',
      },
    ],
  },
  {
    key: 'shipping',
    path: '/shipping-policy',
    aliases: ['/shipping'],
    label: 'Shipping Policy',
    title: 'Shipping & Delivery Policy',
    intro:
      'We dispatch all prepaid website orders directly from Surat, Gujarat, India with trusted pan-India courier partners.',
    sections: [
      {
        heading: '1. Shipping Charges',
        body: 'All prepaid orders placed on niovellab.com qualify for Free Shipping across serviceable Indian pincodes with no hidden handling fees.',
      },
      {
        heading: '2. Dispatch & Delivery Timelines',
        body: 'Orders are hygienically packed and dispatched within 24–48 hours (Monday to Saturday, excluding Sundays and public holidays). Standard delivery takes 3–6 business days across India depending on your verified pincode and courier route.',
      },
      {
        heading: '3. Order Tracking',
        body: 'As soon as your order is confirmed and dispatched, order details and live courier tracking information (Courier Partner, AWB number, and tracking link) are shared via email and can also be checked anytime on niovellab.com using Track Order.',
      },
      {
        heading: '4. Delivery Delays & RTO',
        body: 'While we strive for timely delivery, occasional transit delays may occur due to weather, regional restrictions, or courier operational issues. If an undelivered prepaid shipment is returned to origin (RTO), our team will contact you via email to arrange re-dispatch or an eligible refund as per our Cancellation & Refund Policy.',
      },
    ],
  },
  {
    key: 'disclaimer',
    path: '/disclaimer',
    aliases: [],
    label: 'Disclaimer',
    title: 'Product & Cosmetic Disclaimer',
    intro:
      'Niovel Lab products are cosmetic skincare formulations intended for external topical use only.',
    sections: [
      {
        heading: '1. Patch Test Recommended',
        body: 'Always perform a patch test on your inner arm or behind the ear 24 hours before first full-face application. Discontinue use immediately if redness, burning, or irritation occurs.',
      },
      {
        heading: '2. Individual Results Vary',
        body: 'Skincare responds differently based on skin type, routine consistency, sun protection, and underlying factors. Visible improvement in uneven tone and dark spots typically requires consistent nightly use alongside daily broad-spectrum sunscreen.',
      },
      {
        heading: '3. Dermatological Advice',
        body: 'This product is not intended to diagnose, treat, cure, or prevent any medical skin disease. Consult a qualified dermatologist if you have an active dermatological condition, damaged skin barrier, or if you are pregnant or nursing.',
      },
    ],
  },
];

export function normalizePathname(pathname = '/') {
  const cleaned = String(pathname || '/').trim().toLowerCase().replace(/\/+$/, '');
  return cleaned || '/';
}

export function getPolicyByPath(pathname) {
  const normalized = normalizePathname(pathname);
  return (
    policyPages.find(
      (page) => page.path === normalized || page.aliases.includes(normalized),
    ) || null
  );
}