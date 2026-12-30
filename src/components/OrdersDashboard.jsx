import React, { useEffect, useMemo, useState } from 'react';
import {
  Package,
  Download,
  RefreshCcw,
  CheckCircle,
  Clock,
  Lock,
  Loader2,
  AlertCircle,
  XCircle,
  Truck,
  FileText,
  Tag,
  Edit3,
  X,
  ExternalLink,
  Search,
  Send,
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const ADMIN_SESSION_KEY = 'niovel_admin_session';

const COURIER_PRESETS = [
  'Delhivery',
  'DTDC',
  'Blue Dart',
  'India Post',
  'Xpressbees',
  'Shadowfax',
];

const STATUS_OPTIONS = [
  { value: 'paid', label: 'Confirmed & Paid' },
  { value: 'packed', label: 'Packed & Ready' },
  { value: 'shipped', label: 'Shipped / In Transit' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const getSessionValue = (key) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

const setSessionValue = (key, value) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in restricted browser modes
  }
};

const removeSessionValue = (key) => {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Ignore storage errors in restricted browser modes
  }
};

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// RFC-4180 cell escaping with formula-injection neutralization for Excel / Sheets
const escapeCsvCell = (rawValue) => {
  if (rawValue === null || rawValue === undefined) return '""';
  let value = String(rawValue);
  if (/^[=+\-@\t\r]/.test(value)) {
    value = `'${value}`;
  }
  return `"${value.replace(/"/g, '""')}"`;
};

const getOrderAmountRupees = (order) => {
  if (typeof order?.amount_paise === 'number' && Number.isFinite(order.amount_paise) && order.amount_paise > 0) {
    return order.amount_paise / 100;
  }
  const qty = Number(order?.quantity) || 1;
  return qty === 2 ? 1098 : qty * 579;
};

const renderStatusMeta = (statusValue) => {
  const normalized = String(statusValue || '').trim().toLowerCase();
  if (normalized === 'failed' || normalized === 'signature_failed' || normalized === 'cancelled') {
    return {
      label: normalized === 'cancelled' ? 'Cancelled' : statusValue || 'Failed',
      className: 'text-red-600 bg-red-50 border-red-200',
      Icon: XCircle,
    };
  }
  if (normalized === 'created' || normalized === 'processing' || normalized === 'pending') {
    return {
      label: normalized === 'created' ? 'Payment Pending' : statusValue || 'Pending',
      className: 'text-amber-700 bg-amber-50 border-amber-200',
      Icon: AlertCircle,
    };
  }
  if (normalized === 'packed') {
    return {
      label: 'Packed',
      className: 'text-indigo-700 bg-indigo-50 border-indigo-200',
      Icon: Package,
    };
  }
  if (normalized === 'shipped') {
    return {
      label: 'Shipped',
      className: 'text-blue-700 bg-blue-50 border-blue-200',
      Icon: Truck,
    };
  }
  if (normalized === 'delivered') {
    return {
      label: 'Delivered',
      className: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      Icon: CheckCircle,
    };
  }
  if (normalized === 'enquiry') {
    return {
      label: 'Enquiry',
      className: 'text-ink bg-mist border-line',
      Icon: AlertCircle,
    };
  }
  return {
    label: normalized === 'paid' ? 'Paid' : statusValue || 'Confirmed',
    className: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    Icon: CheckCircle,
  };
};

