import React, { useEffect, useState } from 'react';
import { Package, Download, RefreshCcw, CheckCircle, Clock, Lock, Loader2 } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// The verified admin password is kept in sessionStorage, so the dashboard stays
// unlocked for the current tab only and is cleared when the tab is closed.
const ADMIN_SESSION_KEY = 'niovel_admin_session';

const OrdersDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  // Gate state
  const [password, setPassword] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [booting, setBooting] = useState(() => Boolean(sessionStorage.getItem(ADMIN_SESSION_KEY)));

  const requestOrders = async (pass) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/orders`, {
        headers: { 'X-Admin-Password': pass },
      });
      if (res.status === 401) return false;

      const data = await res.json();
      if (data.success) {
        setOrders(data.orders.reverse()); // Latest order upar rakhva mate
      }
      return true;
    } catch (err) {
      console.error("Failed to load orders", err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // On first load, re-verify any password stored for this tab session.
  useEffect(() => {
    const saved = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (!saved) return;

    requestOrders(saved).then((ok) => {
      if (ok) {
        setAdminPassword(saved);
      } else {
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
      }
      setBooting(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUnlock = async (e) => {
    e.preventDefault();
    const entered = password.trim();
    if (!entered) {
      setAuthError('Please enter the admin password.');
      return;
    }

    setAuthError('');
    const ok = await requestOrders(entered);
    if (!ok) {
      setAuthError('Incorrect password. Please try again.');
      return;
    }

    sessionStorage.setItem(ADMIN_SESSION_KEY, entered);
    setAdminPassword(entered);
    setPassword('');
  };

  const handleLock = () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    setAdminPassword('');
    setPassword('');
    setAuthError('');
    setOrders([]);
  };

  // CSV / Excel File Download karva mate nu function
  const downloadCSV = () => {
    if (orders.length === 0) return;
    const headers = ["Order ID,Type,Method,Name,Phone,Email,Address,City,State,Pincode,Quantity,Status,Time"];
    const rows = orders.map(o => 
      `"${o.order_id || ''}","${o.type || ''}","${o.method || ''}","${o.name || ''}","${o.phone || ''}","${o.email || ''}","${o.address || ''}","${o.city || ''}","${o.state || ''}","${o.pincode || ''}","${o.quantity || 1}","${o.status || ''}","${o.logged_at || ''}"`
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "niovel_lab_orders.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // — Booting: re-checking a stored session —
  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F7]">
        <Loader2 className="h-8 w-8 animate-spin text-[#111111]" />
      </div>
    );
  }

  // — Locked: password gate (no orders are fetched or rendered before this) —
  if (!adminPassword) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F7] px-4">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm rounded-[2rem] border border-[#E4E4E7] bg-white p-8 shadow-[0_15px_50px_rgba(0,0,0,0.06)]"
        >
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#111111] text-white">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-center font-serif text-2xl font-bold text-[#111111]">Admin Access</h1>
          <p className="mt-1 text-center text-xs text-[#52525B]">
            Enter the admin password to view customer orders.
          </p>

          <div className="mt-6">
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (authError) setAuthError('');
              }}
              placeholder="Admin Password"
              aria-label="Admin password"
              autoComplete="current-password"
              className={`w-full rounded-xl border px-4 py-3 text-sm text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:outline-none focus:ring-1 ${
                authError
                  ? 'border-red-400 focus:border-red-400 focus:ring-red-300'
                  : 'border-[#D4D4D8] bg-white focus:border-[#111111] focus:ring-[#111111]'
              }`}
            />
            {authError && <p className="mt-1.5 px-2 text-[11px] font-semibold text-red-500">{authError}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#111111] py-3.5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Verifying…' : 'Unlock Dashboard'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] p-6 md:p-12 text-[#111111]">
      <div className="mx-auto max-w-7xl">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 border-b border-[#E4E4E7] pb-6">
          <div>
            <h1 className="font-serif text-3xl font-bold">Niovel Lab — Admin Orders</h1>
            <p className="text-xs text-[#52525B] mt-1">Manage and export all incoming website orders.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleLock}
              className="flex items-center gap-2 rounded-full border border-[#D4D4D8] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-[#111111] hover:text-white transition-colors"
            >
              <Lock className="h-3.5 w-3.5" /> Lock / Sign Out
            </button>
            <button
              onClick={() => requestOrders(adminPassword)}
              className="flex items-center gap-2 rounded-full border border-[#D4D4D8] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-[#111111] hover:text-white transition-colors"
            >
              <RefreshCcw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              onClick={downloadCSV}
              className="flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#27272A] transition-colors shadow-md"
            >
              <Download className="h-3.5 w-3.5 text-white" /> Export to Excel (CSV)
            </button>
          </div>
        </div>

        {/* Orders Table */}
        {loading && orders.length === 0 ? (
          <div className="text-center py-20 text-[#52525B]">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-[#E4E4E7] bg-white p-12 text-center">
            <Package className="mx-auto h-12 w-12 text-[#111111] mb-3" />
            <h3 className="font-serif text-xl font-bold">No orders found yet!</h3>
            <p className="text-xs text-[#52525B] mt-1">Place a test order on your website to see it appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-[#E4E4E7] bg-white shadow-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#111111] text-white uppercase tracking-wider font-semibold">
                  <th className="p-4">Order ID / Time</th>
                  <th className="p-4">Customer Details</th>
                  <th className="p-4">Shipping Address</th>
                  <th className="p-4">Payment Method</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {orders.map((order, idx) => (
                  <tr key={idx} className="hover:bg-[#F4F4F5] transition-colors">
                    <td className="p-4 align-top">
                      <span className="font-bold text-[#111111] block">{order.order_id || order.payment_id || 'N/A'}</span>
                      <span className="text-[10px] text-[#71717A] flex items-center gap-1 mt-1">
                        <Clock className="h-3 w-3" /> {order.logged_at}
                      </span>
                    </td>
                    <td className="p-4 align-top">
                      <p className="font-bold text-sm text-[#111111]">{order.name}</p>
                      <p className="text-xs text-[#52525B]">{order.phone}</p>
                      <p className="text-[11px] text-[#71717A]">{order.email}</p>
                    </td>
                    <td className="p-4 align-top max-w-xs">
                      <p className="text-xs text-[#52525B] leading-relaxed">{order.address || 'Online Direct Payment'}</p>
                      <p className="text-[11px] text-[#71717A] mt-0.5">
                        {order.city ? `${order.city}, ${order.state} - ${order.pincode}` : ''}
                      </p>
                    </td>
                    <td className="p-4 align-top">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                        order.method === 'cod' ? 'bg-[#F4F4F5] text-[#111111] border border-[#D4D4D8]' : 'bg-[#111111] text-white border border-[#111111]'
                      }`}>
                        {order.method === 'cod' ? 'Cash on Delivery' : 'Paid Online'}
                      </span>
                      <p className="text-xs font-bold text-[#111111] mt-1.5">Qty: {order.quantity || 1}</p>
                    </td>
                    <td className="p-4 align-top">
                      <span className="flex items-center gap-1 text-emerald-600 font-semibold text-[11px]">
                        <CheckCircle className="h-3.5 w-3.5" /> {order.status || 'Success'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
};

export default OrdersDashboard;
