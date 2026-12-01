import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, CheckCircle2, Loader2 } from 'lucide-react';
import { productData } from '../data/product';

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
  message ? <p className="mt-1 text-[10px] md:text-xs text-red-500 font-medium">{message}</p> : null;

const CheckoutModal = ({ isOpen, onClose, quantity = 1 }) => {
  const [paymentMode, setPaymentMode] = useState('online');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [successInfo, setSuccessInfo] = useState({ id: '', method: 'online' });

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
    city: '',
    state: '',
  });
  const [errors, setErrors] = useState({});

  const panelRef = useRef(null);
  const successButtonRef = useRef(null);

  const basePrice = productData.price * quantity;
  const codFee = paymentMode === 'cod' ? 60 : 0;
  const finalTotal = basePrice + codFee;

  const fullAddress = `${formData.houseNo.trim()}, ${formData.street.trim()}`.replace(/^,\s*|,\s*$/g, '');

  useEffect(() => {
    if (isOpen) {
      const savedUser = localStorage.getItem('niovel_user');
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);
        setFormData((prev) => ({
          ...prev,
          name: parsedUser.name || prev.name || '',
          email: parsedUser.email || prev.email || '',
        }));
      }
    }
  }, [isOpen]);

  const verifyPincode = useCallback(async (pin) => {
    if (pin.length !== 6) {
      setPincodeVerified(false);
      setPostOffices([]);
      return;
    }

    setPincodeLoading(true);
    setPincodeVerified(false);
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
      const data = await res.json();

      if (data && data[0]?.Status === 'Success' && data[0]?.PostOffice?.length > 0) {
        const offices = data[0].PostOffice;
        const primary = offices[0];

        setPostOffices(offices.map((o) => o.Name));
        setFormData((prev) => ({
          ...prev,
          city: primary.District || primary.Block || '',
          state: primary.State || '',
        }));
        setPincodeVerified(true);
        setErrors((prev) => ({ ...prev, pincode: undefined, city: undefined, state: undefined }));
      } else {
        setPincodeVerified(false);
        setPostOffices([]);
        setFormData((prev) => ({ ...prev, city: '', state: '' }));
        setErrors((prev) => ({
          ...prev,
          pincode: 'Invalid Pincode!',
        }));
      }
    } catch (err) {
      console.error('Pincode fetch failed:', err);
    } finally {
      setPincodeLoading(false);
    }
  }, []);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setError('Location feature is not supported.');
      return;
    }

    setLocating(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
            { headers: { 'Accept-Language': 'en' } }
          );
          const data = await res.json();
          const addr = data.address || {};

          const detectedPin = (addr.postcode || '').replace(/\D/g, '').slice(0, 6);
          const areaParts = [addr.road, addr.neighbourhood, addr.suburb, addr.village, addr.town].filter(Boolean);

          setFormData((prev) => ({
            ...prev,
            street: areaParts.join(', ') || prev.street,
            pincode: detectedPin || prev.pincode,
            city: addr.city || addr.state_district || prev.city,
            state: addr.state || prev.state,
          }));

          if (detectedPin.length === 6) verifyPincode(detectedPin);
        } catch (err) {
          setError('Could not fetch exact address. Please enter Pincode.');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setError('Location access denied.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleClose = useCallback(() => {
    setSuccess(false);
    setLoading(false);
    setError('');
    setErrors({});
    setPaymentMode('online');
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
      if (e.key === 'Escape') { handleClose(); return; }
      if (e.key !== 'Tab') return;
      const nodes = focusables();
      if (nodes.length === 0) return;
      
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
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

    if (name === 'pincode') {
      if (value.length === 6) verifyPincode(value);
      else { setPincodeVerified(false); setPostOffices([]); }
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Name is required';
    if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) errs.phone = 'Valid 10-digit number required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) errs.email = 'Valid email required';
    if (!/^\d{6}$/.test(formData.pincode.trim()) || !pincodeVerified) errs.pincode = 'Verified 6-digit Pincode required';
    if (!formData.houseNo.trim()) errs.houseNo = 'House/Flat No required';
    if (!formData.street.trim()) errs.street = 'Street/Area required';
    if (!formData.city.trim()) errs.city = 'City is required';
    if (!formData.state.trim()) errs.state = 'State is required';
    return errs;
  };

  const requestJson = (body) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  // NAVU: Purchase verify karva mate localStorage flag add karyu
  const showSuccess = (id, method) => {
    localStorage.setItem('has_purchased', 'true'); // Allow reviews after this!
    setSuccessInfo({ id, method });
    setSuccess(true);
    setLoading(false);
  };

  const handleOnlinePayment = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/create-order`, requestJson({ quantity, name: formData.name, phone: formData.phone }));
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to create order');
      if (!window.Razorpay) throw new Error('Razorpay SDK not loaded.');

      const options = {
        key: RAZORPAY_KEY_ID || data.key_id,
        amount: data.amount,
        currency: data.currency,
        name: 'NIOVEL LAB',
        description: productData.name,
        order_id: data.order_id,
        handler: async (response) => {
          try {
            const verifyRes = await fetch(`${API_BASE_URL}/api/verify-payment`, requestJson({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }));
            if (!verifyRes.ok) throw new Error('Payment verification failed');
            showSuccess(response.razorpay_payment_id, 'online');
          } catch (err) {
            setError(err.message || 'Payment verification failed.');
            setLoading(false);
          }
        },
        prefill: { name: formData.name, email: formData.email, contact: formData.phone },
        notes: { address: `${fullAddress}, ${formData.city}, ${formData.state} - ${formData.pincode}` },
        theme: { color: '#000000' },
        modal: { ondismiss: () => setLoading(false) },
      };
      new window.Razorpay(options).open();
    } catch (err) {
      setError(err.message || 'Could not reach the payment server.');
      setLoading(false);
    }
  };

  const handleCodOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/cod-order`, requestJson({ ...formData, address: fullAddress, quantity }));
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to place order');
      showSuccess(data.order_id, 'cod');
    } catch (err) {
      setError(err.message || 'Could not place your order.');
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    paymentMode === 'cod' ? handleCodOrder() : handleOnlinePayment();
  };

  // Compact Input Class
  const inputClass = (field, isReadOnly = false) =>
    `w-full rounded-xl border px-3 py-2.5 md:py-3 text-[13px] md:text-sm text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:outline-none focus:ring-1 ${
      isReadOnly ? 'bg-[#F4F4F5] text-[#52525B] cursor-not-allowed border-[#E4E4E7]' : 'bg-white'
    } ${errors[field] ? 'border-red-400 focus:border-red-400 focus:ring-red-300' : !isReadOnly ? 'border-[#D4D4D8] focus:border-[#111111] focus:ring-[#111111]' : ''}`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-3 md:p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            className="relative my-4 w-full max-w-lg rounded-2xl border border-[#E4E4E7] bg-white p-5 md:p-8 text-[#111111] shadow-xl"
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
                <h3 className="mt-4 font-serif text-xl md:text-2xl font-bold text-[#111111]">
                  {successInfo.method === 'cod' ? 'Order Confirmed!' : 'Payment Successful!'}
                </h3>
                <p className="mt-1 max-w-[250px] text-xs text-[#52525B]">
                  Thank you! We'll send a confirmation email shortly.
                </p>
                <div className="mt-4 w-full rounded-xl border border-[#E4E4E7] bg-[#F7F7F7] p-3 text-[11px] md:text-xs">
                  <span className="text-[#71717A]">{successInfo.method === 'cod' ? 'Order ID' : 'Payment ID'}:</span><br/>
                  <span className="font-bold text-[#111111]">{successInfo.id}</span>
                </div>
                <button
                  ref={successButtonRef}
                  onClick={handleClose}
                  className="mt-6 w-full rounded-full bg-[#111111] px-6 py-3 text-xs md:text-sm font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#27272A]"
                >
                  Continue
                </button>
              </div>
            ) : (
              <>
                <button onClick={handleClose} className="absolute right-4 top-4 rounded-full bg-[#F7F7F7] p-1.5 text-[#71717A] hover:text-[#111111]">
                  <X className="h-4 w-4 md:h-5 md:w-5" />
                </button>

                <h3 className="font-serif text-xl md:text-2xl font-bold text-[#111111] mb-1">Checkout</h3>
                
                {/* Compact Order Summary */}
                <div className="mb-4 mt-3 flex items-center justify-between rounded-xl border border-[#E4E4E7] bg-[#F7F7F7] p-3 shadow-sm">
                  <div>
                    <p className="text-xs font-semibold text-[#111111] line-clamp-1">{productData.name}</p>
                    <p className="text-[10px] text-[#71717A]">Qty: {quantity} {paymentMode === 'cod' ? '(+ ₹60 COD Fee)' : '(Free Delivery)'}</p>
                  </div>
                  <p className="font-serif text-base md:text-lg font-bold text-[#111111]">₹{finalTotal.toLocaleString('en-IN')}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                  
                  {/* Name field */}
                  <div>
                    <input type="text" name="name" placeholder="Full Name" value={formData.name} readOnly className={inputClass('name', true)} />
                    <FieldError message={errors.name} />
                  </div>

                  {/* Compact Side-by-Side: Email & Phone */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <input type="email" name="email" placeholder="Email" value={formData.email} readOnly className={inputClass('email', true)} />
                      <FieldError message={errors.email} />
                    </div>
                    <div>
                      <input type="tel" name="phone" placeholder="Mobile No." maxLength={10} value={formData.phone} onChange={handleChange} className={inputClass('phone')} />
                      <FieldError message={errors.phone} />
                    </div>
                  </div>

                  {/* Pincode & GPS */}
                  <div className="flex flex-col gap-1.5 border-t border-[#E4E4E7] pt-3">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525B]">Shipping Address</span>
                      <button type="button" onClick={handleDetectLocation} disabled={locating} className="flex items-center gap-1 text-[10px] font-bold text-[#111111] disabled:opacity-50">
                        {locating ? <Loader2 className="h-3 w-3 animate-spin" /> : <MapPin className="h-3 w-3" />} GPS Fill
                      </button>
                    </div>
                    <div className="relative">
                      <input type="text" inputMode="numeric" name="pincode" placeholder="6-Digit Pincode" maxLength={6} value={formData.pincode} onChange={handleChange} className={inputClass('pincode')} />
                      <div className="absolute right-3 top-3 flex items-center">
                        {pincodeLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#111111]" />}
                        {pincodeVerified && !pincodeLoading && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        )}
                      </div>
                      <FieldError message={errors.pincode} />
                    </div>
                  </div>

                  {/* Locality Chips */}
                  {postOffices.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 px-1">
                      {postOffices.slice(0, 4).map((office) => (
                        <button
                          key={office}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, street: prev.street ? `${prev.street}, ${office}` : office }))}
                          className="rounded-lg border border-[#E4E4E7] bg-[#F7F7F7] px-2 py-1 text-[9px] text-[#111111] hover:border-[#111111]"
                        >
                          + {office}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Address lines */}
                  <div>
                    <input type="text" name="houseNo" placeholder="Flat, House no., Building" value={formData.houseNo} onChange={handleChange} className={inputClass('houseNo')} />
                    <FieldError message={errors.houseNo} />
                  </div>
                  <div>
                    <input type="text" name="street" placeholder="Area, Street, Sector" value={formData.street} onChange={handleChange} className={inputClass('street')} />
                    <FieldError message={errors.street} />
                  </div>

                  {/* Side-by-side City & State */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <input type="text" name="city" placeholder="City" value={formData.city} readOnly className={inputClass('city', true)} />
                      <FieldError message={errors.city} />
                    </div>
                    <div>
                      <input type="text" name="state" placeholder="State" value={formData.state} readOnly className={inputClass('state', true)} />
                      <FieldError message={errors.state} />
                    </div>
                  </div>

                  {/* Payment Options - Compact Buttons */}
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMode('online')}
                      className={`relative flex-1 rounded-xl border p-2 text-center transition-all ${
                        paymentMode === 'online' ? 'border-[#111111] bg-[#111111] text-white' : 'border-[#D4D4D8] bg-[#F7F7F7] text-[#111111]'
                      }`}
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wider">Pay Online</span>
                      <span className="block text-[9px] opacity-70 mt-0.5">UPI/Card (SAVE ₹60)</span>
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => setPaymentMode('cod')}
                      className={`flex-1 rounded-xl border p-2 text-center transition-all ${
                        paymentMode === 'cod' ? 'border-[#111111] bg-[#111111] text-white' : 'border-[#D4D4D8] bg-[#F7F7F7] text-[#111111]'
                      }`}
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wider">COD</span>
                      <span className="block text-[9px] opacity-70 mt-0.5">Pay on delivery</span>
                    </button>
                  </div>

                  {error && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-600">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-1 flex w-full items-center justify-center rounded-full bg-[#111111] py-3.5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#27272A] disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {loading ? 'Processing…' : paymentMode === 'online' ? `Pay ₹${finalTotal.toLocaleString('en-IN')}` : `Place Order ₹${finalTotal.toLocaleString('en-IN')}`}
                  </button>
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
