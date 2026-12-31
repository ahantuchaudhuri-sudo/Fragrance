# ĞÌŤŤ — Fine Fragrances

Full-stack React + Vite + Express + TypeScript fragrance storefront with dark-mode default, Liquid Retina visual effects, pan-India PIN/state validation, promo codes, Cash on Delivery (COD), and complete **Razorpay** payment & webhook verification — with **no monthly Shopify fee**.

## Project Layout

- `src/` — React 19 + Tailwind CSS v4 storefront frontend (`LiquidRetinaAtmosphere`, `LiquidRetinaCursor`, product catalog, PDP macro zoom loupe, cart drawer, checkout, receipts)
- `server.ts` — Express API app (shared by local dev, standalone Node hosting, and Vercel serverless)
- `server/orderService.ts` — Server-side pricing, promo codes, pan-India PIN checks, Razorpay HMAC & webhook verification, signed order token recovery
- `api/index.ts` — Vercel serverless function entry point (`bodyParser: false` so Razorpay webhook raw body signatures verify cleanly)
- `vercel.json` — Combined frontend (`dist/`) + backend (`/api/*`) Vercel deployment configuration

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Run tests, type-check, and production build:

```bash
npm test
npm run lint
npm run build
```

## Deploying Frontend + Razorpay Backend to Vercel (Free Tier)

1. Push this repository to GitHub (never commit `.env` or real API keys).
2. Import the repository in **Vercel** (`New Project`). `vercel.json` is automatically detected and deploys:
   - The Vite frontend to Vercel CDN (`dist/`)
   - All Express & Razorpay endpoints under `/api/*` via `api/index.ts`
3. In **Vercel → Project → Settings → Environment Variables**, add:
   - `RAZORPAY_KEY_ID` — your `rzp_test_...` (test) or `rzp_live_...` (live) key ID
   - `RAZORPAY_KEY_SECRET` — matching Razorpay secret (server-only)
   - `RAZORPAY_WEBHOOK_SECRET` — matching webhook signing secret (server-only)
   - `VITE_GOOGLE_MAPS_API_KEY` — *optional*; pan-India PIN & address lookup works automatically without it
4. Redeploy after adding environment variables.
5. In **Razorpay Dashboard → Account & Settings → Webhooks**, add:
   - URL: `https://<your-vercel-domain>/api/webhooks/razorpay`
   - Secret: same value as `RAZORPAY_WEBHOOK_SECRET`
   - Active events: `payment.captured`, `order.paid`

## Promo Codes

- `GITT10` / `WELCOME10` — 10% off order subtotal
- `BOMBAY500` — ₹500 off orders of ₹2,999+
- `FREESHIP` — free standard delivery

## Monthly New Stock & Upcoming Drops

- Edit `src/data/monthlyDrops.ts` each month (or arrange it visually inside **Account → Monthly Stock**, click **Copy JSON**, and paste into `src/data/monthlyDrops.ts` before pushing to GitHub/Vercel).
- Shoppers see fresh batches and upcoming releases on the Home page and can join the email alert list (`POST /api/drops/notify`).

## API Endpoints

- `GET /api/health`
- `GET /api/razorpay/config`
- `GET /api/drops/waitlist-counts`
- `POST /api/drops/notify`
- `POST /api/discounts/validate`
- `GET /api/address/search?q=<pin-or-address>`
- `POST /api/orders/create`
- `POST /api/orders/verify`
- `POST /api/orders/cod`
- `GET /api/orders/:orderNumber`
- `POST /api/orders/lookup`
- `POST /api/webhooks/razorpay`
