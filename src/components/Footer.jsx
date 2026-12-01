import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail } from 'lucide-react';
import { productData } from '../data/product';

// — Brand / social icons (inline SVGs since lucide-react has no brand glyphs) —
const InstagramIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
  </svg>
);

const FacebookIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

const YoutubeIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

const quickLinks = [
  { label: 'Benefits', href: '#benefits' },
  { label: 'Science', href: '#science' },
  { label: 'How to Use', href: '#how-to-use' },
  { label: 'Reviews', href: '#reviews' },
  { label: 'Contact', href: '#contact' },
];

const supportItems = [
  { key: 'privacy', label: 'Privacy Policy' },
  { key: 'terms', label: 'Terms & Conditions' },
  { key: 'shipping', label: 'Shipping Policy' },
  { key: 'returns', label: 'Returns & Refunds' },
  { key: 'disclaimer', label: 'Disclaimer' },
];

const supportContent = {
  privacy: {
    title: 'Privacy Policy',
    text: 'We collect only the details needed to process and deliver your order — your name, phone number, email, and shipping address. Payments are processed securely through Razorpay; we never store your card or UPI details. Your personal information is never sold, rented, or shared with third parties for marketing. For any data queries, write to us at niovellab@gmail.com.',
  },
  terms: {
    title: 'Terms & Conditions',
    text: 'By ordering from our website, you agree to provide accurate delivery and contact details. All prices are listed in Indian Rupees (INR) inclusive of applicable taxes. Prepaid orders ship free; Cash on Delivery (COD) orders carry a ₹60 handling fee. We reserve the right to cancel orders with incomplete addresses or unverified contact details. All content and product formulations on this site belong to Niovel Lab and are governed by the laws of India.',
  },
  shipping: {
    title: 'Shipping Policy',
    text: 'Orders are packed and dispatched within 24–48 hours (excluding Sundays and public holidays). Standard delivery takes 3–6 business days across India depending on your pincode. Prepaid shipping is free; COD orders include a ₹60 courier handling charge. Once dispatched, your tracking link is shared via email.',
  },
  returns: {
    title: 'Returns & Refund Policy',
    text: 'Due to hygiene and safety standards in skincare, we follow a strict No-Return and No-Exchange policy once an order is delivered. However, if your product arrives damaged, leaking, or you receive the wrong item, please email us at niovellab@gmail.com within 48 hours of delivery with a clear unboxing video and order ID. Once verified, we will send a free replacement or issue a full refund to your original payment method within 5–7 business days.',
  },
  disclaimer: {
    title: 'Disclaimer',
    text: 'Skincare works differently for everyone, and individual results may vary. Always do a patch test on your inner arm 24 hours before full-face use. Stop using the product immediately if irritation occurs. For external use only. Consult a dermatologist if you have an active skin condition, or if you are pregnant or nursing.',
  },
};

const socialLinks = [
  { label: 'Instagram', href: 'https://instagram.com/niovellab', Icon: InstagramIcon },
  { label: 'Facebook', href: '#', Icon: FacebookIcon },
  { label: 'YouTube', href: '#', Icon: YoutubeIcon },
];

const currentYear = new Date().getFullYear();

