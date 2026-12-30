import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, CheckCircle2, Loader2, ExternalLink, ShieldCheck } from 'lucide-react';
import { getOrderPricing, packOptions, productData } from '../data/product';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || '';

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

const CONFETTI_COLORS = ['#111111', '#27272A', '#52525B', '#A1A1AA', '#E4E4E7'];

const CONFETTI_PIECES = Array.from({ length: 60 }).map((_, i) => ({
  id: i,
  left: Math.random() * 100,
  delay: Math.random() * 1.2,
  size: 6 + Math.random() * 8,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  rotate: Math.random() * 360,
  duration: 2.6 + Math.random() * 2,
}));

const Confetti = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    {CONFETTI_PIECES.map((p) => (
      <motion.span
        key={p.id}
        className="absolute top-0 rounded-sm"
        style={{
          left: `${p.left}%`,
          width: p.size,
          height: p.size * 0.4,
          backgroundColor: p.color,
        }}
        initial={{ y: -24, opacity: 1, rotate: 0 }}
        animate={{
          y: '110%',
          opacity: [1, 1, 0],
          rotate: p.rotate + 360,
        }}
        transition={{ duration: p.duration, delay: p.delay, ease: 'linear' }}
      />
    ))}
  </div>
);

const AnimatedCheck = () => (
  <svg viewBox="0 0 52 52" className="h-16 w-16 md:h-20 md:w-20" aria-hidden="true">
    <motion.circle
      cx="26"
      cy="26"
      r="24"
      fill="none"
      stroke="#111111"
      strokeWidth="2"
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    />
    <motion.path
      d="M14 27 l8 8 l16 -16"
      fill="none"
      stroke="#111111"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 0.4, delay: 0.45, ease: 'easeOut' }}
    />
  </svg>
);

const FieldError = ({ message }) =>
  message ? <p className="mt-1 text-[10px] font-medium text-red-500 md:text-xs">{message}</p> : null;

