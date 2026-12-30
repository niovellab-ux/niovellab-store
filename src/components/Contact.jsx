import { useState } from 'react';
import { Mail, Send, MapPin, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Reveal from './Reveal';
import { businessInfo } from '../data/policies';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// Custom Instagram Icon (100% Crash-Proof)
const InstagramIcon = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const contactRows = [
  {
    Icon: Mail,
    label: 'Email Support',
    value: businessInfo.email,
    href: `mailto:${businessInfo.email}`,
    external: false,
  },
  {
    Icon: InstagramIcon,
    label: 'Instagram',
    value: businessInfo.instagram,
    href: businessInfo.instagramUrl,
    external: true,
  },
  {
    Icon: MapPin,
    label: 'Location',
    value: businessInfo.location,
    href: null,
    external: false,
  },
  {
    Icon: Clock,
    label: 'Support Hours',
    value: businessInfo.workingHours,
    href: null,
    external: false,
  },
];

const emptyForm = { name: '', phone: '', email: '', message: '' };

const Contact = () => {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [serverError, setServerError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone' && !/^\d*$/.test(value)) return;

    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) errs.phone = 'Valid 10-digit mobile number required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Valid email required';
    }
    if (!form.message.trim()) errs.message = 'Please type your message';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setStatus('loading');
    setServerError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Could not send your message.');
      setStatus('success');
      setForm(emptyForm);
    } catch (err) {
      setServerError(err.message || 'Could not send your message.');
      setStatus('error');
    }
  };

  const inputClass = (field) =>
    `field ${errors[field] ? 'border-red-400 focus:border-red-400' : ''}`;

  return (
    <section id="contact" className="scroll-mt-24 bg-white section-shell section-y">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-6 md:gap-14 lg:grid-cols-2 lg:gap-20">
        {/* — Left: Business Contact Details — */}
        <Reveal>
          <div className="text-center lg:text-left">
            <p className="type-eyebrow mb-2 md:mb-3">Get in Touch</p>
            <h2 className="type-h2 mb-4">We&apos;re Here to Help</h2>
            <p className="type-body mx-auto mb-8 max-w-sm md:mb-10 lg:mx-0">
              Got a question about your order, delivery, or product usage? Write to{' '}
              <strong className="text-ink">{businessInfo.tradeName}</strong> and we&apos;ll reply
              to your email promptly.
            </p>

            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
              {contactRows.map(({ Icon, label, value, href, external }) => (
                <li
                  key={label}
                  className="group flex flex-col items-center gap-2.5 lg:items-start"
                >
                  {href ? (
                    <a
                      href={href}
                      target={external ? '_blank' : undefined}
                      rel={external ? 'noopener noreferrer' : undefined}
                      aria-label={label}
                      className="btn-icon btn-icon-outline shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:border-ink group-hover:shadow-[0_8px_20px_rgba(0,0,0,0.12)]"
                    >
                      <Icon
                        className="h-5 w-5 text-ink transition-transform duration-300 group-hover:scale-110"
                        aria-hidden="true"
                      />
                    </a>
                  ) : (
                    <span className="btn-icon btn-icon-outline cursor-default shadow-sm">
                      <Icon className="h-5 w-5 text-ink" aria-hidden="true" />
                    </span>
                  )}

                  <div className="text-center lg:text-left">
                    <span className="type-eyebrow block">{label}</span>
                    {href ? (
                      <a
                        href={href}
                        target={external ? '_blank' : undefined}
                        rel={external ? 'noopener noreferrer' : undefined}
                        className="type-body-sm font-semibold text-ink transition-colors hover:text-muted"
                      >
                        {value}
                      </a>
                    ) : (
                      <span className="type-body-sm font-semibold text-ink">{value}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* — Right: Modern Enquiry Form — */}
        <Reveal delay={0.2}>
          <motion.div
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="card-shell relative rounded-[2.5rem] shadow-[0_15px_50px_rgba(0,0,0,0.06)] md:p-10"
          >
            {/* Soft background glow behind form */}
            <div className="absolute -inset-1 -z-10 rounded-[3rem] bg-gradient-to-br from-mist to-line opacity-60 blur-xl" />

            <AnimatePresence mode="wait">
              {status === 'success' ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex flex-col items-center justify-center py-12 text-center md:py-16"
                >
                  <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-mist">
                    <Send className="h-8 w-8 text-ink" />
                  </div>
                  <h3 className="type-h3 mb-2">Message Sent</h3>
                  <p className="type-body max-w-xs">
                    Thanks for writing in. We&apos;ll reply to your email within one working day.
                  </p>
                  <button
                    type="button"
                    onClick={() => setStatus('idle')}
                    className="btn btn-outline mt-8 border-2"
                  >
                    Send Another
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onSubmit={handleSubmit}
                  className="space-y-3 sm:space-y-4"
                  noValidate
                >
                  <div>
                    <input
                      type="text"
                      name="name"
                      placeholder="Your Name"
                      aria-label="Full name"
                      value={form.name}
                      onChange={handleChange}
                      className={inputClass('name')}
                    />
                    {errors.name && (
                      <p className="mt-1.5 px-2 text-[11px] font-semibold text-red-500">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                    <div>
                      <input
                        type="email"
                        name="email"
                        placeholder="Email Address"
                        aria-label="Email address"
                        value={form.email}
                        onChange={handleChange}
                        className={inputClass('email')}
                      />
                      {errors.email && (
                        <p className="mt-1.5 px-2 text-[11px] font-semibold text-red-500">
                          {errors.email}
                        </p>
                      )}
                    </div>
                    <div>
                      <input
                        type="tel"
                        name="phone"
                        placeholder="Mobile Number"
                        aria-label="Phone number"
                        maxLength={10}
                        value={form.phone}
                        onChange={handleChange}
                        className={inputClass('phone')}
                      />
                      {errors.phone && (
                        <p className="mt-1.5 px-2 text-[11px] font-semibold text-red-500">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <textarea
                      name="message"
                      rows="4"
                      placeholder="How can we help you?"
                      aria-label="Message"
                      value={form.message}
                      onChange={handleChange}
                      className={`${inputClass('message')} resize-none`}
                    />
                    {errors.message && (
                      <p className="mt-1.5 px-2 text-[11px] font-semibold text-red-500">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  {status === 'error' && (
                    <p
                      role="alert"
                      className="rounded-[10px] bg-red-50 px-4 py-3 text-[11px] font-semibold text-red-600"
                    >
                      {serverError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="btn btn-primary btn-block mt-2 disabled:cursor-not-allowed"
                  >
                    {status === 'loading' ? (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    {status === 'loading' ? 'Sending…' : 'Send Message'}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </Reveal>
      </div>
    </section>
  );
};

export default Contact;