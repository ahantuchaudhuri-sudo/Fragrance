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
   - `VITE_GOOGLE_MAPS_API_KEY` — enables Google Places address suggestions and the embedded receipt map. Enable Places API (New) and Maps Embed API, and restrict the key to your site. Without the key, address search uses the existing fallback and the receipt still has an **Open map** Google Maps link.
   - `WHATSAPP_ACCESS_TOKEN` — WhatsApp Cloud API access token (server-only)
   - `WHATSAPP_PHONE_NUMBER_ID` — sender phone-number ID from Meta's WhatsApp API setup (not the visible phone number)
   - `WHATSAPP_ORDER_TEMPLATE` — approved WhatsApp utility template name; defaults to `gitt_order_confirmation`
   - `WHATSAPP_TEMPLATE_LANGUAGE` — approved template language code; defaults to `en`
   - `WHATSAPP_GRAPH_API_VERSION` — Graph API version; defaults to `v27.0`
4. Redeploy after adding environment variables.
5. In **Razorpay Dashboard → Account & Settings → Webhooks**, add:
   - URL: `https://<your-vercel-domain>/api/webhooks/razorpay`
   - Secret: same value as `RAZORPAY_WEBHOOK_SECRET`
   - Active events: `payment.captured`, `order.paid`
6. In **WhatsApp Manager**, connect the sender number, create and get approval for a utility template named `gitt_order_confirmation`, then add the WhatsApp environment variables above in Vercel. Example template body (five body placeholders, in order): `Hey {{1}} 👋 We've received order {{2}} successfully. Payment: {{3}}. Delivering to: {{4}}. Map: {{5}}. With love, The Bombay Lab.` Customers must check the WhatsApp order confirmation box at checkout to receive the message. The app sends it after a Razorpay payment is verified or a COD order is accepted. WhatsApp delivery requires Meta Cloud API credentials and an approved template; the sender phone number alone is not sufficient.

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
