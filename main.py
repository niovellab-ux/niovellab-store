"""FastAPI backend for Niovel Lab — Razorpay payments, COD orders, enquiries and Tracking.

Run locally:
  python -m uvicorn main:app --reload --port 8000
"""

import hashlib
import hmac
import json
import os
import re
import threading
import time
from pathlib import Path

import razorpay
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

# Load environment variables if .env file exists
load_dotenv()

# Tamari Razorpay Test Keys
RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "rzp_test_Tth1jVJyLGTvjw").strip()
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "Gd0pw8ye8QH1i3pimlNdDYGe").strip()

# Admin dashboard gate (set ADMIN_PASSWORD in .env). Never returned in any API response.
ADMIN_PASSWORD = (os.getenv("ADMIN_PASSWORD") or "").strip()

# Server-side pricing (rupees). Must match the frontend MRP/price.
UNIT_PRICE_INR = int(os.getenv("PRODUCT_PRICE_INR", "599"))
# Cash-on-delivery handling fee (rupees). Mirrors the frontend COD surcharge.
COD_FEE_INR = 60
MAX_QUANTITY = 10

# Where orders / enquiries are appended (simple local JSON log).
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
PHONE_RE = re.compile(r"^\d{10}$")
PINCODE_RE = re.compile(r"^\d{6}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _clean_phone(value: str) -> str:
    value = (value or "").strip()
    if not PHONE_RE.fullmatch(value):
        raise ValueError("Phone number must be exactly 10 digits")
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


def _clean_required(value: str) -> str:
    value = (value or "").strip()
    if not value:
        raise ValueError("This field is required")
    return value


# --------------------------------------------------------------------------- #
# Local order/enquiry log & Future API Integrations
# --------------------------------------------------------------------------- #
_log_lock = threading.Lock()

def _log_record(record: dict) -> None:
    """Append a record to ORDERS_FILE as a JSON array."""
    record = {**record, "logged_at": time.strftime("%Y-%m-%dT%H:%M:%S")}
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


def _send_order_to_shiprocket(order_data: dict):
    """
    FUTURE SHIPROCKET API INTEGRATION
    Atyare aa function matra console ma print karse. 
    Future ma ahiya Shiprocket ni asali API call aavse.
    """
    print(f"📦 [SHIPROCKET] Order {order_data.get('order_id')} is ready for dispatch!")
    return True


# --------------------------------------------------------------------------- #
# Request models
# --------------------------------------------------------------------------- #
class CreateOrderRequest(BaseModel):
    quantity: int = Field(..., ge=1, le=MAX_QUANTITY)
    name: str = Field(..., min_length=1, max_length=120)
    phone: str

    @field_validator("name")
    @classmethod
    def _validate_name(cls, value: str) -> str:
        return _clean_required(value)

    @field_validator("phone")
    @classmethod
    def _validate_phone(cls, value: str) -> str:
        return _clean_phone(value)


class CodOrderRequest(BaseModel):
    quantity: int = Field(..., ge=1, le=MAX_QUANTITY)
    name: str = Field(..., min_length=1, max_length=120)
    phone: str
    email: str = Field(..., max_length=120)
    address: str = Field(..., min_length=1, max_length=500)
    city: str = Field(..., min_length=1, max_length=120)
    state: str = Field(..., min_length=1, max_length=120)
    pincode: str

    @field_validator("name", "address", "city", "state")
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

    @field_validator("pincode")
    @classmethod
    def _validate_pincode(cls, value: str) -> str:
        return _clean_pincode(value)


class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str = Field(..., min_length=1)
    razorpay_payment_id: str = Field(..., min_length=1)
    razorpay_signature: str = Field(..., min_length=1)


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
def _order_amount_paise(quantity: int) -> int:
    """Server-side pricing: rupees -> paise."""
    return UNIT_PRICE_INR * quantity * 100


def _cod_amount_paise(quantity: int) -> int:
    """COD total (rupees -> paise): unit price x quantity + COD fee."""
    return (UNIT_PRICE_INR * quantity + COD_FEE_INR) * 100


def _get_client() -> razorpay.Client:
    """Return a Razorpay client."""
    if not RAZORPAY_KEY_ID or not RAZORPAY_KEY_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
        )
    return razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))


def _verify_signature(order_id: str, payment_id: str, signature: str) -> bool:
    payload = f"{order_id}|{payment_id}".encode("utf-8")
    expected = hmac.new(
        RAZORPAY_KEY_SECRET.encode("utf-8"), payload, hashlib.sha256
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
    return {"status": "ok"}


@app.get("/api/admin/orders")
def get_all_orders(_: None = Depends(_require_admin)):
    """Admin endpoint to fetch all saved orders from orders.json (password protected)."""
    if ORDERS_FILE.exists() and ORDERS_FILE.stat().st_size > 0:
        try:
            with open(ORDERS_FILE, "r", encoding="utf-8") as f:
                orders = json.load(f)
                return {"success": True, "orders": orders}
        except Exception as exc:
            return {"success": False, "orders": [], "error": str(exc)}
    return {"success": True, "orders": []}


@app.post("/api/create-order")
def create_order(data: CreateOrderRequest) -> dict:
    client = _get_client()
    amount_paise = _order_amount_paise(data.quantity)
    receipt = f"nl_{int(time.time())}"

    try:
        order = client.order.create(
            {
                "amount": amount_paise,
                "currency": "INR",
                "receipt": receipt,
                "payment_capture": 1,
                "notes": {"name": data.name, "phone": data.phone},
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
    if not _verify_signature(
        data.razorpay_order_id, data.razorpay_payment_id, data.razorpay_signature
    ):
        _log_record(
            {
                "type": "online_order",
                "order_id": data.razorpay_order_id,
                "payment_id": data.razorpay_payment_id,
                "status": "signature_failed",
            }
        )
        raise HTTPException(status_code=400, detail="Invalid payment signature")

    order_data = {
        "type": "online_order",
        "order_id": data.razorpay_order_id,
        "payment_id": data.razorpay_payment_id,
        "status": "paid",
    }
    
    _log_record(order_data)
    _send_order_to_shiprocket(order_data)

    return {"success": True, "message": "Payment verified"}


@app.post("/api/cod-order")
def cod_order(data: CodOrderRequest) -> dict:
    order_id = f"NL-{int(time.time() * 1000) % 10000000:07d}"

    order_data = {
        "type": "cod_order",
        "method": "cod",
        "order_id": order_id,
        "amount_paise": _cod_amount_paise(data.quantity),
        "quantity": data.quantity,
        "name": data.name,
        "phone": data.phone,
        "email": data.email,
        "address": data.address,
        "city": data.city,
        "state": data.state,
        "pincode": data.pincode,
        "status": "placed",
    }
    
    _log_record(order_data)
    _send_order_to_shiprocket(order_data)

    return {
        "success": True,
        "order_id": order_id,
        "amount": _cod_amount_paise(data.quantity),
        "message": "Order placed",
    }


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
    """Mock tracking endpoint that will be replaced by live Shiprocket data later."""
    return {
        "success": True,
        "order_id": data.order_id,
        "status": "Processing",
        "message": "Your order is being processed and will be shipped soon. Live tracking will activate after dispatch."
    }