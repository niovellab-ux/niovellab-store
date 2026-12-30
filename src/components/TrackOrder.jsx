// src/components/TrackOrder.jsx
import React, { useEffect, useState } from 'react';
import {
  Package,
  Search,
  X,
  Check,
  Truck,
  ExternalLink,
  Copy,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const TIMELINE_STEPS = [
  { label: 'Confirmed' },
  { label: 'Packed' },
  { label: 'Shipped' },
  { label: 'Delivered' },
];

const TrackOrder = ({ isOpen, onClose }) => {
  const [orderId, setOrderId] = useState('');
  const [trackingData, setTrackingData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedAwb, setCopiedAwb] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleClose = () => {
    setError('');
    setTrackingData(null);
    setCopiedAwb(false);
    onClose();
  };

  const handleCopyAwb = async (awb) => {
    if (!awb) return;
    try {
      await navigator.clipboard.writeText(awb);
      setCopiedAwb(true);
      setTimeout(() => setCopiedAwb(false), 1800);
    } catch {
      // Ignore clipboard failures on restricted browsers
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    const trimmedId = orderId.trim();
    if (!trimmedId) {
      setError('Please enter your Order ID, Payment ID, or AWB number.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/track-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: trimmedId }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) {
        throw new Error(
          data.detail || data.message || 'Unable to find tracking details for this Order ID.',
        );
      }

      setTrackingData(data);
    } catch (err) {
      setError(err.message || 'Could not reach the tracking server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const stepIndex =
    typeof trackingData?.step_index === 'number' ? trackingData.step_index : -1;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
        className="modal-backdrop items-end justify-center p-2 sm:items-center sm:p-4"
      >
        <motion.div
          initial={{ y: 50, scale: 0.95 }}
          animate={{ y: 0, scale: 1 }}
          exit={{ y: 20, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-8"
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-mist text-ink transition-colors hover:bg-ink hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-white">
              <Package className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="type-h3">Track Order</h3>
              <p className="type-meta">Enter Order ID, Payment ID, or AWB number</p>
            </div>
          </div>

          {!trackingData ? (
            <form onSubmit={handleTrack} className="flex flex-col gap-4" noValidate>
              <div>
                <label htmlFor="track-order-id" className="field-label">
                  Order / Payment / AWB ID
                </label>
                <input
                  id="track-order-id"
                  type="text"
                  value={orderId}
                  onChange={(e) => {
                    setOrderId(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. order_Q123abc or pay_..."
                  className="field"
                  required
                />
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-block"
              >
                {loading ? 'Searching...' : 'Track Package'} <Search className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <div className="w-full rounded-2xl border border-line bg-offwhite/60 p-4 text-center sm:p-5">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white">
                {stepIndex >= 2 ? (
                  <Truck className="h-6 w-6" />
                ) : (
                  <Package className="h-6 w-6" />
                )}
              </div>

              <h4 className="type-h4 break-words">{trackingData.order_id}</h4>
              <p className="mt-1.5 break-words text-xs font-bold uppercase tracking-widest text-ink">
                {trackingData.status}
              </p>

              {/* 4-Step Visual Progress Bar */}
              {stepIndex >= 0 && (
                <div className="my-5 grid grid-cols-4 gap-1.5">
                  {TIMELINE_STEPS.map((step, i) => {
                    const done = i <= stepIndex;
                    return (
                      <div key={step.label} className="flex flex-col items-center gap-1.5">
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold ${
                            done
                              ? 'border-ink bg-ink text-white'
                              : 'border-line bg-white text-subtle'
                          }`}
                        >
                          {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                        </div>
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider ${
                            done ? 'text-ink' : 'text-subtle'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="type-body-sm mt-2 break-words">{trackingData.message}</p>

              {/* Courier & AWB Details */}
              {(trackingData.courier_name || trackingData.awb_number) && (
                <div className="mt-4 space-y-1.5 rounded-xl border border-line bg-white p-3 text-left text-xs">
                  {trackingData.courier_name && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-subtle">Courier Partner</span>
                      <span className="font-bold text-ink">{trackingData.courier_name}</span>
                    </div>
                  )}
                  {trackingData.awb_number && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-subtle">AWB / Tracking ID</span>
                      <button
                        type="button"
                        onClick={() => handleCopyAwb(trackingData.awb_number)}
                        className="inline-flex items-center gap-1 font-bold text-ink hover:underline"
                        title="Copy AWB number"
                      >
                        {trackingData.awb_number}
                        {copiedAwb ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-subtle" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {trackingData.updated_at && (
                <p className="mt-3 text-[10px] text-subtle">
                  Last updated: {trackingData.updated_at}
                </p>
              )}

              {trackingData.tracking_url && (
                <a
                  href={trackingData.tracking_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-block mt-4"
                >
                  Track Live on Courier Site <ExternalLink className="h-4 w-4" />
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setTrackingData(null);
                  setError('');
                  setCopiedAwb(false);
                }}
                className="btn btn-outline btn-block mt-3"
              >
                Track another order
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default TrackOrder;