const getSafeStoredUser = () => {
  try {
    const raw = localStorage.getItem('niovel_user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
    localStorage.removeItem('niovel_user');
    return null;
  } catch {
    try {
      localStorage.removeItem('niovel_user');
    } catch {
      // Ignore storage cleanup errors
    }
    return null;
  }
};

const CheckoutModal = ({ isOpen, onClose, quantity = 1, setQuantity }) => {
  const [localQuantity, setLocalQuantity] = useState(quantity);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [successInfo, setSuccessInfo] = useState({ id: '', orderId: '', address: '', email: '' });

  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeVerified, setPincodeVerified] = useState(false);
  const [postOffices, setPostOffices] = useState([]);
  const [locating, setLocating] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    pincode: '',
    houseNo: '',
    street: '',
    landmark: '',
    city: '',
    state: '',
  });
  const [errors, setErrors] = useState({});

  const panelRef = useRef(null);
  const successButtonRef = useRef(null);
  const latestPinRef = useRef('');

  useEffect(() => {
    setLocalQuantity(quantity);
  }, [quantity]);

  const activeQuantity = setQuantity ? quantity : localQuantity;
  const updateQuantity = (qty) => {
    if (setQuantity) setQuantity(qty);
    else setLocalQuantity(qty);
  };

  const pricing = getOrderPricing(activeQuantity);

  const fullAddress = [
    formData.houseNo.trim(),
    formData.street.trim(),
    formData.landmark.trim() ? `Near ${formData.landmark.trim()}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  // Optional auto-fill if the customer signed in via Google, while keeping all fields editable for Guest Checkout.
  useEffect(() => {
    if (!isOpen) return;
    const parsedUser = getSafeStoredUser();
    if (parsedUser) {
      const savedName = typeof parsedUser.name === 'string' ? parsedUser.name.trim() : '';
      const savedEmail = typeof parsedUser.email === 'string' ? parsedUser.email.trim() : '';
      setFormData((prev) => ({
        ...prev,
        name: prev.name || savedName,
        email: prev.email || savedEmail,
      }));
    }
  }, [isOpen]);

  const verifyPincode = useCallback(async (pin) => {
    const cleanPin = (pin || '').replace(/\D/g, '').slice(0, 6);
    latestPinRef.current = cleanPin;

    if (cleanPin.length !== 6) {
      setPincodeVerified(false);
      setPostOffices([]);
      setFormData((prev) => ({ ...prev, city: '', state: '' }));
      return;
    }

    setPincodeLoading(true);
    setPincodeVerified(false);
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${cleanPin}`);
      const data = await res.json();

      if (latestPinRef.current !== cleanPin) return;

      if (data && data[0]?.Status === 'Success' && data[0]?.PostOffice?.length > 0) {
        const offices = data[0].PostOffice;
        const primary = offices[0];
        const verifiedCity = primary.District || primary.Block || primary.Division || '';
        const verifiedState = primary.State || '';

        if (!verifiedCity || !verifiedState) {
          throw new Error('Incomplete pincode data');
        }

        setPostOffices([...new Set(offices.map((o) => o.Name).filter(Boolean))]);
        setFormData((prev) => ({
          ...prev,
          pincode: cleanPin,
          city: verifiedCity,
          state: verifiedState,
        }));
        setPincodeVerified(true);
        setErrors((prev) => ({ ...prev, pincode: undefined, city: undefined, state: undefined }));
      } else {
        setPincodeVerified(false);
        setPostOffices([]);
        setFormData((prev) => ({ ...prev, city: '', state: '' }));
        setErrors((prev) => ({
          ...prev,
          pincode: 'Invalid Indian Pincode. Please enter a valid 6-digit pincode.',
        }));
      }
    } catch (err) {
      if (latestPinRef.current !== cleanPin) return;
      console.error('Pincode verification failed:', err);
      setPincodeVerified(false);
      setPostOffices([]);
      setFormData((prev) => ({ ...prev, city: '', state: '' }));
      setErrors((prev) => ({
        ...prev,
        pincode: 'Could not verify pincode right now. Please re-enter and try again.',
      }));
    } finally {
      if (latestPinRef.current === cleanPin) {
        setPincodeLoading(false);
      }
    }
  }, []);

  // Optional GPS auto-detect: extracts 6-digit pincode + area, then verifies via India Post API
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setError('Location detection is not supported on this browser. Please enter your 6-digit Pincode manually.');
      return;
    }

    setLocating(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          let detectedPin = '';
          let detectedStreet = '';

          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
              { headers: { 'Accept-Language': 'en' } },
            );
            if (res.ok) {
              const data = await res.json();
              const addr = data.address || {};
              detectedPin = (addr.postcode || '').replace(/\D/g, '').slice(0, 6);
              const areaParts = [
                addr.road,
                addr.neighbourhood,
                addr.suburb,
                addr.village,
                addr.town,
              ].filter(Boolean);
              detectedStreet = areaParts.join(', ');
            }
          } catch {
            // Fall through to secondary geocoder
          }

          if (detectedPin.length !== 6) {
            try {
              const fallbackRes = await fetch(
                `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
              );
              if (fallbackRes.ok) {
                const fb = await fallbackRes.json();
                detectedPin = (fb.postcode || '').replace(/\D/g, '').slice(0, 6);
                if (!detectedStreet) {
                  detectedStreet = [fb.locality, fb.city].filter(Boolean).join(', ');
                }
              }
            } catch {
              // Handled below
            }
          }

          if (detectedStreet) {
            setFormData((prev) => ({
              ...prev,
              street: prev.street || detectedStreet,
            }));
          }

          if (detectedPin.length === 6) {
            setFormData((prev) => ({ ...prev, pincode: detectedPin }));
            await verifyPincode(detectedPin);
          } else {
            setError('Location found, but pincode could not be detected. Please type your 6-digit Pincode manually.');
          }
        } catch {
          setError('Could not detect location automatically. Please type your 6-digit Pincode manually.');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setError('Location permission denied. Please enter your 6-digit Pincode manually.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleClose = useCallback(() => {
    setSuccess(false);
    setLoading(false);
    setError('');
    setErrors({});
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (success) successButtonRef.current?.focus();
  }, [success]);

  useEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusables = () =>
      Array.from(panel?.querySelectorAll(FOCUSABLE_SELECTOR) || []).filter(
        (el) => !el.disabled && el.offsetParent !== null,
      );

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        handleClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const nodes = focusables();
      if (nodes.length === 0) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKey);
    const id = setTimeout(() => focusables()[0]?.focus(), 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused?.focus) previouslyFocused.focus();
    };
  }, [isOpen, handleClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if ((name === 'phone' || name === 'pincode') && !/^\d*$/.test(value)) return;

    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
    if (error) setError('');

    if (name === 'pincode') {
      if (value.length === 6) {
        verifyPincode(value);
      } else {
        latestPinRef.current = value;
        setPincodeVerified(false);
        setPostOffices([]);
        setFormData((prev) => ({ ...prev, pincode: value, city: '', state: '' }));
      }
    }
  };

  const validate = () => {
    const errs = {};
    if (formData.name.trim().length < 2) errs.name = 'Full name is required';
    if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) errs.phone = 'Valid 10-digit Indian mobile number required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) errs.email = 'Valid email address required';
    if (!/^\d{6}$/.test(formData.pincode.trim()) || !pincodeVerified) {
      errs.pincode = 'Please enter and verify a valid 6-digit Pincode first';
    }
    if (!formData.city.trim()) errs.city = 'City is verified automatically from your Pincode';
    if (!formData.state.trim()) errs.state = 'State is verified automatically from your Pincode';
    if (formData.houseNo.trim().length < 2) {
      errs.houseNo = 'Enter complete Flat / House No. / Building name';
    }
    if (formData.street.trim().length < 5) {
      errs.street = 'Enter complete Street / Area / Society / Village (min 5 characters)';
    }
    return errs;
  };

  const requestJson = (body) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const showSuccess = (paymentId, orderId) => {
    try {
      if (orderId || paymentId) {
        localStorage.setItem('has_purchased', 'true');
        localStorage.setItem('last_verified_order_id', String(orderId || paymentId));
      }
    } catch {
      // Ignore storage errors in restricted browser modes
    }
    setSuccessInfo({
      id: paymentId,
      orderId,
      email: formData.email.trim(),
      address: `${fullAddress}, ${formData.city}, ${formData.state} - ${formData.pincode}`,
    });
    setSuccess(true);
    setLoading(false);
  };

  const handleOnlinePayment = async () => {
    setLoading(true);
    setError('');
    try {
      const orderPayload = {
        quantity: pricing.quantity,
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        address: fullAddress,
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim(),
      };

      const res = await fetch(`${API_BASE_URL}/api/create-order`, requestJson(orderPayload));
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.order_id) {
        const detailMsg = Array.isArray(data.detail)
          ? data.detail[0]?.msg || 'Please check your shipping details.'
          : data.detail;
        throw new Error(detailMsg || 'Failed to create order');
      }
      if (!window.Razorpay) throw new Error('Razorpay payment gateway failed to load. Please refresh.');

      const options = {
        key: RAZORPAY_KEY_ID || data.key_id,
        amount: data.amount,
        currency: data.currency,
        name: 'NIOVEL LAB',
        description: `${pricing.title} — ${productData.name}`,
        order_id: data.order_id,
        handler: async (response) => {
          try {
            const verifyRes = await fetch(
              `${API_BASE_URL}/api/verify-payment`,
              requestJson({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            );
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok || !verifyData.success) {
              throw new Error(verifyData.detail || 'Payment verification failed');
            }
            showSuccess(response.razorpay_payment_id, response.razorpay_order_id);
          } catch (err) {
            setError(err.message || 'Payment verification failed.');
            setLoading(false);
          }
        },
        prefill: { name: formData.name, email: formData.email, contact: formData.phone },
        notes: {
          pack: pricing.title,
          address: `${fullAddress}, ${formData.city}, ${formData.state} - ${formData.pincode}`,
        },
        theme: { color: '#000000' },
        modal: { ondismiss: () => setLoading(false) },
      };
      new window.Razorpay(options).open();
    } catch (err) {
      setError(err.message || 'Could not reach the payment server.');
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    handleOnlinePayment();
  };

  const fieldClass = (field, isReadOnly = false) =>
    `field ${isReadOnly ? 'cursor-not-allowed bg-mist text-muted' : ''} ${
      errors[field] ? 'border-red-400 focus:border-red-400' : ''
    }`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-backdrop items-end justify-center p-2 sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            className="modal-panel relative max-h-[92vh] max-w-lg overflow-y-auto p-5 text-ink shadow-xl sm:p-6 md:p-8"
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
          >
            {success ? (
              <div className="relative flex flex-col items-center py-6 text-center">
                <Confetti />
                <AnimatedCheck />
                <h3 className="mt-4 font-serif text-[22px] font-bold tracking-tight text-ink md:text-2xl">
                  Order Confirmed!
                </h3>
                <p className="type-body-sm mt-1 max-w-[290px]">
                  Thank you for ordering from Niovel Lab! A confirmation email has been sent to{' '}
                  <strong className="text-ink">{successInfo.email}</strong>.
                </p>
                <div className="mt-4 w-full space-y-2 rounded-xl border border-line bg-offwhite p-3.5 text-left text-[11px] md:text-xs">
                  {successInfo.orderId && (
                    <div>
                      <span className="text-subtle">Order ID:</span>{' '}
                      <span className="font-bold text-ink">{successInfo.orderId}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-subtle">Payment ID:</span>{' '}
                    <span className="font-bold text-ink">{successInfo.id}</span>
                  </div>
                  {successInfo.address && (
                    <div className="border-t border-line pt-2">
                      <span className="text-subtle">Shipping To:</span>
                      <p className="mt-0.5 font-medium text-ink">{successInfo.address}</p>
                    </div>
                  )}
                </div>
                <button
                  ref={successButtonRef}
                  onClick={handleClose}
                  className="btn btn-primary btn-block mt-6"
                >
                  Continue
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close checkout"
                  className="btn-icon btn-icon-plain absolute right-4 top-4"
                >
                  <X className="h-4 w-4 md:h-5 md:w-5" />
                </button>

                <h3 className="mb-0.5 font-serif text-[22px] font-bold tracking-tight text-ink md:text-2xl">
                  Express Checkout
                </h3>
                <p className="type-meta mb-3">No account required • Order directly in 60 seconds</p>

                {/* Pack of 1 / Pack of 2 Selector inside Checkout (Max 2 bottles) */}
                <div className="mb-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Select pack">
                  {packOptions.map((pack) => {
                    const isSelected = pricing.quantity === pack.quantity;
                    return (
                      <button
                        key={pack.quantity}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => updateQuantity(pack.quantity)}
                        className={`rounded-xl border px-3 py-2 text-left transition-all ${
                          isSelected
                            ? 'border-ink bg-ink text-white shadow-sm'
                            : 'border-line bg-offwhite text-ink hover:border-ink'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider">
                            {pack.title}
                          </span>
                          <span className="font-serif text-sm font-bold">
                            ₹{pack.price.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <span
                          className={`mt-0.5 block text-[10px] ${
                            isSelected ? 'text-white/80' : 'text-muted'
                          }`}
                        >
                          {pack.extraSavings > 0
                            ? `Save Extra ₹${pack.extraSavings} (₹${pack.perBottle}/ea)`
                            : 'Free Shipping'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Compact Order Summary */}
                <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-offwhite p-3 shadow-sm">
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-xs font-semibold text-ink">{productData.name}</p>
                    <p className="type-meta">
                      {pricing.title} • Free Shipping
                      {pricing.extraSavings > 0 ? ` • Extra ₹${pricing.extraSavings} Off` : ''}
                    </p>
                  </div>
                  <p className="shrink-0 font-serif text-base font-bold text-ink md:text-lg">
                    ₹{pricing.total.toLocaleString('en-IN')}
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                  {/* Contact Details (Editable for Guest Checkout) */}
                  <div>
                    <input
                      type="text"
                      name="name"
                      autoComplete="name"
                      placeholder="Full Name *"
                      value={formData.name}
                      onChange={handleChange}
                      className={fieldClass('name')}
                    />
                    <FieldError message={errors.name} />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        placeholder="Email (for Order Confirmation) *"
                        value={formData.email}
                        onChange={handleChange}
                        className={fieldClass('email')}
                      />
                      <FieldError message={errors.email} />
                    </div>
                    <div>
                      <input
                        type="tel"
                        inputMode="numeric"
                        name="phone"
                        autoComplete="tel"
                        placeholder="10-Digit Mobile No. *"
                        maxLength={10}
                        value={formData.phone}
                        onChange={handleChange}
                        className={fieldClass('phone')}
                      />
                      <FieldError message={errors.phone} />
                    </div>
                  </div>

                  {/* Step 1: Pincode Verification First (GPS is optional) */}
                  <div className="flex flex-col gap-1.5 border-t border-line pt-3">
                    <div className="flex items-center justify-between px-1">
                      <span className="field-label mb-0">1. Verify Delivery Pincode *</span>
                      <span className="text-[10px] text-subtle">GPS detect is optional</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="relative min-w-0 flex-1">
                        <input
                          type="text"
                          inputMode="numeric"
                          name="pincode"
                          placeholder="Enter 6-Digit Pincode"
                          maxLength={6}
                          value={formData.pincode}
                          onChange={handleChange}
                          className={`${fieldClass('pincode')} pr-10`}
                        />
                        <div className="pointer-events-none absolute right-3 top-1/2 flex -translate-y-1/2 items-center">
                          {pincodeLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-ink" />}
                          {pincodeVerified && !pincodeLoading && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleDetectLocation}
                        disabled={locating}
                        title="Optional: Detect pincode using GPS"
                        aria-label="Optional: Detect pincode using GPS"
                        className="btn-icon btn-icon-outline"
                      >
                        {locating ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <MapPin className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <FieldError message={errors.pincode} />

                    {pincodeVerified && formData.city && formData.state ? (
                      <p className="flex items-center gap-1.5 px-1 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        Verified: {formData.city}, {formData.state} — Now enter your full address below.
                      </p>
                    ) : (
                      !errors.pincode && (
                        <p className="px-1 text-[11px] text-subtle">
                          Enter your 6-digit Pincode first to automatically verify City &amp; State.
                        </p>
                      )
                    )}
                  </div>

                  {/* Verified City & State (read-only, auto-filled from Pincode) */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <input
                        type="text"
                        name="city"
                        placeholder="City (Auto-filled)"
                        value={formData.city}
                        readOnly
                        className={fieldClass('city', true)}
                      />
                      <FieldError message={errors.city} />
                    </div>
                    <div>
                      <input
                        type="text"
                        name="state"
                        placeholder="State (Auto-filled)"
                        value={formData.state}
                        readOnly
                        className={fieldClass('state', true)}
                      />
                      <FieldError message={errors.state} />
                    </div>
                  </div>

                  {/* Step 2: Complete Shipping Address (unlocked once pincode is verified) */}
                  <div className={`space-y-3 pt-1 transition-opacity ${pincodeVerified ? 'opacity-100' : 'opacity-60'}`}>
                    <span className="field-label mb-0 block px-1">
                      2. Full Shipping Address *
                    </span>

                    {/* Optional Locality Quick-Pick Chips */}
                    {pincodeVerified && postOffices.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 px-1">
                        {postOffices.slice(0, 4).map((office) => (
                          <button
                            key={office}
                            type="button"
                            onClick={() =>
                              setFormData((prev) => ({
                                ...prev,
                                street: prev.street
                                  ? prev.street.includes(office)
                                    ? prev.street
                                    : `${prev.street}, ${office}`
                                  : office,
                              }))
                            }
                            className="rounded-lg border border-line bg-offwhite px-2 py-1 text-[10px] text-ink hover:border-ink"
                          >
                            + {office}
                          </button>
                        ))}
                      </div>
                    )}

                    <div>
                      <input
                        type="text"
                        name="houseNo"
                        disabled={!pincodeVerified}
                        placeholder="Flat / House No. / Floor / Building Name *"
                        value={formData.houseNo}
                        onChange={handleChange}
                        className={fieldClass('houseNo', !pincodeVerified)}
                      />
                      <FieldError message={errors.houseNo} />
                    </div>

                    <div>
                      <input
                        type="text"
                        name="street"
                        disabled={!pincodeVerified}
                        placeholder="Area / Street / Society / Colony / Village *"
                        value={formData.street}
                        onChange={handleChange}
                        className={fieldClass('street', !pincodeVerified)}
                      />
                      <FieldError message={errors.street} />
                    </div>

                    <div>
                      <input
                        type="text"
                        name="landmark"
                        disabled={!pincodeVerified}
                        placeholder="Nearby Landmark (Optional — helps faster delivery)"
                        value={formData.landmark}
                        onChange={handleChange}
                        className={fieldClass('landmark', !pincodeVerified)}
                      />
                    </div>
                  </div>

                  {/* Prepaid Assurance Strip */}
                  <div className="flex items-center gap-2 rounded-xl border border-line bg-offwhite px-3 py-2 text-[11px] text-muted">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-ink" />
                    <span>
                      <strong className="text-ink">100% Secure Online Payment</strong> (UPI / Cards / NetBanking) — Free Shipping.
                    </span>
                  </div>

                  {error && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-600">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={loading || !pincodeVerified}
                    className="btn btn-primary btn-block mt-1"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {loading
                      ? 'Processing…'
                      : !pincodeVerified
                        ? 'Verify 6-Digit Pincode to Continue'
                        : `Pay ₹${pricing.total.toLocaleString('en-IN')} Securely`}
                  </button>

                  {/* Cash on Delivery Alternative via Amazon & Flipkart */}
                  <div className="mt-3 rounded-xl border border-line bg-white p-3 text-center">
                    <p className="text-[11px] font-medium text-muted">
                      Want <strong className="text-ink">Cash on Delivery (COD)</strong>? Order from our official store on:
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <a
                        href={productData.marketplaces.amazon}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pill pill-outline min-h-[34px] justify-center"
                      >
                        Amazon <ExternalLink className="h-3 w-3" />
                      </a>
                      <a
                        href={productData.marketplaces.flipkart}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pill pill-outline min-h-[34px] justify-center"
                      >
                        Flipkart <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CheckoutModal;