import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, ExternalLink } from 'lucide-react';
import { productData } from '../data/product';

// — Brand / social icons (inline SVGs since lucide-react has no brand glyphs) —
const InstagramIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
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
    text: 'We collect only the details needed to process and deliver your order — your name, phone number, email, and verified shipping address. Payments are processed securely through Razorpay; we never store your card or UPI details. Your personal information is never sold, rented, or shared with third parties for marketing. For any data queries, write to us at niovellab@gmail.com.',
  },
  terms: {
    title: 'Terms & Conditions',
    text: 'By ordering from our website, you agree to provide accurate delivery and contact details. All prices are listed in Indian Rupees (INR) inclusive of applicable taxes. All orders on niovellab.com are 100% prepaid with free shipping across India. If you prefer Cash on Delivery (COD), you can order directly from our official Amazon or Flipkart listings. We reserve the right to cancel orders with incomplete addresses or unverified contact details. All content and product formulations on this site belong to Niovel Lab and are governed by the laws of India.',
  },
  shipping: {
    title: 'Shipping Policy',
    text: 'All prepaid orders placed on niovellab.com ship free across India. Orders are packed and dispatched within 24–48 hours (excluding Sundays and public holidays). Standard delivery takes 3–6 business days across India depending on your verified pincode. Once dispatched, your tracking details are shared via email.',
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

// Only list active, verified social accounts (no dead '#' links).
const socialLinks = [
  { label: 'Instagram', href: 'https://instagram.com/niovellab', Icon: InstagramIcon },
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
    <footer className="relative overflow-hidden bg-ink text-white">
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

      {/* Also Available On — Trust & Marketplace Bar */}
      <div className="relative border-t border-graphite bg-white/[0.03]">
        <div className="section-shell py-6 sm:py-8">
          <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
            <div>
              <p className="type-eyebrow text-white">Also Available On Trusted Marketplaces</p>
              <p className="type-body-sm mt-1 text-faint">
                Save more with direct prepaid pricing (₹{productData.price}) here, or shop with Cash on Delivery on Amazon &amp; Flipkart.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href={productData.marketplaces.amazon}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-on-dark"
              >
                Shop on Amazon <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={productData.marketplaces.flipkart}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-on-dark"
              >
                Shop on Flipkart <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Thin hairline divider (top) */}
      <div className="relative border-t border-graphite">
        <div className="section-shell py-12 md:py-20">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
            {/* About Us */}
            <div className="space-y-5 lg:col-span-4">
              <h3 className="font-serif text-xl font-bold tracking-widest text-white sm:text-2xl">
                NIOVEL LAB
              </h3>
              <p className="type-body-sm max-w-sm text-faint">
                Honest, targeted skincare made with proven actives. Gentle on your skin barrier, tough
                on dark spots.
              </p>
              <ul className="type-body-sm space-y-2 text-faint">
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
              <h4 className="type-eyebrow text-white">Quick Links</h4>
              <ul className="type-body-sm space-y-3">
                {quickLinks.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="text-faint transition-colors hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Support */}
            <div className="space-y-5 lg:col-span-3">
              <h4 className="type-eyebrow text-white">Support</h4>
              <ul className="type-body-sm space-y-3">
                {supportItems.map((item) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => setActiveModal(item.key)}
                      className="text-faint transition-colors hover:text-white"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Newsletter */}
            <div className="space-y-5 lg:col-span-3">
              <h4 className="type-eyebrow text-white">Newsletter</h4>
              <p className="type-body-sm text-faint">Join for offers and skincare tips.</p>

              {subscribed ? (
                <p className="type-body-sm rounded-lg border border-graphite bg-white/5 px-4 py-3 text-white">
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
                    className="type-body-sm w-full rounded-full border border-graphite bg-white/5 px-5 py-3 text-white outline-none transition-colors placeholder:text-subtle focus:border-white"
                  />
                  <button
                    type="submit"
                    className="btn btn-block border border-white bg-white text-ink hover:bg-line"
                  >
                    Join
                  </button>
                </form>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {socialLinks.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="btn-icon border-graphite text-faint hover:border-white hover:text-white"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar — extra bottom padding keeps the floating email button clear of the JOIN button/icons */}
        <div className="relative border-t border-graphite">
          <div className="section-shell pb-32 pt-6 text-center">
            <p className="type-body-sm mx-auto mb-4 max-w-2xl text-subtle">
              {productData.safetyNote}
            </p>
            <p className="type-meta tracking-wide">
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
            className="modal-backdrop items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveModal(null)}
          >
            <motion.div
              className="modal-panel relative flex max-h-[85vh] w-full max-w-md flex-col p-5 text-ink shadow-xl sm:p-8"
              initial={{ scale: 0.95, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 12 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close"
                className="btn-icon btn-icon-plain absolute right-2 top-2 sm:right-3 sm:top-3"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="overflow-y-auto overscroll-contain">
                <h3 className="type-h3 mb-4 pr-10">
                  {supportContent[activeModal].title}
                </h3>
                <p className="type-body">
                  {supportContent[activeModal].text}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </footer>
  );
};

export default Footer;