// Opens a clean print-ready popup for GST Tax Invoice (CGST+SGST for intra-state, IGST for inter-state)
const openGstInvoicePrint = (order, seller) => {
  const totalInr = getOrderAmountRupees(order);
  const qty = Number(order.quantity) || 1;
  const gstRate = Number(seller?.gst_rate) || 18;
  const taxableTotal = Number((totalInr / (1 + gstRate / 100)).toFixed(2));
  const totalTax = Number((totalInr - taxableTotal).toFixed(2));
  const unitTaxable = Number((taxableTotal / qty).toFixed(2));

  const sellerState = (seller?.state || 'Gujarat').trim();
  const buyerState = (order.state || '').trim();
  const isIntraState =
    Boolean(buyerState) && sellerState.toLowerCase() === buyerState.toLowerCase();

  const cgst = isIntraState ? Number((totalTax / 2).toFixed(2)) : 0;
  const sgst = isIntraState ? Number((totalTax - cgst).toFixed(2)) : 0;
  const igst = isIntraState ? 0 : totalTax;

  const invoiceNo = order.invoice_number || `NL-${String(order.order_id || 'ORD').slice(-6).toUpperCase()}`;
  const invoiceDate = (order.created_at || order.logged_at || new Date().toISOString()).slice(0, 10);
  const buyerAddress = [order.address, order.city, order.state].filter(Boolean).join(', ') + (order.pincode ? ` - ${order.pincode}` : '');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>GST Tax Invoice — ${escapeHtml(invoiceNo)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0; padding: 24px; background: #fff; }
    .sheet { max-width: 780px; margin: 0 auto; border: 1.5px solid #111; padding: 24px; }
    .top { display: flex; justify-content: space-between; gap: 16px; border-bottom: 1.5px solid #111; padding-bottom: 14px; }
    .brand { font-size: 22px; font-weight: 700; letter-spacing: 2px; margin: 0 0 4px; }
    .muted { color: #555; font-size: 12px; line-height: 1.5; margin: 0; }
    .inv-title { text-align: right; }
    .inv-title h2 { margin: 0; font-size: 18px; letter-spacing: 1px; text-transform: uppercase; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; padding-bottom: 14px; border-bottom: 1px solid #ddd; font-size: 12.5px; }
    .box-label { font-size: 10px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; color: #666; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12.5px; }
    th, td { border: 1px solid #ccc; padding: 8px 10px; text-align: left; }
    th { background: #111; color: #fff; font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; }
    .num { text-align: right; white-space: nowrap; }
    .totals { margin-top: 14px; margin-left: auto; width: 320px; border-collapse: collapse; font-size: 12.5px; }
    .totals td { border: 1px solid #ddd; padding: 6px 10px; }
    .grand td { background: #111; color: #fff; font-weight: 700; font-size: 13.5px; border-color: #111; }
    .footer { margin-top: 24px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 11px; color: #555; border-top: 1px solid #ddd; padding-top: 12px; }
    .no-print { text-align: right; margin: 0 auto 14px; max-width: 780px; }
    .print-btn { background: #111; color: #fff; border: none; padding: 10px 18px; border-radius: 999px; font-weight: 700; cursor: pointer; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
      .sheet { border: 1px solid #111; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="sheet">
    <div class="top">
      <div>
        <h1 class="brand">${escapeHtml(seller?.trade_name || 'NIOVEL LAB')}</h1>
        ${seller?.legal_name ? `<p class="muted"><strong>${escapeHtml(seller.legal_name)}</strong></p>` : ''}
        <p class="muted">${escapeHtml(seller?.address || 'Configure SELLER_ADDRESS in Render Environment Variables')}${seller?.pincode ? ` - ${escapeHtml(seller.pincode)}` : ''}</p>
        <p class="muted">State: ${escapeHtml(sellerState)} | Email: ${escapeHtml(seller?.email || 'niovellab@gmail.com')}${seller?.phone ? ` | Ph: ${escapeHtml(seller.phone)}` : ''}</p>
        <p class="muted"><strong>GSTIN:</strong> ${escapeHtml(seller?.gstin || 'NOT CONFIGURED (Set SELLER_GSTIN in Render)')}</p>
      </div>
      <div class="inv-title">
        <h2>Tax Invoice</h2>
        <p class="muted" style="margin-top:6px;"><strong>Invoice No:</strong> ${escapeHtml(invoiceNo)}</p>
        <p class="muted"><strong>Date:</strong> ${escapeHtml(invoiceDate)}</p>
        <p class="muted"><strong>Order ID:</strong> ${escapeHtml(order.order_id || '—')}</p>
        ${order.payment_id ? `<p class="muted"><strong>Payment ID:</strong> ${escapeHtml(order.payment_id)}</p>` : ''}
      </div>
    </div>

    <div class="meta-grid">
      <div>
        <div class="box-label">Bill To / Ship To</div>
        <div><strong>${escapeHtml(order.name || 'Customer')}</strong></div>
        <div style="margin-top:3px;line-height:1.45;">${escapeHtml(buyerAddress || '—')}</div>
        <div style="margin-top:3px;">Mobile: ${escapeHtml(order.phone || '—')}</div>
        ${order.email ? `<div>Email: ${escapeHtml(order.email)}</div>` : ''}
      </div>
      <div>
        <div class="box-label">Dispatch &amp; Supply Details</div>
        <div><strong>Place of Supply:</strong> ${escapeHtml(buyerState || 'India')}</div>
        <div><strong>Payment Mode:</strong> Prepaid (Razorpay Online)</div>
        <div><strong>Shipping:</strong> Free Prepaid Delivery</div>
        ${order.courier_name ? `<div><strong>Courier:</strong> ${escapeHtml(order.courier_name)}</div>` : ''}
        ${order.awb_number ? `<div><strong>AWB / Tracking:</strong> ${escapeHtml(order.awb_number)}</div>` : ''}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:42px;">#</th>
          <th>Product Description</th>
          <th style="width:92px;">HSN</th>
          <th class="num" style="width:55px;">Qty</th>
          <th class="num" style="width:95px;">Taxable Rate</th>
          <th class="num" style="width:105px;">Taxable Value</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>1</td>
          <td>
            <strong>Niovel Lab Intensive Dark Spot &amp; Pore Refining Night Gel-Cream (50 ml)</strong><br />
            <span style="font-size:11px;color:#555;">Tranexamic Acid 2.5% + Niacinamide 4% (Pack of ${qty})</span>
          </td>
          <td>${escapeHtml(seller?.hsn || '33049910')}</td>
          <td class="num">${qty}</td>
          <td class="num">₹${unitTaxable.toFixed(2)}</td>
          <td class="num">₹${taxableTotal.toFixed(2)}</td>
        </tr>
      </tbody>
    </table>

    <table class="totals">
      <tr>
        <td>Taxable Amount</td>
        <td class="num">₹${taxableTotal.toFixed(2)}</td>
      </tr>
      ${
        isIntraState
          ? `<tr><td>CGST (${(gstRate / 2).toFixed(1)}%)</td><td class="num">₹${cgst.toFixed(2)}</td></tr>
             <tr><td>SGST (${(gstRate / 2).toFixed(1)}%)</td><td class="num">₹${sgst.toFixed(2)}</td></tr>`
          : `<tr><td>IGST (${gstRate.toFixed(1)}%)</td><td class="num">₹${igst.toFixed(2)}</td></tr>`
      }
      <tr>
        <td>Shipping Charges</td>
        <td class="num">₹0.00 (Free)</td>
      </tr>
      <tr class="grand">
        <td>Grand Total (Incl. GST)</td>
        <td class="num">₹${totalInr.toFixed(2)}</td>
      </tr>
    </table>

    <div class="footer">
      <div>
        <div><strong>Declaration:</strong> Prices are inclusive of applicable GST.</div>
        <div>This is a computer-generated Tax Invoice and does not require a physical signature.</div>
      </div>
      <div style="text-align:right;">
        <div><strong>For ${escapeHtml(seller?.trade_name || 'Niovel Lab')}</strong></div>
        <div style="margin-top:4px;">Authorized Signatory</div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=880,height=900');
  if (!win) {
    alert('Please allow pop-ups for this site to print the GST Tax Invoice.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
};

// Opens a clean 4x6 Prepaid Shipping Label print popup
const openShippingLabelPrint = (order, seller) => {
  const qty = Number(order.quantity) || 1;
  const weightGrams = qty * 120;
  const orderDate = (order.created_at || order.logged_at || new Date().toISOString()).slice(0, 10);

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Shipping Label — ${escapeHtml(order.order_id || 'Order')}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0; padding: 20px; background: #f4f4f5; }
    .no-print { text-align: center; margin-bottom: 14px; }
    .print-btn { background: #111; color: #fff; border: none; padding: 10px 18px; border-radius: 999px; font-weight: 700; cursor: pointer; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; }
    .label { width: 4in; min-height: 5.8in; margin: 0 auto; background: #fff; border: 2px solid #111; padding: 14px; display: flex; flex-direction: column; justify-content: space-between; }
    .banner { background: #111; color: #fff; text-align: center; padding: 8px; font-weight: 800; font-size: 14px; letter-spacing: 1.5px; text-transform: uppercase; }
    .sub-banner { text-align: center; font-size: 10px; font-weight: 700; letter-spacing: 1px; border: 1.5px solid #111; border-top: none; padding: 4px; text-transform: uppercase; }
    .section { border-bottom: 1.5px dashed #111; padding: 10px 0; }
    .section:last-child { border-bottom: none; padding-bottom: 0; }
    .tag { font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #555; margin-bottom: 4px; }
    .cust-name { font-size: 16px; font-weight: 800; margin: 0 0 4px; }
    .addr { font-size: 13px; line-height: 1.45; margin: 0; }
    .pin { font-size: 20px; font-weight: 900; letter-spacing: 2px; margin-top: 6px; }
    .phone { font-size: 13px; font-weight: 700; margin-top: 4px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 11.5px; }
    .small { font-size: 11px; line-height: 1.4; color: #333; }
    @media print {
      body { padding: 0; background: #fff; }
      .no-print { display: none; }
      .label { border: 2px solid #111; margin: 0; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="print-btn" onclick="window.print()">Print 4x6 Shipping Label</button>
  </div>
  <div class="label">
    <div>
      <div class="banner">PREPAID — DO NOT COLLECT CASH</div>
      <div class="sub-banner">NIOVEL LAB DIRECT ORDER • HANDLE WITH CARE</div>

      <div class="section">
        <div class="tag">Deliver To:</div>
        <p class="cust-name">${escapeHtml(order.name || 'Customer')}</p>
        <p class="addr">${escapeHtml(order.address || '—')}</p>
        <p class="addr">${escapeHtml([order.city, order.state].filter(Boolean).join(', '))}</p>
        <div class="pin">PIN: ${escapeHtml(order.pincode || '—')}</div>
        <div class="phone">Mobile: ${escapeHtml(order.phone || '—')}</div>
      </div>

      <div class="section">
        <div class="grid">
          <div>
            <div class="tag">Order ID</div>
            <strong>${escapeHtml(order.order_id || '—')}</strong>
          </div>
          <div>
            <div class="tag">Date</div>
            <strong>${escapeHtml(orderDate)}</strong>
          </div>
          <div>
            <div class="tag">Contents</div>
            <strong>Dark Spot Gel-Cream (50ml) × ${qty}</strong>
          </div>
          <div>
            <div class="tag">Approx. Weight</div>
            <strong>${weightGrams} g</strong>
          </div>
          ${
            order.courier_name
              ? `<div><div class="tag">Courier</div><strong>${escapeHtml(order.courier_name)}</strong></div>`
              : ''
          }
          ${
            order.awb_number
              ? `<div><div class="tag">AWB / Tracking</div><strong>${escapeHtml(order.awb_number)}</strong></div>`
              : ''
          }
        </div>
      </div>
    </div>

    <div class="section">
      <div class="tag">If Undelivered, Return To:</div>
      <div class="small">
        <strong>${escapeHtml(seller?.trade_name || 'Niovel Lab')}</strong><br />
        ${escapeHtml(seller?.address || 'Configure SELLER_ADDRESS in Render Environment Variables')}${seller?.pincode ? ` - ${escapeHtml(seller.pincode)}` : ''}<br />
        Email: ${escapeHtml(seller?.email || 'niovellab@gmail.com')}${seller?.phone ? ` • Ph: ${escapeHtml(seller.phone)}` : ''}
      </div>
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=520,height=760');
  if (!win) {
    alert('Please allow pop-ups for this site to print the Shipping Label.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
};

const OrdersDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [seller, setSeller] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');

  // Filters & search
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'orders' | 'enquiries'
  const [searchQuery, setSearchQuery] = useState('');

  // Edit tracking/status modal state
  const [editingOrder, setEditingOrder] = useState(null);
  const [editForm, setEditForm] = useState({
    status: 'packed',
    courier_name: '',
    awb_number: '',
    tracking_url: '',
    tracking_note: '',
    notify_customer: true,
  });
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');
  const [updateError, setUpdateError] = useState('');

  // Gate state
  const [password, setPassword] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [booting, setBooting] = useState(() => Boolean(getSessionValue(ADMIN_SESSION_KEY)));

  const requestOrders = async (pass) => {
    setLoading(true);
    setFetchError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/orders`, {
        headers: { 'X-Admin-Password': pass },
      });

      if (res.status === 401) {
        return { ok: false, unauthorized: true, error: 'Incorrect password. Please try again.' };
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        const message = data.error || data.detail || 'Could not load orders from server.';
        setFetchError(message);
        return { ok: false, unauthorized: false, error: message };
      }

      const list = Array.isArray(data.orders) ? [...data.orders].reverse() : [];
      setOrders(list);
      if (data.seller) setSeller(data.seller);
      return { ok: true, unauthorized: false, error: '' };
    } catch (err) {
      console.error('Failed to load orders', err);
      const message = 'Network error while reaching the orders server. Please try again.';
      setFetchError(message);
      return { ok: false, unauthorized: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = getSessionValue(ADMIN_SESSION_KEY);
    if (!saved) return;

    requestOrders(saved).then((result) => {
      if (result.ok) {
        setAdminPassword(saved);
      } else {
        removeSessionValue(ADMIN_SESSION_KEY);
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
    const result = await requestOrders(entered);
    if (!result.ok) {
      setAuthError(result.error || 'Incorrect password. Please try again.');
      return;
    }

    setSessionValue(ADMIN_SESSION_KEY, entered);
    setAdminPassword(entered);
    setPassword('');
  };

  const handleLock = () => {
    removeSessionValue(ADMIN_SESSION_KEY);
    setAdminPassword('');
    setPassword('');
    setAuthError('');
    setFetchError('');
    setOrders([]);
    setSeller(null);
    setEditingOrder(null);
  };

  const handleRefresh = async () => {
    const result = await requestOrders(adminPassword);
    if (result.unauthorized) {
      handleLock();
      setAuthError('Session expired. Please sign in again.');
    }
  };

  const openEditModal = (order) => {
    const currentStatus = String(order.status || 'paid').toLowerCase();
    const validStatus = STATUS_OPTIONS.some((opt) => opt.value === currentStatus)
      ? currentStatus
      : 'paid';
    setEditingOrder(order);
    setEditForm({
      status: validStatus,
      courier_name: order.courier_name || '',
      awb_number: order.awb_number || '',
      tracking_url: order.tracking_url || '',
      tracking_note: order.tracking_note || '',
      notify_customer: true,
    });
    setUpdateError('');
    setUpdateMessage('');
  };

  const handleSaveOrderUpdate = async (e) => {
    e.preventDefault();
    if (!editingOrder?.order_id) return;

    setSavingUpdate(true);
    setUpdateError('');
    setUpdateMessage('');

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/update-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Password': adminPassword,
        },
        body: JSON.stringify({
          order_id: editingOrder.order_id,
          ...editForm,
        }),
      });

      if (res.status === 401) {
        handleLock();
        setAuthError('Session expired. Please sign in again.');
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.detail || 'Could not update order.');
      }

      setUpdateMessage(
        data.email_queued
          ? 'Order updated & customer email queued!'
          : 'Order status & tracking updated!',
      );
      await requestOrders(adminPassword);
      setTimeout(() => {
        setEditingOrder(null);
        setUpdateMessage('');
      }, 700);
    } catch (err) {
      setUpdateError(err.message || 'Failed to save update.');
    } finally {
      setSavingUpdate(false);
    }
  };

  // Summary metrics
  const metrics = useMemo(() => {
    const onlyOrders = orders.filter((o) => o.type !== 'enquiry');
    const confirmedOrders = onlyOrders.filter((o) =>
      ['paid', 'placed', 'packed', 'shipped', 'delivered'].includes(String(o.status || '').toLowerCase()),
    );
    const toDispatch = onlyOrders.filter((o) =>
      ['paid', 'placed', 'packed'].includes(String(o.status || '').toLowerCase()),
    );
    const shippedOrDone = onlyOrders.filter((o) =>
      ['shipped', 'delivered'].includes(String(o.status || '').toLowerCase()),
    );
    const revenue = confirmedOrders.reduce((sum, o) => sum + getOrderAmountRupees(o), 0);

    return {
      totalOrders: onlyOrders.length,
      toDispatch: toDispatch.length,
      shippedOrDone: shippedOrDone.length,
      revenue,
      enquiries: orders.length - onlyOrders.length,
    };
  }, [orders]);

  // Filtered rows
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((row) => {
      if (filterTab === 'orders' && row.type === 'enquiry') return false;
      if (filterTab === 'enquiries' && row.type !== 'enquiry') return false;
      if (!q) return true;
      const haystack = [
        row.order_id,
        row.payment_id,
        row.invoice_number,
        row.name,
        row.phone,
        row.email,
        row.city,
        row.state,
        row.pincode,
        row.awb_number,
        row.courier_name,
        row.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [orders, filterTab, searchQuery]);

  // RFC-4180 compliant CSV download using UTF-8 BOM + Blob for Excel/Sheets safety
  const downloadCSV = () => {
    if (filteredRows.length === 0) return;

    const headers = [
      'Invoice No',
      'Order ID',
      'Type',
      'Method',
      'Name',
      'Phone',
      'Email',
      'Address',
      'City',
      'State',
      'Pincode',
      'Quantity',
      'Status',
      'Courier',
      'AWB / Tracking ID',
      'Tracking URL',
      'Time',
      'Payment ID',
      'Amount (INR)',
      'Message',
    ];

    const headerLine = headers.map(escapeCsvCell).join(',');
    const rows = filteredRows.map((o) => {
      const amountInr = o.type === 'enquiry' ? '' : getOrderAmountRupees(o).toFixed(2);
      const qty = o.type === 'enquiry' ? '' : (o.quantity ?? 1);

      const cells = [
        o.invoice_number || '',
        o.order_id || '',
        o.type || '',
        o.method || '',
        o.name || '',
        o.phone || '',
        o.email || '',
        o.address || '',
        o.city || '',
        o.state || '',
        o.pincode || '',
        qty,
        o.status || '',
        o.courier_name || '',
        o.awb_number || '',
        o.tracking_url || '',
        o.updated_at || o.logged_at || '',
        o.payment_id || '',
        amountInr,
        o.message || '',
      ];

      return cells.map(escapeCsvCell).join(',');
    });

    const csvContent = `\uFEFF${[headerLine, ...rows].join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `niovel_lab_orders_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-offwhite">
        <Loader2 className="h-8 w-8 animate-spin text-ink" />
      </div>
    );
  }

  if (!adminPassword) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-offwhite px-4 py-10">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-[0_15px_50px_rgba(0,0,0,0.06)] sm:p-8"
        >
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="type-h3 text-center">Admin Access</h1>
          <p className="type-body-sm mt-1 text-center">
            Enter the admin password to manage orders, tracking &amp; GST invoices.
          </p>

          <div className="mt-6">
            <label htmlFor="admin-password" className="field-label">Admin Password</label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (authError) setAuthError('');
              }}
              placeholder="Admin Password"
              autoComplete="current-password"
              className={`field ${authError ? 'border-red-400 focus:border-red-400' : ''}`}
            />
            {authError && (
              <p className="mt-1.5 px-1 text-[11px] font-semibold text-red-500">{authError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-block mt-4"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Verifying…' : 'Unlock Dashboard'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-offwhite px-4 py-8 text-ink sm:px-6 md:p-10">
      <div className="mx-auto w-full max-w-7xl">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="type-h2">Niovel Lab — Admin Orders</h1>
            <p className="type-meta mt-1">
              Update live tracking, print GST Tax Invoices &amp; 4×6 Shipping Labels, and export CSV.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button type="button" onClick={handleLock} className="btn btn-quiet">
              <Lock className="h-3.5 w-3.5" /> Lock
            </button>
            <button type="button" onClick={handleRefresh} disabled={loading} className="btn btn-quiet">
              <RefreshCcw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={downloadCSV}
              disabled={filteredRows.length === 0}
              className="btn btn-primary"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>

        {/* GST Seller Setup Reminder Banner (only if SELLER_GSTIN or SELLER_ADDRESS not yet set in Render) */}
        {seller && !seller.gst_configured && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <strong>Invoice Setup Note:</strong> Set{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">SELLER_GSTIN</code>{' '}
            and{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">SELLER_ADDRESS</code>{' '}
            in your Render Environment Variables so printed GST Invoices &amp; Shipping Labels show your exact details.
          </div>
        )}

        {/* KPI Cards */}
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-subtle">Total Orders</p>
            <p className="mt-1 font-serif text-2xl font-bold text-ink">{metrics.totalOrders}</p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-subtle">To Pack / Dispatch</p>
            <p className="mt-1 font-serif text-2xl font-bold text-ink">{metrics.toDispatch}</p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-subtle">Shipped / Delivered</p>
            <p className="mt-1 font-serif text-2xl font-bold text-ink">{metrics.shippedOrDone}</p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-subtle">Confirmed Revenue</p>
            <p className="mt-1 font-serif text-2xl font-bold text-ink">
              ₹{metrics.revenue.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Filter Tabs & Search */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: `All (${orders.length})` },
              { id: 'orders', label: `Orders (${metrics.totalOrders})` },
              { id: 'enquiries', label: `Enquiries (${metrics.enquiries})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`pill ${filterTab === tab.id ? 'pill-active' : 'pill-outline'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Order ID, name, phone, AWB..."
              className="field pl-10"
            />
          </div>
        </div>

        {fetchError && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {fetchError}
          </div>
        )}

        {/* Orders Table */}
        {loading && orders.length === 0 ? (
          <div className="type-body py-20 text-center">Loading orders...</div>
        ) : filteredRows.length === 0 ? (
          <div className="card-shell text-center">
            <Package className="mx-auto mb-3 h-12 w-12 text-ink" />
            <h3 className="type-h3">No matching records found</h3>
            <p className="type-meta mt-1">Try clearing your search filter or place a test order.</p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto rounded-2xl border border-line bg-white shadow-xl">
            <table className="w-full min-w-[920px] border-collapse text-left text-xs">
              <thead>
                <tr className="bg-ink font-semibold uppercase tracking-wider text-white">
                  <th className="p-3 sm:p-4">Order / Invoice</th>
                  <th className="p-3 sm:p-4">Customer</th>
                  <th className="p-3 sm:p-4">Shipping Address / Message</th>
                  <th className="p-3 sm:p-4">Pack &amp; Amount</th>
                  <th className="p-3 sm:p-4">Status &amp; Tracking</th>
                  <th className="p-3 sm:p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredRows.map((order, idx) => {
                  const isEnquiry = order.type === 'enquiry';
                  const statusMeta = renderStatusMeta(isEnquiry ? 'enquiry' : order.status);
                  const StatusIcon = statusMeta.Icon;
                  const rowKey = `${order.order_id || order.payment_id || 'row'}-${order.logged_at || idx}-${idx}`;
                  const amountInr = isEnquiry ? '' : `₹${getOrderAmountRupees(order).toLocaleString('en-IN')}`;

                  return (
                    <tr key={rowKey} className="transition-colors hover:bg-mist/60">
                      <td className="p-3 align-top sm:p-4">
                        <span className="block font-bold text-ink">
                          {order.order_id || (isEnquiry ? 'ENQUIRY' : 'N/A')}
                        </span>
                        {order.invoice_number && !isEnquiry && (
                          <span className="mt-0.5 block text-[10px] font-semibold text-muted">
                            Inv: {order.invoice_number}
                          </span>
                        )}
                        {order.payment_id && (
                          <span className="mt-0.5 block text-[10px] text-subtle">
                            Pay: {order.payment_id}
                          </span>
                        )}
                        <span className="mt-1 flex items-center gap-1 text-[10px] text-subtle">
                          <Clock className="h-3 w-3" /> {order.created_at || order.logged_at || '—'}
                        </span>
                      </td>

                      <td className="p-3 align-top sm:p-4">
                        <p className="text-sm font-bold text-ink">{order.name || '—'}</p>
                        <p className="text-xs text-muted">{order.phone || ''}</p>
                        <p className="text-[11px] text-subtle">{order.email || ''}</p>
                      </td>

                      <td className="max-w-xs p-3 align-top sm:p-4">
                        {isEnquiry ? (
                          <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted">
                            {order.message || '—'}
                          </p>
                        ) : (
                          <>
                            <p className="text-xs font-medium leading-relaxed text-ink">
                              {order.address || '—'}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted">
                              {order.city || order.state || order.pincode
                                ? `${order.city || ''}${order.city && order.state ? ', ' : ''}${order.state || ''}${order.pincode ? ` - ${order.pincode}` : ''}`
                                : ''}
                            </p>
                          </>
                        )}
                      </td>

                      <td className="p-3 align-top sm:p-4">
                        {isEnquiry ? (
                          <span className="pill pill-outline">Contact Form</span>
                        ) : (
                          <>
                            <span
                              className={`pill ${order.method === 'cod' ? 'pill-outline' : 'pill-active'}`}
                            >
                              {order.method === 'cod' ? 'Legacy COD' : 'Prepaid'}
                            </span>
                            <p className="mt-1.5 text-xs font-bold text-ink">
                              Pack of {order.quantity ?? 1} • {amountInr}
                            </p>
                          </>
                        )}
                      </td>

                      <td className="p-3 align-top sm:p-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${statusMeta.className}`}
                        >
                          <StatusIcon className="h-3 w-3" /> {statusMeta.label}
                        </span>
                        {!isEnquiry && (order.courier_name || order.awb_number) && (
                          <div className="mt-1.5 space-y-0.5 text-[11px] text-muted">
                            {order.courier_name && (
                              <p className="font-semibold text-ink">{order.courier_name}</p>
                            )}
                            {order.awb_number && <p>AWB: {order.awb_number}</p>}
                            {order.tracking_url && (
                              <a
                                href={order.tracking_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-ink underline"
                              >
                                Track Link <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="p-3 align-top text-right sm:p-4">
                        {!isEnquiry && order.order_id ? (
                          <div className="flex flex-col items-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(order)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-ink bg-ink px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white transition hover:bg-charcoal"
                            >
                              <Edit3 className="h-3 w-3" /> Status / Track
                            </button>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openGstInvoicePrint(order, seller)}
                                title="Print GST Tax Invoice"
                                className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink transition hover:border-ink hover:bg-mist"
                              >
                                <FileText className="h-3 w-3" /> Invoice
                              </button>
                              <button
                                type="button"
                                onClick={() => openShippingLabelPrint(order, seller)}
                                title="Print 4x6 Prepaid Shipping Label"
                                className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink transition hover:border-ink hover:bg-mist"
                              >
                                <Tag className="h-3 w-3" /> Label
                              </button>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-subtle">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Live Status & Tracking Update Modal */}
      {editingOrder && (
        <div
          className="modal-backdrop items-center justify-center p-4"
          onClick={() => !savingUpdate && setEditingOrder(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="modal-panel relative max-h-[92vh] max-w-md overflow-y-auto p-6 shadow-2xl sm:p-7"
          >
            <button
              type="button"
              onClick={() => setEditingOrder(null)}
              disabled={savingUpdate}
              aria-label="Close modal"
              className="btn-icon btn-icon-plain absolute right-4 top-4"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="type-h3 mb-1">Update Order &amp; Tracking</h3>
            <p className="type-meta mb-4">
              {editingOrder.order_id} • {editingOrder.name}
            </p>

            <form onSubmit={handleSaveOrderUpdate} className="space-y-4">
              <div>
                <label htmlFor="edit-status" className="field-label">Order Status</label>
                <select
                  id="edit-status"
                  value={editForm.status}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, status: e.target.value }))}
                  className="field"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="edit-courier" className="field-label">Courier Partner</label>
                <input
                  id="edit-courier"
                  type="text"
                  value={editForm.courier_name}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, courier_name: e.target.value }))
                  }
                  placeholder="e.g. Delhivery, DTDC, Blue Dart"
                  className="field"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {COURIER_PRESETS.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setEditForm((prev) => ({ ...prev, courier_name: name }))}
                      className="rounded-lg border border-line bg-offwhite px-2 py-1 text-[10px] font-semibold text-ink hover:border-ink"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="edit-awb" className="field-label">AWB / Tracking Number</label>
                <input
                  id="edit-awb"
                  type="text"
                  value={editForm.awb_number}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, awb_number: e.target.value }))
                  }
                  placeholder="Enter AWB / Waybill number"
                  className="field"
                />
              </div>

              <div>
                <label htmlFor="edit-url" className="field-label">Tracking URL (Optional)</label>
                <input
                  id="edit-url"
                  type="url"
                  value={editForm.tracking_url}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, tracking_url: e.target.value }))
                  }
                  placeholder="https://www.delhivery.com/track/package/..."
                  className="field"
                />
              </div>

              <div>
                <label htmlFor="edit-note" className="field-label">Customer Note (Optional)</label>
                <input
                  id="edit-note"
                  type="text"
                  value={editForm.tracking_note}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, tracking_note: e.target.value }))
                  }
                  placeholder="e.g. Dispatched from Surat hub, expected in 3 days"
                  className="field"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-offwhite px-3.5 py-2.5 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={editForm.notify_customer}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, notify_customer: e.target.checked }))
                  }
                  className="h-4 w-4 accent-black"
                />
                <span>Send status / tracking update email to customer</span>
              </label>

              {updateError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{updateError}</p>
              )}
              {updateMessage && (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  {updateMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={savingUpdate}
                className="btn btn-primary btn-block"
              >
                {savingUpdate ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                {savingUpdate ? 'Saving Update…' : 'Save & Update Live Tracking'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersDashboard;