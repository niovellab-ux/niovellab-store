"""FastAPI backend for Niovel Lab — Prepaid Razorpay payments, Pack of 1/2 pricing,
free Gmail SMTP confirmation & shipping update emails, Admin order & tracking management,
GST invoice seller config, webhooks, enquiries, and live Order Tracking.

Run locally:
    python -m uvicorn main:app --reload --port 8000
"""

import hashlib
import hmac
import html
import json
import os
import re
import smtplib
import ssl
import threading
import time
import urllib.error
import urllib.request
from email.message import EmailMessage
from pathlib import Path

import razorpay
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

# Load environment variables if .env file exists
load_dotenv()

# Razorpay keys & webhook secret (must be configured via environment variables; never hardcoded)
RAZORPAY_KEY_ID = (os.getenv("RAZORPAY_KEY_ID") or "").strip()
RAZORPAY_KEY_SECRET = (os.getenv("RAZORPAY_KEY_SECRET") or "").strip()
RAZORPAY_WEBHOOK_SECRET = (os.getenv("RAZORPAY_WEBHOOK_SECRET") or "").strip()

# Free Gmail SMTP settings (configure via Render/local .env using a 16-char Gmail App Password)
SMTP_HOST = (os.getenv("SMTP_HOST") or "smtp.gmail.com").strip()
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
SMTP_USER = (os.getenv("SMTP_USER") or "").strip()
SMTP_PASS = (os.getenv("SMTP_PASS") or "").strip()
FROM_NAME = (os.getenv("FROM_NAME") or "Niovel Lab").strip()
OWNER_ALERT_EMAIL = (os.getenv("OWNER_ALERT_EMAIL") or SMTP_USER or "niovellab@gmail.com").strip()

# Seller / GST Tax Invoice & Shipping Label configuration (kept securely in env vars)
SELLER_TRADE_NAME = (os.getenv("SELLER_TRADE_NAME") or "Niovel Lab").strip()
SELLER_LEGAL_NAME = (os.getenv("SELLER_LEGAL_NAME") or "").strip()
SELLER_GSTIN = (os.getenv("SELLER_GSTIN") or "").strip().upper()
SELLER_ADDRESS = (os.getenv("SELLER_ADDRESS") or "").strip()
SELLER_STATE = (os.getenv("SELLER_STATE") or "Gujarat").strip()
SELLER_PINCODE = (os.getenv("SELLER_PINCODE") or "").strip()
SELLER_PHONE = (os.getenv("SELLER_PHONE") or "").strip()
SELLER_EMAIL = (os.getenv("SELLER_EMAIL") or OWNER_ALERT_EMAIL or "niovellab@gmail.com").strip()
SELLER_HSN = (os.getenv("SELLER_HSN") or "33049910").strip()
SELLER_GST_RATE = float(os.getenv("SELLER_GST_RATE", "18"))

# Optional Shiprocket API credentials (if omitted, orders default to manual dispatch)
SHIPROCKET_EMAIL = (os.getenv("SHIPROCKET_EMAIL") or "").strip()
SHIPROCKET_PASSWORD = (os.getenv("SHIPROCKET_PASSWORD") or "").strip()
SHIPROCKET_PICKUP_LOCATION = (os.getenv("SHIPROCKET_PICKUP_LOCATION") or "Primary").strip()

# Optional PostgreSQL connection URL for persistent production storage
DATABASE_URL = (os.getenv("DATABASE_URL") or "").strip()

# Admin dashboard gate (set ADMIN_PASSWORD in .env). Never returned in any API response.
ADMIN_PASSWORD = (os.getenv("ADMIN_PASSWORD") or "").strip()

# Server-side pricing (rupees). Strictly capped at max 2 bottles per order.
UNIT_PRICE_INR = int(os.getenv("PRODUCT_PRICE_INR", "579"))
PACK_OF_2_PRICE_INR = int(os.getenv("PACK_OF_2_PRICE_INR", "1098"))
MAX_QUANTITY = 2

# Allowed order fulfillment statuses for Admin updates
ALLOWED_ORDER_STATUSES = {
    "created",
    "paid",
    "packed",
    "shipped",
    "delivered",
    "cancelled",
}

# Local JSON fallback when DATABASE_URL is not configured
ORDERS_FILE = Path(os.getenv("ORDERS_FILE", "orders.json"))

FRONTEND_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app = FastAPI(title="Niovel Lab API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------------------------------- #
# Validation helpers
# --------------------------------------------------------------------------- #
PHONE_RE = re.compile(r"^[6-9]\d{9}$")
PINCODE_RE = re.compile(r"^\d{6}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _clean_phone(value: str) -> str:
    value = (value or "").strip()
    if not PHONE_RE.fullmatch(value):
        raise ValueError("Phone number must be a valid 10-digit Indian mobile number")
    return value


def _clean_pincode(value: str) -> str:
    value = (value or "").strip()
    if not PINCODE_RE.fullmatch(value):
        raise ValueError("Pincode must be exactly 6 digits")
    return value


def _clean_email(value: str) -> str:
    value = (value or "").strip()
    if not EMAIL_RE.fullmatch(value):
        raise ValueError("Enter a valid email address")
    return value


def _clean_required(value: str, min_len: int = 1) -> str:
    value = (value or "").strip()
    if len(value) < min_len:
        raise ValueError("Please provide complete details for this field")
    return value


def _clean_optional_url(value: str) -> str:
    value = (value or "").strip()
    if not value:
        return ""
    if not (value.startswith("https://") or value.startswith("http://")):
        value = f"https://{value}"
    return value[:500]


def _get_seller_config() -> dict:
    """Return seller/GST metadata for Admin Invoice & Shipping Label rendering."""
    return {
        "trade_name": SELLER_TRADE_NAME,
        "legal_name": SELLER_LEGAL_NAME,
        "gstin": SELLER_GSTIN,
        "address": SELLER_ADDRESS,
        "state": SELLER_STATE,
        "pincode": SELLER_PINCODE,
        "phone": SELLER_PHONE,
        "email": SELLER_EMAIL,
        "hsn": SELLER_HSN,
        "gst_rate": SELLER_GST_RATE,
        "gst_configured": bool(SELLER_GSTIN and SELLER_ADDRESS),
    }


# --------------------------------------------------------------------------- #
# Persistent PostgreSQL storage (with local JSON fallback)
# --------------------------------------------------------------------------- #
_log_lock = threading.Lock()
_email_dedupe_lock = threading.Lock()
_emailed_order_ids: set[str] = set()
_db_initialized = False


def _get_db_conn():
    import psycopg2

    return psycopg2.connect(DATABASE_URL)


def _init_db_if_needed() -> None:
    global _db_initialized
    if _db_initialized or not DATABASE_URL:
        return
    with _get_db_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS niovel_records (
                    id SERIAL PRIMARY KEY,
                    record_type TEXT,
                    order_id TEXT,
                    payload JSONB NOT NULL,
                    logged_at TEXT NOT NULL
                )
                """
            )
        conn.commit()
    _db_initialized = True


def _log_record(record: dict) -> None:
    """Save record to PostgreSQL if DATABASE_URL is set, else fallback to ORDERS_FILE."""
    logged_at = time.strftime("%Y-%m-%dT%H:%M:%S")
    record = {**record, "logged_at": logged_at}

    if DATABASE_URL:
        try:
            _init_db_if_needed()
            with _get_db_conn() as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        INSERT INTO niovel_records (record_type, order_id, payload, logged_at)
                        VALUES (%s, %s, %s::jsonb, %s)
                        """,
                        (
                            record.get("type"),
                            record.get("order_id"),
                            json.dumps(record, ensure_ascii=False),
                            logged_at,
                        ),
                    )
                conn.commit()
            return
        except Exception as exc:
            print(f"[NiovelLab] PostgreSQL write failed, falling back to file: {exc}")

    try:
        with _log_lock:
            existing = []
            if ORDERS_FILE.exists() and ORDERS_FILE.stat().st_size > 0:
                try:
                    existing = json.loads(ORDERS_FILE.read_text(encoding="utf-8"))
                    if not isinstance(existing, list):
                        existing = []
                except (json.JSONDecodeError, OSError):
                    existing = []
            existing.append(record)
            ORDERS_FILE.write_text(
                json.dumps(existing, indent=2, ensure_ascii=False), encoding="utf-8"
            )
    except OSError as exc:
        print(f"[NiovelLab] Could not write {ORDERS_FILE}: {exc}")


def _fetch_all_records() -> list:
    """Read all records from PostgreSQL if DATABASE_URL is set, else from ORDERS_FILE."""
    if DATABASE_URL:
        _init_db_if_needed()
        with _get_db_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT payload FROM niovel_records ORDER BY id ASC")
                return [row[0] for row in cur.fetchall()]

    if ORDERS_FILE.exists() and ORDERS_FILE.stat().st_size > 0:
        with open(ORDERS_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    return []


def _find_order_records(lookup_key: str) -> list[dict]:
    """Return all saved records matching an order_id, payment_id, or awb_number (oldest -> newest)."""
    needle = (lookup_key or "").strip().lower()
    if not needle:
        return []

    if DATABASE_URL:
        try:
            _init_db_if_needed()
            with _get_db_conn() as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        SELECT payload
                        FROM niovel_records
                        WHERE LOWER(COALESCE(order_id, '')) = %s
                           OR LOWER(COALESCE(payload->>'payment_id', '')) = %s
                           OR LOWER(COALESCE(payload->>'awb_number', '')) = %s
                        ORDER BY id ASC
                        """,
                        (needle, needle, needle),
                    )
                    rows = [row[0] for row in cur.fetchall() if isinstance(row[0], dict)]
                    if rows:
                        # If matched via payment_id or awb_number, pull full history for that order_id too
                        canonical_oid = next(
                            (str(r.get("order_id") or "").strip().lower() for r in rows if r.get("order_id")),
                            "",
                        )
                        if canonical_oid and canonical_oid != needle:
                            cur.execute(
                                """
                                SELECT payload
                                FROM niovel_records
                                WHERE LOWER(COALESCE(order_id, '')) = %s
                                ORDER BY id ASC
                                """,
                                (canonical_oid,),
                            )
                            return [row[0] for row in cur.fetchall() if isinstance(row[0], dict)]
                        return rows
        except Exception as exc:
            print(f"[NiovelLab] PostgreSQL lookup failed, falling back to file: {exc}")

    records = _fetch_all_records()
    canonical_order_id = ""
    for rec in records:
        if not isinstance(rec, dict):
            continue
        rec_order = str(rec.get("order_id") or "").strip().lower()
        rec_payment = str(rec.get("payment_id") or "").strip().lower()
        rec_awb = str(rec.get("awb_number") or "").strip().lower()
        if needle in (rec_order, rec_payment, rec_awb):
            if rec_order:
                canonical_order_id = rec_order
                break

    matches = []
    for rec in records:
        if not isinstance(rec, dict):
            continue
        rec_order = str(rec.get("order_id") or "").strip().lower()
        rec_payment = str(rec.get("payment_id") or "").strip().lower()
        rec_awb = str(rec.get("awb_number") or "").strip().lower()
        if canonical_order_id and rec_order == canonical_order_id:
            matches.append(rec)
        elif needle in (rec_order, rec_payment, rec_awb):
            matches.append(rec)
    return matches


def _merge_single_order_history(matches: list[dict]) -> dict | None:
    """Fold chronological event records for one order into a single latest snapshot."""
    if not matches:
        return None
    merged: dict = {}
    first_logged = None
    last_logged = None
    for rec in matches:
        if not isinstance(rec, dict):
            continue
        logged = rec.get("logged_at")
        if logged:
            if not first_logged:
                first_logged = logged
            last_logged = logged
        for k, v in rec.items():
            # Allow explicit clearing of optional tracking fields during admin updates
            if rec.get("type") == "order_update" and k in (
                "courier_name",
                "awb_number",
                "tracking_url",
                "tracking_note",
            ):
                merged[k] = v
            elif v is not None and v != "":
                merged[k] = v

    if first_logged and not merged.get("created_at"):
        merged["created_at"] = first_logged
    if last_logged:
        merged["updated_at"] = last_logged
        merged["logged_at"] = last_logged
    # Preserve order type as online_order / cod_order instead of internal order_update
    if merged.get("type") == "order_update":
        merged["type"] = "online_order"
    return merged


def _find_latest_order_record(lookup_key: str) -> dict | None:
    """Return merged latest record for an order_id, payment_id, or awb_number."""
    matches = _find_order_records(lookup_key)
    return _merge_single_order_history(matches)


def _merge_records_for_admin(records: list) -> list[dict]:
    """Deduplicate order event logs by order_id so each order appears once with its latest state,
    while keeping all enquiries as separate entries. Returns oldest -> newest."""
    order_groups: dict[str, list[dict]] = {}
    order_first_pos: dict[str, int] = {}
    enquiries: list[tuple[int, dict]] = []

    for idx, rec in enumerate(records):
        if not isinstance(rec, dict):
            continue
        rec_type = str(rec.get("type") or "").strip().lower()
        oid = str(rec.get("order_id") or "").strip()

        if rec_type == "enquiry" or not oid:
            enquiries.append((idx, rec))
            continue

        key = oid.lower()
        if key not in order_groups:
            order_groups[key] = []
            order_first_pos[key] = idx
        order_groups[key].append(rec)

    combined: list[tuple[int, dict]] = []
    invoice_counter = 0

    for key in sorted(order_groups.keys(), key=lambda k: order_first_pos[k]):
        merged = _merge_single_order_history(order_groups[key])
        if not merged:
            continue
        invoice_counter += 1
        if not merged.get("invoice_number"):
            year_str = str(merged.get("created_at") or time.strftime("%Y"))[:4]
            merged["invoice_number"] = f"NL-{year_str}-{invoice_counter:04d}"
        combined.append((order_first_pos[key], merged))

    combined.extend(enquiries)
    combined.sort(key=lambda pair: pair[0])
    return [item for _, item in combined]


# --------------------------------------------------------------------------- #
# Free Gmail SMTP Order Confirmation & Shipping Update Emails
# --------------------------------------------------------------------------- #
def _send_smtp_message(msg: EmailMessage) -> None:
    if SMTP_PORT == 465:
        context = ssl.create_default_context()
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, context=context, timeout=15) as server:
            server.login(SMTP_USER, SMTP_PASS)
            server.send_message(msg)
    else:
        context = ssl.create_default_context()
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as server:
            server.ehlo()
            server.starttls(context=context)
            server.ehlo()
            server.login(SMTP_USER, SMTP_PASS)
            server.send_message(msg)


def _format_amount_inr(order_data: dict) -> str:
    amount_paise = order_data.get("amount_paise")
    if isinstance(amount_paise, (int, float)) and amount_paise > 0:
        rupees = amount_paise / 100
        return f"₹{int(rupees):,}" if rupees.is_integer() else f"₹{rupees:,.2f}"
    qty = int(order_data.get("quantity") or 1)
    return f"₹{_order_total_inr(qty):,}"


def _send_order_emails_sync(order_data: dict) -> None:
    """Send customer confirmation email + owner alert email via free Gmail SMTP."""
    if not SMTP_USER or not SMTP_PASS:
        print("[Email] Skipped order emails (SMTP_USER / SMTP_PASS not configured).")
        return

    order_id = str(order_data.get("order_id") or "N/A")
    payment_id = str(order_data.get("payment_id") or "N/A")
    customer_name = str(order_data.get("name") or "Valued Customer")
    customer_email = str(order_data.get("email") or "").strip()
    customer_phone = str(order_data.get("phone") or "")
    qty = int(order_data.get("quantity") or 1)
    pack_label = f"Pack of {qty}"
    amount_str = _format_amount_inr(order_data)

    full_address = ", ".join(
        part
        for part in [
            order_data.get("address"),
            order_data.get("city"),
            order_data.get("state"),
        ]
        if part
    )
    if order_data.get("pincode"):
        full_address = f"{full_address} - {order_data.get('pincode')}" if full_address else str(order_data.get("pincode"))
    if not full_address:
        full_address = "Address recorded on order"

    safe_name = html.escape(customer_name)
    safe_order_id = html.escape(order_id)
    safe_payment_id = html.escape(payment_id)
    safe_pack = html.escape(pack_label)
    safe_amount = html.escape(amount_str)
    safe_address = html.escape(full_address)
    safe_phone = html.escape(customer_phone)
    safe_email = html.escape(customer_email)

    # 1. Customer Order Confirmation Email
    if customer_email and EMAIL_RE.fullmatch(customer_email):
        try:
            cust_msg = EmailMessage()
            cust_msg["Subject"] = f"Order Confirmed — {order_id} | Niovel Lab"
            cust_msg["From"] = f"{FROM_NAME} <{SMTP_USER}>"
            cust_msg["To"] = customer_email
            cust_msg["Reply-To"] = OWNER_ALERT_EMAIL

            cust_text = (
                f"Hi {customer_name},\n\n"
                f"Thank you for ordering from Niovel Lab! Your prepaid payment has been confirmed.\n\n"
                f"Order Summary:\n"
                f"- Order ID: {order_id}\n"
                f"- Payment ID: {payment_id}\n"
                f"- Item: Intensive Dark Spot Gel-Cream (50 ml) — {pack_label}\n"
                f"- Amount Paid: {amount_str} (Free Shipping)\n"
                f"- Shipping Address: {full_address}\n"
                f"- Mobile: {customer_phone}\n\n"
                f"Your order will be packed and dispatched within 24-48 hours (excluding Sundays & public holidays). "
                f"You can check live status anytime using your Order ID on https://www.niovellab.com.\n\n"
                f"Need help? Just reply to this email at {OWNER_ALERT_EMAIL}.\n\n"
                f"Warm regards,\nNiovel Lab"
            )
            cust_html = f"""<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f7f7f7;font-family:Arial,Helvetica,sans-serif;color:#111111;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e5e5;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#111111;color:#ffffff;padding:24px 28px;text-align:center;">
                <div style="font-size:20px;font-weight:700;letter-spacing:3px;">NIOVEL LAB</div>
                <div style="font-size:11px;letter-spacing:2px;color:#cccccc;margin-top:4px;">ORDER CONFIRMED</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#444444;">
                  Thank you for your order! Your prepaid payment is confirmed and our team is preparing your package for dispatch.
                </p>
                <table width="100%" cellpadding="0" cellspacing="0" style="background:#fafafa;border:1px solid #eeeeee;border-radius:12px;padding:16px;font-size:13px;">
                  <tr><td style="padding:5px 0;color:#666666;">Order ID</td><td style="padding:5px 0;text-align:right;font-weight:700;">{safe_order_id}</td></tr>
                  <tr><td style="padding:5px 0;color:#666666;">Payment ID</td><td style="padding:5px 0;text-align:right;font-weight:600;">{safe_payment_id}</td></tr>
                  <tr><td style="padding:5px 0;color:#666666;">Product</td><td style="padding:5px 0;text-align:right;">Dark Spot Gel-Cream (50 ml) • {safe_pack}</td></tr>
                  <tr><td style="padding:5px 0;color:#666666;">Amount Paid</td><td style="padding:5px 0;text-align:right;font-weight:700;">{safe_amount} (Free Shipping)</td></tr>
                </table>
                <div style="margin-top:18px;padding:14px 16px;border:1px solid #eeeeee;border-radius:12px;font-size:13px;">
                  <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#666666;margin-bottom:6px;">Shipping Address</div>
                  <div style="line-height:1.5;color:#111111;">{safe_address}</div>
                  <div style="margin-top:4px;color:#555555;">Mobile: {safe_phone}</div>
                </div>
                <p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:#555555;">
                  Orders are dispatched within <strong>24–48 hours</strong> (Mon–Sat). For any help, simply reply to this email at <a href="mailto:{html.escape(OWNER_ALERT_EMAIL)}" style="color:#111111;">{html.escape(OWNER_ALERT_EMAIL)}</a>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="background:#fafafa;border-top:1px solid #eeeeee;padding:16px 28px;text-align:center;font-size:11px;color:#777777;">
                Niovel Lab • <a href="https://www.niovellab.com" style="color:#111111;text-decoration:none;">www.niovellab.com</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>"""

            cust_msg.set_content(cust_text)
            cust_msg.add_alternative(cust_html, subtype="html")
            _send_smtp_message(cust_msg)
            print(f"[Email] Customer confirmation sent to {customer_email} for {order_id}")
        except Exception as exc:
            print(f"[Email] Failed sending customer confirmation for {order_id}: {exc}")

    # 2. Owner New Order Alert Email
    if OWNER_ALERT_EMAIL and EMAIL_RE.fullmatch(OWNER_ALERT_EMAIL):
        try:
            owner_msg = EmailMessage()
            owner_msg["Subject"] = f"New Prepaid Order ({amount_str} • {pack_label}) — {customer_name}"
            owner_msg["From"] = f"{FROM_NAME} Alerts <{SMTP_USER}>"
            owner_msg["To"] = OWNER_ALERT_EMAIL
            if customer_email and EMAIL_RE.fullmatch(customer_email):
                owner_msg["Reply-To"] = customer_email

            owner_text = (
                f"NEW PREPAID ORDER RECEIVED!\n\n"
                f"Order ID: {order_id}\n"
                f"Payment ID: {payment_id}\n"
                f"Pack / Qty: {pack_label}\n"
                f"Amount Paid: {amount_str}\n\n"
                f"Customer: {customer_name}\n"
                f"Phone: {customer_phone}\n"
                f"Email: {customer_email}\n\n"
                f"Shipping Address:\n{full_address}\n"
            )
            owner_html = f"""<!doctype html>
<html>
  <body style="font-family:Arial,Helvetica,sans-serif;color:#111111;padding:16px;">
    <h2 style="margin:0 0 12px;">New Prepaid Order — {safe_amount} ({safe_pack})</h2>
    <p style="margin:4px 0;"><strong>Order ID:</strong> {safe_order_id}</p>
    <p style="margin:4px 0;"><strong>Payment ID:</strong> {safe_payment_id}</p>
    <hr style="border:none;border-top:1px solid #e5e5e5;margin:14px 0;" />
    <p style="margin:4px 0;"><strong>Customer:</strong> {safe_name}</p>
    <p style="margin:4px 0;"><strong>Phone:</strong> {safe_phone}</p>
    <p style="margin:4px 0;"><strong>Email:</strong> {safe_email}</p>
    <p style="margin:12px 0 4px;"><strong>Full Shipping Address:</strong></p>
    <div style="background:#f5f5f5;padding:12px;border-radius:8px;font-size:14px;">{safe_address}</div>
  </body>
</html>"""
            owner_msg.set_content(owner_text)
            owner_msg.add_alternative(owner_html, subtype="html")
            _send_smtp_message(owner_msg)
            print(f"[Email] Owner alert sent to {OWNER_ALERT_EMAIL} for {order_id}")
        except Exception as exc:
            print(f"[Email] Failed sending owner alert for {order_id}: {exc}")


def _send_status_update_email_sync(order_data: dict) -> None:
    """Send customer shipping / status update email when Admin updates fulfillment details."""
    if not SMTP_USER or not SMTP_PASS:
        print("[Email] Skipped status update email (SMTP_USER / SMTP_PASS not configured).")
        return

    customer_email = str(order_data.get("email") or "").strip()
    if not customer_email or not EMAIL_RE.fullmatch(customer_email):
        return

    order_id = str(order_data.get("order_id") or "N/A")
    customer_name = str(order_data.get("name") or "Valued Customer")
    status_code = str(order_data.get("status") or "processing").lower()
    courier = str(order_data.get("courier_name") or "").strip()
    awb = str(order_data.get("awb_number") or "").strip()
    tracking_url = str(order_data.get("tracking_url") or "").strip()
    tracking_note = str(order_data.get("tracking_note") or "").strip()

    status_titles = {
        "packed": ("Order Packed & Ready", "Your Niovel Lab order has been hygienically packed and is ready for courier pickup."),
        "shipped": ("Order Shipped!", "Great news! Your Niovel Lab order has been dispatched and is on its way to you."),
        "delivered": ("Order Delivered", "Your Niovel Lab order has been marked as delivered. We hope you love it!"),
        "cancelled": ("Order Cancelled", "Your Niovel Lab order has been cancelled. If a refund applies, it will reflect within 5–7 business days."),
    }
    headline, default_copy = status_titles.get(
        status_code,
        ("Order Status Updated", f"Your order status has been updated to: {status_code.title()}."),
    )
    body_copy = tracking_note or default_copy

    safe_name = html.escape(customer_name)
    safe_order_id = html.escape(order_id)
    safe_headline = html.escape(headline)
    safe_copy = html.escape(body_copy)
    safe_courier = html.escape(courier)
    safe_awb = html.escape(awb)
    safe_url = html.escape(tracking_url, quote=True)

    tracking_rows = ""
    if courier:
        tracking_rows += f'<tr><td style="padding:5px 0;color:#666666;">Courier Partner</td><td style="padding:5px 0;text-align:right;font-weight:700;">{safe_courier}</td></tr>'
    if awb:
        tracking_rows += f'<tr><td style="padding:5px 0;color:#666666;">AWB / Tracking ID</td><td style="padding:5px 0;text-align:right;font-weight:700;">{safe_awb}</td></tr>'

    track_btn_html = ""
    if tracking_url:
        track_btn_html = f'<div style="text-align:center;margin-top:22px;"><a href="{safe_url}" style="display:inline-block;background:#111111;color:#ffffff;padding:12px 24px;border-radius:999px;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">Track Shipment Live</a></div>'

    text_lines = [
        f"Hi {customer_name},",
        "",
        f"{headline} (Order ID: {order_id})",
        body_copy,
        "",
    ]
    if courier:
        text_lines.append(f"Courier Partner: {courier}")
    if awb:
        text_lines.append(f"AWB / Tracking ID: {awb}")
    if tracking_url:
        text_lines.append(f"Live Tracking Link: {tracking_url}")
    text_lines.extend([
        "",
        "You can also track your order anytime on https://www.niovellab.com.",
        f"For any help, reply to {OWNER_ALERT_EMAIL}.",
        "",
        "Warm regards,",
        "Niovel Lab",
    ])

    html_body = f"""<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f7f7f7;font-family:Arial,Helvetica,sans-serif;color:#111111;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e5e5;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#111111;color:#ffffff;padding:24px 28px;text-align:center;">
                <div style="font-size:20px;font-weight:700;letter-spacing:3px;">NIOVEL LAB</div>
                <div style="font-size:11px;letter-spacing:2px;color:#cccccc;margin-top:4px;text-transform:uppercase;">{safe_headline}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
                <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#444444;">{safe_copy}</p>
                <table width="100%" cellpadding="0" cellspacing="0" style="background:#fafafa;border:1px solid #eeeeee;border-radius:12px;padding:16px;font-size:13px;">
                  <tr><td style="padding:5px 0;color:#666666;">Order ID</td><td style="padding:5px 0;text-align:right;font-weight:700;">{safe_order_id}</td></tr>
                  <tr><td style="padding:5px 0;color:#666666;">Current Status</td><td style="padding:5px 0;text-align:right;font-weight:700;">{safe_headline}</td></tr>
                  {tracking_rows}
                </table>
                {track_btn_html}
                <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#555555;">
                  Need assistance? Simply reply to <a href="mailto:{html.escape(OWNER_ALERT_EMAIL)}" style="color:#111111;">{html.escape(OWNER_ALERT_EMAIL)}</a>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="background:#fafafa;border-top:1px solid #eeeeee;padding:16px 28px;text-align:center;font-size:11px;color:#777777;">
                Niovel Lab • <a href="https://www.niovellab.com" style="color:#111111;text-decoration:none;">www.niovellab.com</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>"""

    try:
        msg = EmailMessage()
        msg["Subject"] = f"{headline} — {order_id} | Niovel Lab"
        msg["From"] = f"{FROM_NAME} <{SMTP_USER}>"
        msg["To"] = customer_email
        msg["Reply-To"] = OWNER_ALERT_EMAIL
        msg.set_content("\n".join(text_lines))
        msg.add_alternative(html_body, subtype="html")
        _send_smtp_message(msg)
        print(f"[Email] Status update ({status_code}) sent to {customer_email} for {order_id}")
    except Exception as exc:
        print(f"[Email] Failed sending status update for {order_id}: {exc}")


def _dispatch_order_emails_once(order_data: dict) -> bool:
    """Trigger confirmation emails at most once per order_id, in a background thread."""
    order_id = str(order_data.get("order_id") or "").strip()
    if not order_id:
        return False

    with _email_dedupe_lock:
        if order_id in _emailed_order_ids:
            return False
        prior_records = _find_order_records(order_id)
        if any(rec.get("email_dispatched") for rec in prior_records):
            _emailed_order_ids.add(order_id)
            return False
        _emailed_order_ids.add(order_id)

    threading.Thread(
        target=_send_order_emails_sync,
        args=(dict(order_data),),
        daemon=True,
    ).start()
    return True


def _http_json_post(url: str, payload: dict, headers: dict | None = None, timeout: int = 10) -> dict:
    req_headers = {"Content-Type": "application/json"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=req_headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _send_order_to_shiprocket(order_data: dict) -> dict:
    """Push prepaid order to Shiprocket if credentials are configured, else queue for manual fulfillment."""
    order_id = order_data.get("order_id")

    if not SHIPROCKET_EMAIL or not SHIPROCKET_PASSWORD:
        print(f"[Fulfillment] Manual dispatch queued for order {order_id} (Shiprocket not configured).")
        return {"dispatched": False, "mode": "manual_fulfillment"}

    if not order_data.get("address") or not order_data.get("pincode"):
        print(f"[Fulfillment] Order {order_id} queued for manual dispatch (address incomplete).")
        return {"dispatched": False, "mode": "manual_fulfillment"}

    try:
        auth_resp = _http_json_post(
            "https://apiv2.shiprocket.in/v1/external/auth/login",
            {"email": SHIPROCKET_EMAIL, "password": SHIPROCKET_PASSWORD},
        )
        token = auth_resp.get("token")
        if not token:
            raise ValueError("Shiprocket auth token missing")

        quantity = int(order_data.get("quantity") or 1)
        sub_total = _order_total_inr(quantity)
        unit_selling_price = round(sub_total / quantity, 2)

        shiprocket_payload = {
            "order_id": order_id,
            "order_date": time.strftime("%Y-%m-%d %H:%M"),
            "pickup_location": SHIPROCKET_PICKUP_LOCATION,
            "billing_customer_name": order_data.get("name", "Customer"),
            "billing_last_name": "",
            "billing_address": order_data.get("address", ""),
            "billing_city": order_data.get("city", ""),
            "billing_pincode": order_data.get("pincode", ""),
            "billing_state": order_data.get("state", ""),
            "billing_country": "India",
            "billing_email": order_data.get("email", "niovellab@gmail.com"),
            "billing_phone": order_data.get("phone", ""),
            "shipping_is_billing": True,
            "order_items": [
                {
                    "name": "Niovel Lab Tranexamic Acid & Niacinamide Cream (50ml)",
                    "sku": "NL-TA-50ML",
                    "units": quantity,
                    "selling_price": unit_selling_price,
                }
            ],
            "payment_method": "Prepaid",
            "sub_total": sub_total,
            "length": 16,
            "breadth": 5,
            "height": 5,
            "weight": round(0.12 * quantity, 2),
        }

        sr_resp = _http_json_post(
            "https://apiv2.shiprocket.in/v1/external/orders/create/adhoc",
            shiprocket_payload,
            headers={"Authorization": f"Bearer {token}"},
        )
        print(f"[Shiprocket] Order {order_id} synced: {sr_resp.get('order_id')}")
        return {
            "dispatched": True,
            "mode": "shiprocket",
            "shiprocket_order_id": sr_resp.get("order_id"),
            "shipment_id": sr_resp.get("shipment_id"),
        }
    except (urllib.error.URLError, ValueError, Exception) as exc:
        print(f"[Shiprocket] Sync failed for {order_id}, falling back to manual fulfillment: {exc}")
        return {"dispatched": False, "mode": "manual_fallback", "error": str(exc)}


# --------------------------------------------------------------------------- #
# Request models
# --------------------------------------------------------------------------- #
class CreateOrderRequest(BaseModel):
    quantity: int = Field(..., ge=1, le=MAX_QUANTITY)
    name: str = Field(..., min_length=2, max_length=120)
    phone: str
    email: str = Field(..., max_length=120)
    address: str = Field(..., min_length=8, max_length=500)
    city: str = Field(..., min_length=2, max_length=120)
    state: str = Field(..., min_length=2, max_length=120)
    pincode: str

    @field_validator("name", "city", "state")
    @classmethod
    def _validate_non_empty(cls, value: str) -> str:
        return _clean_required(value, min_len=2)

    @field_validator("address")
    @classmethod
    def _validate_address(cls, value: str) -> str:
        return _clean_required(value, min_len=8)

    @field_validator("phone")
    @classmethod
    def _validate_phone(cls, value: str) -> str:
        return _clean_phone(value)

    @field_validator("email")
    @classmethod
    def _validate_email(cls, value: str) -> str:
        return _clean_email(value)

    @field_validator("pincode")
    @classmethod
    def _validate_pincode(cls, value: str) -> str:
        return _clean_pincode(value)


class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str = Field(..., min_length=1)
    razorpay_payment_id: str = Field(..., min_length=1)
    razorpay_signature: str = Field(..., min_length=1)


class AdminUpdateOrderRequest(BaseModel):
    order_id: str = Field(..., min_length=1, max_length=120)
    status: str = Field(..., min_length=1, max_length=40)
    courier_name: str = Field(default="", max_length=120)
    awb_number: str = Field(default="", max_length=120)
    tracking_url: str = Field(default="", max_length=500)
    tracking_note: str = Field(default="", max_length=500)
    notify_customer: bool = Field(default=False)

    @field_validator("status")
    @classmethod
    def _validate_status(cls, value: str) -> str:
        cleaned = (value or "").strip().lower()
        if cleaned not in ALLOWED_ORDER_STATUSES:
            raise ValueError(
                f"Invalid status. Allowed: {', '.join(sorted(ALLOWED_ORDER_STATUSES))}"
            )
        return cleaned


class ContactRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    phone: str
    email: str = Field(..., max_length=120)
    message: str = Field(..., min_length=1, max_length=2000)

    @field_validator("name", "message")
    @classmethod
    def _validate_non_empty(cls, value: str) -> str:
        return _clean_required(value)

    @field_validator("phone")
    @classmethod
    def _validate_phone(cls, value: str) -> str:
        return _clean_phone(value)

    @field_validator("email")
    @classmethod
    def _validate_email(cls, value: str) -> str:
        return _clean_email(value)


class TrackRequest(BaseModel):
    order_id: str = Field(..., min_length=1)


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #
def _order_total_inr(quantity: int) -> int:
    """Server-side pricing: Pack of 1 = ₹579, Pack of 2 = ₹1,098."""
    if quantity == 2:
        return PACK_OF_2_PRICE_INR
    return UNIT_PRICE_INR * quantity


def _order_amount_paise(quantity: int) -> int:
    """Server-side pricing: rupees -> paise."""
    return _order_total_inr(quantity) * 100


def _get_client() -> razorpay.Client:
    """Return a Razorpay client."""
    if not RAZORPAY_KEY_ID or not RAZORPAY_KEY_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
        )
    return razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))


def _verify_signature(order_id: str, payment_id: str, signature: str) -> bool:
    if not RAZORPAY_KEY_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Razorpay secret is not configured.",
        )
    payload = f"{order_id}|{payment_id}".encode("utf-8")
    expected = hmac.new(
        RAZORPAY_KEY_SECRET.encode("utf-8"), payload, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def _verify_webhook_signature(raw_body: bytes, signature: str) -> bool:
    if not RAZORPAY_WEBHOOK_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Razorpay webhook secret is not configured.",
        )
    expected = hmac.new(
        RAZORPAY_WEBHOOK_SECRET.encode("utf-8"), raw_body, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def _require_admin(
    x_admin_password: str | None = Header(default=None, alias="X-Admin-Password"),
) -> None:
    """Guard for admin-only routes: require a matching X-Admin-Password header."""
    if (
        not ADMIN_PASSWORD
        or not x_admin_password
        or not hmac.compare_digest(x_admin_password, ADMIN_PASSWORD)
    ):
        raise HTTPException(status_code=401, detail="Unauthorized")


# --------------------------------------------------------------------------- #
# Routes
# --------------------------------------------------------------------------- #
@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "unit_price_inr": UNIT_PRICE_INR,
        "pack_of_2_price_inr": PACK_OF_2_PRICE_INR,
        "max_quantity": MAX_QUANTITY,
        "cod_enabled": False,
        "email_configured": bool(SMTP_USER and SMTP_PASS),
        "gst_configured": bool(SELLER_GSTIN and SELLER_ADDRESS),
    }


@app.get("/api/admin/orders")
def get_all_orders(_: None = Depends(_require_admin)):
    """Admin endpoint to fetch deduplicated latest orders + enquiries + seller GST config."""
    try:
        raw_records = _fetch_all_records()
        merged_records = _merge_records_for_admin(raw_records)
        return {
            "success": True,
            "orders": merged_records,
            "seller": _get_seller_config(),
        }
    except Exception as exc:
        return {
            "success": False,
            "orders": [],
            "seller": _get_seller_config(),
            "error": str(exc),
        }


@app.post("/api/admin/update-order")
def admin_update_order(
    data: AdminUpdateOrderRequest,
    _: None = Depends(_require_admin),
) -> dict:
    """Admin endpoint to update fulfillment status, courier partner, AWB, and tracking link."""
    existing = _find_latest_order_record(data.order_id.strip())
    if not existing:
        raise HTTPException(status_code=404, detail="Order not found")

    updated_record = {
        **existing,
        "type": "order_update",
        "order_id": existing.get("order_id") or data.order_id.strip(),
        "status": data.status,
        "courier_name": data.courier_name.strip(),
        "awb_number": data.awb_number.strip(),
        "tracking_url": _clean_optional_url(data.tracking_url),
        "tracking_note": data.tracking_note.strip(),
    }

    _log_record(updated_record)

    email_queued = False
    if data.notify_customer and SMTP_USER and SMTP_PASS and existing.get("email"):
        threading.Thread(
            target=_send_status_update_email_sync,
            args=(dict(updated_record),),
            daemon=True,
        ).start()
        email_queued = True

    return {
        "success": True,
        "order": {**updated_record, "type": existing.get("type") or "online_order"},
        "email_queued": email_queued,
    }


@app.post("/api/create-order")
def create_order(data: CreateOrderRequest) -> dict:
    client = _get_client()
    amount_paise = _order_amount_paise(data.quantity)
    receipt = f"nl_{int(time.time())}"
    full_shipping_note = f"{data.address}, {data.city}, {data.state} - {data.pincode}"

    try:
        order = client.order.create(
            {
                "amount": amount_paise,
                "currency": "INR",
                "receipt": receipt,
                "payment_capture": 1,
                "notes": {
                    "pack": f"Pack of {data.quantity}",
                    "name": data.name,
                    "phone": data.phone,
                    "email": data.email,
                    "address": full_shipping_note[:250],
                    "pincode": data.pincode,
                },
            }
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Razorpay error: {exc}") from exc

    order_data = {
        "type": "online_order",
        "method": "razorpay",
        "order_id": order.get("id"),
        "amount_paise": order.get("amount"),
        "quantity": data.quantity,
        "name": data.name,
        "phone": data.phone,
        "email": data.email,
        "address": data.address,
        "city": data.city,
        "state": data.state,
        "pincode": data.pincode,
        "status": "created",
    }

    _log_record(order_data)

    return {
        "success": True,
        "order_id": order.get("id"),
        "amount": order.get("amount"),
        "currency": order.get("currency"),
        "key_id": RAZORPAY_KEY_ID,
    }


@app.post("/api/verify-payment")
def verify_payment(data: VerifyPaymentRequest) -> dict:
    existing_order = _find_latest_order_record(data.razorpay_order_id) or {}

    if not _verify_signature(
        data.razorpay_order_id, data.razorpay_payment_id, data.razorpay_signature
    ):
        _log_record(
            {
                "type": "online_order",
                "method": "razorpay",
                "order_id": data.razorpay_order_id,
                "payment_id": data.razorpay_payment_id,
                "name": existing_order.get("name"),
                "phone": existing_order.get("phone"),
                "email": existing_order.get("email"),
                "status": "signature_failed",
            }
        )
        raise HTTPException(status_code=400, detail="Invalid payment signature")

    order_data = {
        "type": "online_order",
        "method": "razorpay",
        "order_id": data.razorpay_order_id,
        "payment_id": data.razorpay_payment_id,
        "amount_paise": existing_order.get("amount_paise"),
        "quantity": existing_order.get("quantity", 1),
        "name": existing_order.get("name"),
        "phone": existing_order.get("phone"),
        "email": existing_order.get("email"),
        "address": existing_order.get("address"),
        "city": existing_order.get("city"),
        "state": existing_order.get("state"),
        "pincode": existing_order.get("pincode"),
        "status": "paid",
    }

    fulfillment = _send_order_to_shiprocket(order_data)
    order_data["fulfillment"] = fulfillment
    email_sent = _dispatch_order_emails_once(order_data)
    order_data["email_dispatched"] = email_sent or bool(existing_order.get("email_dispatched"))
    _log_record(order_data)

    return {"success": True, "message": "Payment verified"}


@app.post("/api/razorpay-webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str | None = Header(default=None, alias="X-Razorpay-Signature"),
) -> dict:
    """Server-to-server Razorpay webhook with HMAC-SHA256 signature verification."""
    raw_body = await request.body()
    if not x_razorpay_signature or not _verify_webhook_signature(raw_body, x_razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    try:
        event_payload = json.loads(raw_body.decode("utf-8"))
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail="Malformed webhook JSON") from exc

    event_name = event_payload.get("event", "")
    payment_entity = (
        event_payload.get("payload", {}).get("payment", {}).get("entity", {})
    )
    order_id = payment_entity.get("order_id")
    payment_id = payment_entity.get("id")

    if event_name in ("payment.captured", "order.paid") and order_id:
        existing_order = _find_latest_order_record(order_id) or {}
        current_status = str(existing_order.get("status") or "").lower()
        # Do not regress status if Admin already moved it to packed/shipped/delivered
        next_status = current_status if current_status in ("packed", "shipped", "delivered") else "paid"
        record = {
            "type": "online_order",
            "method": "razorpay",
            "source": "webhook",
            "event": event_name,
            "order_id": order_id,
            "payment_id": payment_id,
            "amount_paise": payment_entity.get("amount") or existing_order.get("amount_paise"),
            "quantity": existing_order.get("quantity", 1),
            "name": existing_order.get("name"),
            "phone": existing_order.get("phone"),
            "email": existing_order.get("email"),
            "address": existing_order.get("address"),
            "city": existing_order.get("city"),
            "state": existing_order.get("state"),
            "pincode": existing_order.get("pincode"),
            "status": next_status,
        }
        record["fulfillment"] = _send_order_to_shiprocket(record)
        email_sent = _dispatch_order_emails_once(record)
        record["email_dispatched"] = email_sent or bool(existing_order.get("email_dispatched"))
        _log_record(record)
    elif event_name == "payment.failed" and order_id:
        existing_order = _find_latest_order_record(order_id) or {}
        _log_record(
            {
                "type": "online_order",
                "method": "razorpay",
                "source": "webhook",
                "event": event_name,
                "order_id": order_id,
                "payment_id": payment_id,
                "name": existing_order.get("name"),
                "phone": existing_order.get("phone"),
                "email": existing_order.get("email"),
                "status": "failed",
            }
        )

    return {"success": True, "event": event_name}


@app.post("/api/contact")
def contact(data: ContactRequest) -> dict:
    _log_record(
        {
            "type": "enquiry",
            "name": data.name,
            "phone": data.phone,
            "email": data.email,
            "message": data.message,
        }
    )
    return {"success": True, "message": "Thanks — we will get back to you shortly."}


@app.post("/api/track-order")
def track_order(data: TrackRequest) -> dict:
    """Look up live order status, courier, AWB, and tracking link from PostgreSQL / local log."""
    lookup_id = data.order_id.strip()
    record = _find_latest_order_record(lookup_id)
    if not record:
        raise HTTPException(
            status_code=404,
            detail="Order ID not found. Please check your confirmation email (Order ID, Payment ID, or AWB).",
        )

    raw_status = str(record.get("status") or "processing").lower()
    status_map = {
        "paid": (
            "Confirmed & Paid",
            "Your payment is confirmed. Our team is preparing your Niovel Lab order for packing.",
            0,
        ),
        "placed": (
            "Order Confirmed",
            "Your order is confirmed and queued for packing.",
            0,
        ),
        "packed": (
            "Packed & Ready for Dispatch",
            "Your order has been hygienically sealed and packed. Courier pickup is scheduled shortly.",
            1,
        ),
        "shipped": (
            "Shipped & In Transit",
            "Your order has been dispatched and is on its way to your delivery address.",
            2,
        ),
        "delivered": (
            "Delivered",
            "Your Niovel Lab order has been delivered. Thank you for choosing us!",
            3,
        ),
        "cancelled": (
            "Cancelled",
            "This order was cancelled. For any refund query, email us at niovellab@gmail.com.",
            -1,
        ),
        "created": (
            "Payment Pending",
            "This order was initiated but payment has not been confirmed yet.",
            -1,
        ),
        "failed": (
            "Payment Failed",
            "Payment did not go through for this order. Please place a fresh order if needed.",
            -1,
        ),
        "signature_failed": (
            "Verification Pending",
            "Payment verification did not complete. Please contact support at niovellab@gmail.com.",
            -1,
        ),
    }

    label, default_message, step_index = status_map.get(
        raw_status,
        ("Processing", "Your order is being processed and will be shipped soon.", 0),
    )

    custom_note = str(record.get("tracking_note") or "").strip()
    message = custom_note or default_message

    courier_name = str(record.get("courier_name") or "").strip()
    awb_number = str(record.get("awb_number") or "").strip()
    tracking_url = str(record.get("tracking_url") or "").strip()

    fulfillment = record.get("fulfillment") or {}
    if not awb_number and isinstance(fulfillment, dict) and fulfillment.get("shipment_id"):
        awb_number = str(fulfillment["shipment_id"])

    return {
        "success": True,
        "order_id": record.get("order_id") or lookup_id,
        "status": label,
        "status_code": raw_status,
        "step_index": step_index,
        "message": message,
        "courier_name": courier_name,
        "awb_number": awb_number,
        "tracking_url": tracking_url,
        "quantity": record.get("quantity", 1),
        "city": record.get("city", ""),
        "state": record.get("state", ""),
        "updated_at": record.get("updated_at") or record.get("logged_at"),
    }