const Footer = ({ stickyCartVisible = false }) => {
  const [activeModal, setActiveModal] = useState(null);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  // Close the active support modal with the Escape key.
  useEffect(() => {
    if (!activeModal) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveModal(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [activeModal]);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="relative overflow-hidden bg-[#111111] text-white">
      {/* Faint leaf-pattern overlay */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.06]">
        <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern
              id="nl-leaf-pattern"
              width="96"
              height="96"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(18)"
            >
              <g fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M48 96 C 48 68 48 44 48 12" />
                <path d="M48 36 C 38 31 27 29 15 32 C 29 41 40 42 48 37 Z" />
                <path d="M48 56 C 37 52 27 50 14 54 C 28 64 40 64 48 58 Z" />
                <path d="M48 46 C 58 41 69 39 81 42 C 67 51 56 52 48 47 Z" />
                <path d="M48 68 C 59 64 69 62 82 66 C 68 76 56 76 48 70 Z" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#nl-leaf-pattern)" />
        </svg>
      </div>

      {/* Thin hairline divider (top) */}
      <div className="relative border-t border-[#27272A]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
            {/* About Us */}
            <div className="space-y-5 lg:col-span-4">
              <h3 className="font-serif text-2xl font-bold tracking-widest text-white">
                NIOVEL LAB
              </h3>
              <p className="max-w-sm text-sm leading-relaxed text-[#A1A1AA]">
                Honest, targeted skincare made with proven actives. Gentle on your skin barrier, tough
                on dark spots.
              </p>
              <ul className="space-y-2 text-sm text-[#A1A1AA]">
                <li>
                  <a
                    href="mailto:niovellab@gmail.com"
                    className="transition-colors hover:text-white"
                  >
                    niovellab@gmail.com
                  </a>
                </li>
                <li>
                  <a
                    href="https://instagram.com/niovellab"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    @niovellab
                  </a>
                </li>
              </ul>
            </div>

            {/* Quick Links */}
            <div className="space-y-5 lg:col-span-2">
              <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">
                Quick Links
              </h4>
              <ul className="space-y-3 text-sm">
                {quickLinks.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="text-[#A1A1AA] transition-colors hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Support */}
            <div className="space-y-5 lg:col-span-3">
              <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">
                Support
              </h4>
              <ul className="space-y-3 text-sm">
                {supportItems.map((item) => (
                  <li key={item.key}>
                    <button
                      onClick={() => setActiveModal(item.key)}
                      className="text-[#A1A1AA] transition-colors hover:text-white"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Newsletter */}
            <div className="space-y-5 lg:col-span-3">
              <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">
                Newsletter
              </h4>
              <p className="text-sm text-[#A1A1AA]">Join for offers and skincare tips.</p>

              {subscribed ? (
                <p className="rounded-lg border border-[#27272A] bg-white/5 px-4 py-3 text-sm text-white">
                  Thank you for subscribing.
                </p>
              ) : (
                <form onSubmit={handleSubscribe} className="space-y-3">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your email address"
                    aria-label="Email address"
                    className="w-full rounded-full border border-[#27272A] bg-white/5 px-5 py-3 text-sm text-white placeholder:text-[#71717A] outline-none transition-colors focus:border-white"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-full bg-white px-5 py-3 text-sm font-semibold uppercase tracking-widest text-[#111111] transition-colors hover:bg-[#E4E4E7]"
                  >
                    Join
                  </button>
                </form>
              )}

              <div className="flex items-center gap-3 pt-1">
                {socialLinks.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#27272A] text-[#A1A1AA] transition-colors hover:border-white hover:text-white"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar — extra bottom padding keeps the floating email button clear of the JOIN button/icons */}
        <div className="relative border-t border-[#27272A]">
          <div className="mx-auto max-w-7xl px-4 pb-32 pt-6 text-center sm:px-6 lg:px-8">
            <p className="mx-auto mb-4 max-w-2xl text-xs leading-relaxed text-[#71717A]">
              {productData.safetyNote}
            </p>
            <p className="text-xs tracking-wide text-[#71717A]">
              © {currentYear} Niovel Lab. All rights reserved.
            </p>
          </div>
        </div>
      </div>

      {/* Floating email button — lifts above the sticky cart bar when visible */}
      <a
        href="mailto:niovellab@gmail.com"
        aria-label="Email Niovel Lab"
        title="Email Niovel Lab"
        className={`fixed right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-black text-white shadow-lg transition-transform hover:scale-110 active:scale-95 ${
          stickyCartVisible ? 'bottom-24' : 'bottom-6'
        }`}
      >
        <Mail className="h-7 w-7" />
      </a>

      {/* Support modal */}
      <AnimatePresence>
        {activeModal && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveModal(null)}
          >
            <motion.div
              className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E4E4E7] bg-white p-8 text-[#111111] shadow-xl"
              initial={{ scale: 0.95, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 12 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setActiveModal(null)}
                aria-label="Close"
                className="absolute right-4 top-4 text-[#71717A] transition-colors hover:text-[#111111]"
              >
                <X className="h-5 w-5" />
              </button>
              <h3 className="mb-4 pr-8 font-serif text-2xl font-bold text-[#111111]">
                {supportContent[activeModal].title}
              </h3>
              <p className="text-sm leading-relaxed text-[#52525B]">
                {supportContent[activeModal].text}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </footer>
  );
};

export default Footer;
