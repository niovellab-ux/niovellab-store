// src/components/TrackOrder.jsx
import React, { useState } from 'react';
import { Package, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const TrackOrder = ({ isOpen, onClose }) => {
  const [orderId, setOrderId] = useState('');
  const [trackingData, setTrackingData] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!orderId) return;
    
    setLoading(true);
    try {
      // Future ma ahiya sacho API call thase
      const response = await fetch('http://localhost:8000/api/track-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: orderId }),
      });
      const data = await response.json();
      setTrackingData(data);
    } catch (error) {
      console.error("Tracking Error");
    }
    setLoading(false);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      >
        <motion.div
          initial={{ y: 50, scale: 0.95 }}
          animate={{ y: 0, scale: 1 }}
          exit={{ y: 20, scale: 0.95 }}
          className="relative w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-[#E4E4E7]"
        >
          <button
            onClick={onClose}
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F4F5] text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111111] text-white">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-[#111111]">Track Order</h3>
              <p className="text-xs text-[#71717A]">Enter your order ID (e.g. NL-1234567)</p>
            </div>
          </div>

          {!trackingData ? (
            <form onSubmit={handleTrack} className="flex flex-col gap-4">
              <input
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="Order ID"
                className="w-full rounded-2xl border border-[#D4D4D8] bg-white px-4 py-3 text-sm focus:border-[#111111] focus:outline-none"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#111111] px-4 py-3.5 text-sm font-semibold uppercase tracking-widest text-white transition-colors hover:bg-[#27272A] disabled:opacity-70"
              >
                {loading ? 'Searching...' : 'Track Package'} <Search className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F4F5]">
                <Package className="h-6 w-6 text-[#52525B]" />
              </div>
              <h4 className="text-lg font-bold text-[#111111]">{trackingData.order_id}</h4>
              <p className="mt-1 text-sm font-semibold text-[#52525B] uppercase tracking-wider">{trackingData.status}</p>
              <p className="mt-3 text-xs text-[#52525B] leading-relaxed">{trackingData.message}</p>
              
              <button
                onClick={() => setTrackingData(null)}
                className="mt-5 text-xs font-semibold text-[#111111] underline"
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
