# Niovel Lab

Luxury active skincare storefront — React (Vite, Tailwind CSS, Framer Motion) frontend with a
FastAPI + Razorpay backend for online payments, Cash on Delivery and enquiries.

## Structure

```
src/
  components/     Navbar, Hero, TrustStrip, Benefits, ProductInfo, Reviews,
                  Contact, StickyCart, CheckoutModal, Footer, Reveal
  data/product.js Single source of truth: price, MRP, images, reviews, contact details
main.py           FastAPI backend (/api/create-order, /verify-payment, /cod-order, /contact)
```

## Setup

```bash
npm install
pip install -r requirements.txt
copy .env.example .env      # then fill in your Razorpay keys (macOS/Linux: cp .env.example .env)
```

## Run (two terminals)

Frontend (http://localhost:5173):

```bash
npm run dev
```

Backend (http://localhost:8000):

```bash
uvicorn main:app --reload --port 8000
```

Other scripts: `npm run build` (production build), `npm run preview`, `npm run lint`.

## Environment

Both apps read the same root `.env` (see `.env.example`):

| Variable | Used by | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | frontend | Backend base URL |
| `VITE_RAZORPAY_KEY_ID` | frontend | Public Razorpay Key ID |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | backend | Razorpay API credentials (secret stays server-side) |
| `PRODUCT_PRICE_INR` | backend | Server-side unit price in rupees |
| `FRONTEND_ORIGINS` | backend | Comma-separated CORS allow-list |
| `ORDERS_FILE` | backend | JSON file where orders/enquiries are logged |

Order amounts are always calculated server-side (rupees × quantity → paise). The client never
sends a price.

## Before launch

- Replace the placeholder product image in `src/assets/`.
- Set the real price/MRP, phone, WhatsApp number, email and address in `src/data/product.js`
  (and keep `PRODUCT_PRICE_INR` in sync).
- Replace the placeholder reviews in `src/data/product.js` with real, consented customer reviews.
- Add live Razorpay keys and point `FRONTEND_ORIGINS` at your production domain.
