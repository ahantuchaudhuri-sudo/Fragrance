import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express, { type Request, type Response } from 'express';
import {
  BOMBAY_LAB_NAME,
  cleanEnvSecret,
  computeOrderTotals,
  createBombayLabAcceptance,
  createSignedOrderToken,
  inspectRazorpayConfig,
  isSafeOrderNumber,
  mapRazorpayHttpError,
  mapRazorpayMethodToChannel,
  resolveOrdersFilePath,
  signPaymentPayload,
  validateBillingAddress,
  validateCapturedPayment,
  validateShippingInput,
  verifyRazorpaySignature,
  verifySignedOrderToken,
  verifyWebhookSignature,
  type NormalizedBillingAddress,
  type NormalizedOrderItem,
  type NormalizedShipping,
  type RazorpayChannel,
} from './server/orderService.ts';
import { isSafeDropId } from './src/data/monthlyDrops.ts';
import { sendOrderConfirmationWhatsApp } from './server/whatsapp.ts';

interface StoredOrder {
  orderNumber: string;
  createdAt: string;
  items: NormalizedOrderItem[];
  subtotal: number;
  shippingFee: number;
  discountCode?: string;
  discountAmount?: number;
  total: number;
  taxIncluded?: number;
  shipping: NormalizedShipping & {
    paymentMethod: 'razorpay' | 'cod';
    paymentRef?: string;
    razorpayChannel?: RazorpayChannel;
  };
  billingAddress?: NormalizedBillingAddress;
  status: 'Accepted' | 'Pending Payment';
  paymentStatus: 'paid' | 'cod_pending' | 'pending';
  paymentMode: 'live' | 'test' | 'sandbox' | 'cod';
  paymentVerified: boolean;
  razorpayOrderId?: string;
  labName: string;
  labStatus: string;
  labBatchCode?: string;
  labAcceptedAt?: string;
  whatsappReceiptSentAt?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = path.resolve(process.cwd());
const IS_VERCEL = Boolean(process.env.VERCEL);
const ORDERS_FILE = resolveOrdersFilePath(IS_VERCEL ? os.tmpdir() : ROOT_DIR);
const WAITLIST_FILE = path.resolve(path.dirname(ORDERS_FILE), 'drop-waitlist.json');
const OWNER_AUTH_FILE = path.resolve(path.dirname(ORDERS_FILE), 'owner-auth.json');

const RAZORPAY_KEY_ID = cleanEnvSecret(process.env.RAZORPAY_KEY_ID);
const RAZORPAY_KEY_SECRET = cleanEnvSecret(process.env.RAZORPAY_KEY_SECRET);
const RAZORPAY_WEBHOOK_SECRET = cleanEnvSecret(process.env.RAZORPAY_WEBHOOK_SECRET);
const OWNER_ADMIN_EMAIL = cleanEnvSecret(process.env.OWNER_ADMIN_EMAIL).toLowerCase();
const OWNER_ADMIN_PASSWORD = cleanEnvSecret(process.env.OWNER_ADMIN_PASSWORD);
const RAZORPAY_CONFIG = inspectRazorpayConfig(
  RAZORPAY_KEY_ID,
  RAZORPAY_KEY_SECRET,
  RAZORPAY_WEBHOOK_SECRET,
);
const IS_REMOTE_RAZORPAY =
  RAZORPAY_CONFIG.configured &&
  (RAZORPAY_CONFIG.mode === 'live' || RAZORPAY_CONFIG.mode === 'test');
const SANDBOX_SIGNING_SECRET = crypto.randomBytes(32).toString('hex');
const TOKEN_SECRET = RAZORPAY_KEY_SECRET || SANDBOX_SIGNING_SECRET;
const OWNER_TOKEN_SECRET =
  cleanEnvSecret(process.env.OWNER_SESSION_SECRET) ||
  (OWNER_ADMIN_PASSWORD
    ? crypto.createHash('sha256').update(`gitt-owner-session:${OWNER_ADMIN_PASSWORD}`).digest('hex')
    : TOKEN_SECRET);
const OWNER_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const VALID_CHANNELS = new Set<RazorpayChannel>([
  'UPI',
  'Card',
  'Netbanking',
  'Wallet',
  'EMI',
  'Pay Later',
]);

function loadOrders(): StoredOrder[] {
  try {
    if (!fs.existsSync(ORDERS_FILE)) return [];
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredOrder[]) : [];
  } catch {
    return [];
  }
}

function saveOrders(orders: StoredOrder[]): void {
  try {
    const dir = path.dirname(ORDERS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${ORDERS_FILE}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(orders, null, 2), 'utf8');
    fs.renameSync(tmpPath, ORDERS_FILE);
  } catch (err) {
    console.warn('Could not persist orders to disk:', err instanceof Error ? err.message : 'unknown error');
  }
}

let ordersStore: StoredOrder[] = loadOrders();

interface DropWaitlistEntry {
  dropId: string;
  email: string;
  createdAt: string;
}

interface OwnerAuthRecord {
  email: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

function loadOwnerAuth(): OwnerAuthRecord | null {
  try {
    if (!fs.existsSync(OWNER_AUTH_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(OWNER_AUTH_FILE, 'utf8')) as Partial<OwnerAuthRecord>;
    if (
      typeof parsed.email === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
    ) {
      return parsed as OwnerAuthRecord;
    }
    return null;
  } catch {
    return null;
  }
}

function saveOwnerAuth(record: OwnerAuthRecord): void {
  const dir = path.dirname(OWNER_AUTH_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${OWNER_AUTH_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(record, null, 2), 'utf8');
  fs.renameSync(tmpPath, OWNER_AUTH_FILE);
}

let ownerAuthRecord: OwnerAuthRecord | null = loadOwnerAuth();

function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashOwnerPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function createOwnerToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'owner', email, exp: Date.now() + OWNER_TOKEN_TTL_MS }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', OWNER_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyOwnerToken(token: string | undefined): { email: string } | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', OWNER_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeStringEqual(sig, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      email?: string;
      exp?: number;
    };
    if (decoded.role !== 'owner' || !decoded.email || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.exp < Date.now()) return null;
    return { email: decoded.email };
  } catch {
    return null;
  }
}

const adminAttemptLog = new Map<string, number[]>();
function isAdminRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const recent = (adminAttemptLog.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 8) {
    adminAttemptLog.set(ip, recent);
    return true;
  }
  recent.push(now);
  adminAttemptLog.set(ip, recent);
  return false;
}

function extractOwnerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function loadWaitlist(): DropWaitlistEntry[] {
  try {
    if (!fs.existsSync(WAITLIST_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(WAITLIST_FILE, 'utf8'));
    return Array.isArray(parsed) ? (parsed as DropWaitlistEntry[]) : [];
  } catch {
    return [];
  }
}

function saveWaitlist(entries: DropWaitlistEntry[]): void {
  try {
    const dir = path.dirname(WAITLIST_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmp = `${WAITLIST_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(entries.slice(-2000), null, 2), 'utf8');
    fs.renameSync(tmp, WAITLIST_FILE);
  } catch {
    // ignore transient disk errors
  }
}

let waitlistStore: DropWaitlistEntry[] = loadWaitlist();

function nextOrderNumber(): string {
  if (IS_VERCEL) {
    const num = crypto.randomInt(10000000, 99999999);
    return `ZT-${num}`;
  }
  const maxNum = ordersStore.reduce((max, o) => {
    const n = Number(o.orderNumber.replace(/^ZT-/, ''));
    return Number.isFinite(n) && n > max ? n : max;
  }, 1040);
  return `ZT-${maxNum + 1}`;
}

function formatIndianDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

async function createRazorpayRemoteOrder(
  amountPaise: number,
  receipt: string,
  meta?: { customerName?: string; city?: string; state?: string; postalCode?: string },
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const authHeader = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          order_number: receipt,
          lab: BOMBAY_LAB_NAME,
          store: 'ĞÌŤŤ',
          ...(meta?.customerName ? { customer: meta.customerName.slice(0, 100) } : {}),
          ...(meta?.city ? { city: meta.city.slice(0, 60) } : {}),
          ...(meta?.state ? { state: meta.state.slice(0, 60) } : {}),
          ...(meta?.postalCode ? { postal_code: meta.postalCode.slice(0, 10) } : {}),
        },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errorText = await res.text();
      console.error(`Razorpay order creation failed (HTTP ${res.status})`);
      return { ok: false, error: mapRazorpayHttpError(res.status, errorText) };
    }
    const data = (await res.json()) as { id?: string };
    if (!data.id) {
      return { ok: false, error: 'Razorpay returned an incomplete order response.' };
    }
    return { ok: true, id: data.id };
  } catch {
    return { ok: false, error: 'Unable to reach Razorpay servers right now.' };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchRazorpayRemotePayment(
  paymentId: string,
): Promise<{ ok: true; payment: Record<string, unknown> } | { ok: false; error: string }> {
  if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) {
    return { ok: false, error: 'Invalid Razorpay payment reference.' };
  }
  const authHeader = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${authHeader}`,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, error: 'Could not confirm payment status with Razorpay.' };
    }
    const data = (await res.json()) as Record<string, unknown>;
    return { ok: true, payment: data };
  } catch {
    return { ok: false, error: 'Unable to reach Razorpay to confirm payment status.' };
  } finally {
    clearTimeout(timeout);
  }
}

function sanitizeOrderForClient(order: StoredOrder) {
  const shipping = { ...order.shipping };
  delete shipping.whatsappPhone;
  delete shipping.whatsappUpdates;
  return {
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    items: order.items,
    subtotal: order.subtotal,
    shippingFee: order.shippingFee,
    discountCode: order.discountCode,
    discountAmount: order.discountAmount,
    total: order.total,
    taxIncluded: order.taxIncluded,
    shipping,
    billingAddress: order.billingAddress,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMode: order.paymentMode,
    paymentVerified: order.paymentVerified,
    razorpayOrderId: order.razorpayOrderId,
    labName: order.labName,
    labStatus: order.labStatus,
    labBatchCode: order.labBatchCode,
    labAcceptedAt: order.labAcceptedAt,
  };
}

function buildOrderMapUrl(order: StoredOrder): string {
  const address = [
    order.shipping.address,
    order.shipping.apartment,
    order.shipping.city,
    order.shipping.state,
    order.shipping.postalCode,
    order.shipping.country ?? 'India',
  ]
    .filter(Boolean)
    .join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

async function sendOrderWhatsAppIfOptedIn(order: StoredOrder): Promise<StoredOrder> {
  if (!order.shipping.whatsappUpdates || !order.shipping.whatsappPhone || order.whatsappReceiptSentAt) {
    return order;
  }

  const address = [
    order.shipping.address,
    order.shipping.apartment,
    order.shipping.city,
    order.shipping.state,
    order.shipping.postalCode,
    order.shipping.country ?? 'India',
  ]
    .filter(Boolean)
    .join(', ');
  const result = await sendOrderConfirmationWhatsApp({
    orderNumber: order.orderNumber,
    customerName: order.shipping.fullName,
    recipientPhone: order.shipping.whatsappPhone,
    amount: `₹${order.total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    paymentStatus: order.shipping.paymentMethod === 'razorpay' ? 'Paid' : 'Cash on delivery',
    shippingAddress: address,
    mapsUrl: buildOrderMapUrl(order),
  });
  if (!result.ok) {
    console.warn(`WhatsApp order receipt was not sent for ${order.orderNumber}: ${result.reason}`);
    return order;
  }

  return { ...order, whatsappReceiptSentAt: new Date().toISOString() };
}

export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.post(
    '/api/webhooks/razorpay',
    express.raw({ type: 'application/json', limit: '256kb' }),
    async (req: Request, res: Response) => {
      if (!RAZORPAY_WEBHOOK_SECRET) {
        res.status(503).json({ error: 'Webhook secret not configured.' });
        return;
      }
      const signature = String(req.headers['x-razorpay-signature'] ?? '');
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
      if (!verifyWebhookSignature(rawBody, signature, RAZORPAY_WEBHOOK_SECRET)) {
        res.status(400).json({ error: 'Invalid webhook signature.' });
        return;
      }

      let eventPayload: Record<string, unknown>;
      try {
        eventPayload = JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>;
      } catch {
        res.status(400).json({ error: 'Malformed webhook payload.' });
        return;
      }

      const event = typeof eventPayload.event === 'string' ? eventPayload.event : '';
      if (event !== 'payment.captured' && event !== 'order.paid') {
        res.json({ ok: true, ignored: true });
        return;
      }

      const payloadObj = eventPayload.payload as Record<string, Record<string, unknown>> | undefined;
      const paymentEntity = payloadObj?.payment?.entity as Record<string, unknown> | undefined;
      const orderEntity = payloadObj?.order?.entity as Record<string, unknown> | undefined;
      const rzpOrderId =
        typeof paymentEntity?.order_id === 'string'
          ? paymentEntity.order_id
          : typeof orderEntity?.id === 'string'
            ? orderEntity.id
            : '';

      if (!rzpOrderId) {
        res.json({ ok: true, ignored: true });
        return;
      }

      const idx = ordersStore.findIndex((o) => o.razorpayOrderId === rzpOrderId);
      if (idx === -1) {
        res.json({ ok: true, matched: false });
        return;
      }

      const existing = ordersStore[idx];
      if (existing.paymentStatus === 'paid' && existing.status === 'Accepted') {
        const updated = await sendOrderWhatsAppIfOptedIn(existing);
        ordersStore[idx] = updated;
        saveOrders(ordersStore);
        res.json({ ok: true, orderNumber: updated.orderNumber, duplicate: true });
        return;
      }

      const check = validateCapturedPayment(paymentEntity, rzpOrderId, existing.total * 100);
      if (!check.ok) {
        res.status(400).json({ error: check.error });
        return;
      }

      const paymentRef =
        typeof paymentEntity?.id === 'string' ? paymentEntity.id : existing.shipping.paymentRef;
      const acceptance = createBombayLabAcceptance(existing.orderNumber);
      let updated: StoredOrder = {
        ...existing,
        shipping: {
          ...existing.shipping,
          paymentMethod: 'razorpay',
          razorpayChannel: check.channel,
          paymentRef,
        },
        paymentStatus: 'paid',
        paymentVerified: true,
        ...acceptance,
      };
      ordersStore[idx] = updated;
      saveOrders(ordersStore);

      updated = await sendOrderWhatsAppIfOptedIn(updated);
      ordersStore[idx] = updated;
      saveOrders(ordersStore);

      res.json({ ok: true, orderNumber: updated.orderNumber, status: updated.status });
    },
  );

  app.use(express.json({ limit: '256kb' }));

  app.use((req: Request, res: Response, next) => {
    if (req.path === '/data' || req.path.startsWith('/data/') || req.path.startsWith('/server')) {
      res.status(404).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      labName: BOMBAY_LAB_NAME,
      razorpayMode: RAZORPAY_CONFIG.mode,
      acceptedOrders: ordersStore.filter((o) => o.status === 'Accepted').length,
    });
  });

  app.get('/api/razorpay/config', (_req: Request, res: Response) => {
    res.json(RAZORPAY_CONFIG);
  });

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      configured: Boolean(OWNER_ADMIN_PASSWORD),
      claimed: Boolean(ownerAuthRecord),
    });
  });

  app.get('/api/admin/session', (req: Request, res: Response) => {
    const verified = verifyOwnerToken(extractOwnerToken(req));
    res.json({
      ok: true,
      authenticated: Boolean(verified),
      configured: Boolean(OWNER_ADMIN_PASSWORD),
      claimed: Boolean(ownerAuthRecord),
    });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (isAdminRateLimited(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes and try again.' });
      return;
    }
    if (OWNER_ADMIN_PASSWORD || ownerAuthRecord) {
      res.status(409).json({ error: 'Owner password is already configured. Please sign in.' });
      return;
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Enter a valid owner email address.' });
      return;
    }
    if (OWNER_ADMIN_EMAIL && !safeStringEqual(email, OWNER_ADMIN_EMAIL)) {
      res.status(403).json({ error: 'Only the store owner email can claim access.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Choose a password between 8 and 128 characters.' });
      return;
    }
    const { salt, hash } = hashOwnerPassword(password);
    const nextRecord: OwnerAuthRecord = {
      email,
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    try {
      saveOwnerAuth(nextRecord);
      ownerAuthRecord = nextRecord;
    } catch {
      res.status(500).json({ error: 'Could not store owner password on this server.' });
      return;
    }
    const token = createOwnerToken(email);
    res.status(201).json({ ok: true, token, email });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (isAdminRateLimited(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes and try again.' });
      return;
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Enter both your owner email and password.' });
      return;
    }

    // Configured env password always takes precedence over a claimed fallback hash.
    if (OWNER_ADMIN_PASSWORD) {
      const emailOk = !OWNER_ADMIN_EMAIL || safeStringEqual(email, OWNER_ADMIN_EMAIL);
      const passOk = safeStringEqual(password, OWNER_ADMIN_PASSWORD);
      if (!emailOk || !passOk) {
        res.status(401).json({ error: 'Incorrect owner email or password.' });
        return;
      }
      const token = createOwnerToken(email);
      res.json({ ok: true, token, email });
      return;
    }

    if (!ownerAuthRecord) {
      res.status(503).json({
        error: 'Set up your owner password first before signing in.',
      });
      return;
    }

    const emailOk = safeStringEqual(email, ownerAuthRecord.email);
    const { hash } = hashOwnerPassword(password, ownerAuthRecord.salt);
    const passOk = safeStringEqual(hash, ownerAuthRecord.hash);
    if (!emailOk || !passOk) {
      res.status(401).json({ error: 'Incorrect owner email or password.' });
      return;
    }

    const token = createOwnerToken(ownerAuthRecord.email);
    res.json({ ok: true, token, email: ownerAuthRecord.email });
  });

  app.get('/api/drops/waitlist-counts', (req: Request, res: Response) => {
    const verified = verifyOwnerToken(extractOwnerToken(req));
    if (!verified) {
      res.status(401).json({ error: 'Owner authentication required.' });
      return;
    }
    const counts: Record<string, number> = {};
    for (const entry of waitlistStore) {
      counts[entry.dropId] = (counts[entry.dropId] ?? 0) + 1;
    }
    res.json({ ok: true, counts });
  });

  app.post('/api/drops/notify', (req: Request, res: Response) => {
    const dropId = req.body?.dropId;
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!isSafeDropId(dropId)) {
      res.status(400).json({ error: 'Invalid drop identifier.' });
      return;
    }
    if (!rawEmail || rawEmail.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    const exists = waitlistStore.some((w) => w.dropId === dropId && w.email === rawEmail);
    if (!exists) {
      waitlistStore = [
        ...waitlistStore.slice(-1999),
        { dropId, email: rawEmail, createdAt: new Date().toISOString() },
      ];
      saveWaitlist(waitlistStore);
    }
    const count = waitlistStore.filter((w) => w.dropId === dropId).length;
    res.status(exists ? 200 : 201).json({ ok: true, dropId, alreadySubscribed: exists, count });
  });

  app.post('/api/discounts/validate', (req: Request, res: Response) => {
    const totals = computeOrderTotals(req.body?.items, req.body?.code);
    if (!totals.ok) {
      res.status(400).json({ error: totals.error });
      return;
    }
    res.json({
      ok: true,
      code: totals.discountCode ?? '',
      discountAmount: totals.discountAmount,
      shippingFee: totals.shippingFee,
      total: totals.total,
      taxIncluded: totals.taxIncluded,
    });
  });

  // Pan-India address & PIN lookup (India Post PIN API + OSM Nominatim restricted to India)
  app.get('/api/address/search', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    if (!q) {
      res.json({ suggestions: [] });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      if (/^\d{6}$/.test(q)) {
        const pinRes = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (pinRes.ok) {
          const pinJson = (await pinRes.json()) as Array<{
            Status?: string;
            PostOffice?: Array<{
              Name?: string;
              Block?: string;
              District?: string;
              State?: string;
              Pincode?: string;
            }>;
          }>;
          const offices = pinJson?.[0]?.PostOffice ?? [];
          const suggestions = offices.slice(0, 6).map((po, idx) => ({
            id: `pin-${q}-${idx}`,
            label: `${po.Name ?? ''}, ${po.District ?? ''}, ${po.State ?? ''} ${po.Pincode ?? q}`,
            street: [po.Name, po.Block && po.Block !== 'NA' ? po.Block : '']
              .filter(Boolean)
              .join(', '),
            city: po.District ?? '',
            state: po.State ?? '',
            postalCode: po.Pincode ?? q,
          }));
          res.json({ suggestions });
          return;
        }
      }

      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.searchParams.set('q', q);
      url.searchParams.set('countrycodes', 'in');
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('addressdetails', '1');
      url.searchParams.set('limit', '6');

      const osmRes = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'GittFineFragrances/1.1 (checkout-address-search)',
          'Accept-Language': 'en-IN,en;q=0.9',
        },
        signal: controller.signal,
      });
      if (!osmRes.ok) {
        res.json({ suggestions: [] });
        return;
      }

      const rows = (await osmRes.json()) as Array<{
        place_id?: number;
        display_name?: string;
        address?: {
          house_number?: string;
          road?: string;
          neighbourhood?: string;
          suburb?: string;
          city?: string;
          town?: string;
          village?: string;
          state_district?: string;
          state?: string;
          postcode?: string;
        };
      }>;

      const suggestions = rows.map((row) => {
        const a = row.address ?? {};
        const street =
          [a.house_number, a.road, a.neighbourhood, a.suburb].filter(Boolean).join(', ') ||
          (row.display_name ?? '').split(',').slice(0, 2).join(', ').trim();
        const city = a.city || a.town || a.village || a.state_district || '';
        const postcode = (a.postcode ?? '').replace(/\D/g, '').slice(0, 6);
        return {
          id: String(row.place_id ?? row.display_name),
          label: row.display_name ?? street,
          street,
          city,
          state: a.state ?? '',
          postalCode: postcode.length === 6 ? postcode : '',
        };
      });

      res.json({ suggestions });
    } catch {
      res.json({ suggestions: [] });
    } finally {
      clearTimeout(timeout);
    }
  });

  app.post('/api/orders/create', async (req: Request, res: Response) => {
    const totals = computeOrderTotals(req.body?.items, req.body?.discountCode);
    if (!totals.ok) {
      res.status(400).json({ error: totals.error });
      return;
    }

    const shippingCheck = validateShippingInput(req.body?.shipping);
    if (!shippingCheck.ok) {
      res.status(400).json({ error: shippingCheck.error });
      return;
    }

    const billingCheck = validateBillingAddress(req.body?.billingAddress);
    if (!billingCheck.ok) {
      res.status(400).json({ error: billingCheck.error });
      return;
    }

    if (RAZORPAY_CONFIG.mode === 'invalid') {
      res.status(400).json({ error: RAZORPAY_CONFIG.issue ?? 'Razorpay configuration is incomplete.' });
      return;
    }

    const orderNumber = nextOrderNumber();
    let razorpayOrderId: string;
    const mode: 'live' | 'test' | 'sandbox' =
      RAZORPAY_CONFIG.mode === 'live' || RAZORPAY_CONFIG.mode === 'test'
        ? RAZORPAY_CONFIG.mode
        : 'sandbox';

    if (IS_REMOTE_RAZORPAY) {
      const remote = await createRazorpayRemoteOrder(totals.amountPaise, orderNumber, {
        customerName: shippingCheck.shipping.fullName,
        city: shippingCheck.shipping.city,
        state: shippingCheck.shipping.state,
        postalCode: shippingCheck.shipping.postalCode,
      });
      if (!remote.ok) {
        res.status(502).json({ error: remote.error });
        return;
      }
      razorpayOrderId = remote.id;
    } else {
      razorpayOrderId = `order_blab_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    }

    const pendingOrder: StoredOrder = {
      orderNumber,
      createdAt: formatIndianDate(),
      items: totals.items,
      subtotal: totals.subtotal,
      shippingFee: totals.shippingFee,
      discountCode: totals.discountCode,
      discountAmount: totals.discountAmount,
      total: totals.total,
      taxIncluded: totals.taxIncluded,
      shipping: {
        ...shippingCheck.shipping,
        paymentMethod: 'razorpay',
      },
      ...(billingCheck.billingAddress ? { billingAddress: billingCheck.billingAddress } : {}),
      status: 'Pending Payment',
      paymentStatus: 'pending',
      paymentMode: mode,
      paymentVerified: false,
      razorpayOrderId,
      labName: BOMBAY_LAB_NAME,
      labStatus: `Awaiting payment confirmation for ${BOMBAY_LAB_NAME}`,
    };

    ordersStore = [pendingOrder, ...ordersStore];
    saveOrders(ordersStore);

    const orderToken = createSignedOrderToken(
      pendingOrder as unknown as Record<string, unknown>,
      TOKEN_SECRET,
    );

    res.status(201).json({
      orderNumber,
      orderToken,
      razorpayOrderId,
      amount: totals.total,
      amountPaise: totals.amountPaise,
      discountCode: totals.discountCode,
      discountAmount: totals.discountAmount,
      taxIncluded: totals.taxIncluded,
      currency: 'INR',
      keyId: IS_REMOTE_RAZORPAY ? RAZORPAY_CONFIG.keyId : null,
      mode,
      labName: BOMBAY_LAB_NAME,
    });
  });

  app.post('/api/orders/verify', async (req: Request, res: Response) => {
    const orderNumber = req.body?.orderNumber;
    const razorpayOrderId =
      typeof req.body?.razorpayOrderId === 'string' ? req.body.razorpayOrderId.trim() : '';
    const requestedChannel: RazorpayChannel =
      typeof req.body?.channel === 'string' && VALID_CHANNELS.has(req.body.channel as RazorpayChannel)
        ? (req.body.channel as RazorpayChannel)
        : 'UPI';

    if (!isSafeOrderNumber(orderNumber)) {
      res.status(400).json({ error: 'Invalid order number.' });
      return;
    }

    let idx = ordersStore.findIndex((o) => o.orderNumber === orderNumber);
    if (idx === -1 && req.body?.orderToken) {
      const recovered = verifySignedOrderToken<StoredOrder>(req.body.orderToken, TOKEN_SECRET);
      if (recovered && recovered.orderNumber === orderNumber) {
        ordersStore = [recovered, ...ordersStore];
        idx = 0;
      }
    }

    if (idx === -1) {
      res.status(404).json({ error: 'Order not found on server.' });
      return;
    }

    const order = ordersStore[idx];
    if (order.paymentStatus === 'paid' && order.status === 'Accepted') {
      const updated = await sendOrderWhatsAppIfOptedIn(order);
      ordersStore[idx] = updated;
      saveOrders(ordersStore);
      res.json({ ok: true, order: sanitizeOrderForClient(updated) });
      return;
    }

    if (!razorpayOrderId || order.razorpayOrderId !== razorpayOrderId) {
      res.status(400).json({ error: 'Razorpay order ID mismatch.' });
      return;
    }

    let paymentRef = '';
    let resolvedChannel: RazorpayChannel = requestedChannel;

    if (order.paymentMode === 'live' || order.paymentMode === 'test') {
      const paymentId =
        typeof req.body?.razorpayPaymentId === 'string' ? req.body.razorpayPaymentId.trim() : '';
      const signature =
        typeof req.body?.razorpaySignature === 'string' ? req.body.razorpaySignature.trim() : '';

      const valid = verifyRazorpaySignature(
        razorpayOrderId,
        paymentId,
        signature,
        RAZORPAY_KEY_SECRET,
      );
      if (!valid) {
        res.status(400).json({ error: 'Payment signature verification failed.' });
        return;
      }

      const remotePayment = await fetchRazorpayRemotePayment(paymentId);
      if (!remotePayment.ok) {
        res.status(502).json({ error: remotePayment.error });
        return;
      }
      const checked = validateCapturedPayment(
        remotePayment.payment,
        razorpayOrderId,
        order.total * 100,
      );
      if (!checked.ok) {
        res.status(400).json({ error: checked.error });
        return;
      }
      paymentRef = paymentId;
      resolvedChannel = checked.channel ?? mapRazorpayMethodToChannel(remotePayment.payment.method);
    } else {
      if (requestedChannel === 'UPI') {
        const upiId = typeof req.body?.upiId === 'string' ? req.body.upiId.trim() : '';
        if (!upiId.includes('@')) {
          res.status(400).json({ error: 'Enter a valid UPI ID.' });
          return;
        }
      }
      paymentRef = `pay_blab_${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
      const sandboxSig = signPaymentPayload(razorpayOrderId, paymentRef, SANDBOX_SIGNING_SECRET);
      const valid = verifyRazorpaySignature(
        razorpayOrderId,
        paymentRef,
        sandboxSig,
        SANDBOX_SIGNING_SECRET,
      );
      if (!valid) {
        res.status(500).json({ error: 'Could not verify preview payment.' });
        return;
      }
    }

    const acceptance = createBombayLabAcceptance(order.orderNumber);
    let updated: StoredOrder = {
      ...order,
      shipping: {
        ...order.shipping,
        paymentMethod: 'razorpay',
        razorpayChannel: resolvedChannel,
        paymentRef,
      },
      paymentStatus: 'paid',
      paymentVerified: true,
      ...acceptance,
    };

    ordersStore[idx] = updated;
    saveOrders(ordersStore);

    updated = await sendOrderWhatsAppIfOptedIn(updated);
    ordersStore[idx] = updated;
    saveOrders(ordersStore);

    res.json({ ok: true, order: sanitizeOrderForClient(updated) });
  });

  app.post('/api/orders/cod', async (req: Request, res: Response) => {
    const totals = computeOrderTotals(req.body?.items, req.body?.discountCode);
    if (!totals.ok) {
      res.status(400).json({ error: totals.error });
      return;
    }

    const shippingCheck = validateShippingInput(req.body?.shipping);
    if (!shippingCheck.ok) {
      res.status(400).json({ error: shippingCheck.error });
      return;
    }

    const billingCheck = validateBillingAddress(req.body?.billingAddress);
    if (!billingCheck.ok) {
      res.status(400).json({ error: billingCheck.error });
      return;
    }

    const orderNumber = nextOrderNumber();
    const acceptance = createBombayLabAcceptance(orderNumber);
    let order: StoredOrder = {
      orderNumber,
      createdAt: formatIndianDate(),
      items: totals.items,
      subtotal: totals.subtotal,
      shippingFee: totals.shippingFee,
      discountCode: totals.discountCode,
      discountAmount: totals.discountAmount,
      total: totals.total,
      taxIncluded: totals.taxIncluded,
      shipping: {
        ...shippingCheck.shipping,
        paymentMethod: 'cod',
      },
      ...(billingCheck.billingAddress ? { billingAddress: billingCheck.billingAddress } : {}),
      paymentStatus: 'cod_pending',
      paymentMode: 'cod',
      paymentVerified: true,
      ...acceptance,
    };

    ordersStore = [order, ...ordersStore];
    saveOrders(ordersStore);

    order = await sendOrderWhatsAppIfOptedIn(order);
    ordersStore[0] = order;
    saveOrders(ordersStore);

    res.status(201).json({ ok: true, order: sanitizeOrderForClient(order) });
  });

  app.get('/api/orders/:orderNumber', (req: Request, res: Response) => {
    const orderNumber = req.params.orderNumber;
    if (!isSafeOrderNumber(orderNumber)) {
      res.status(400).json({ error: 'Invalid order number.' });
      return;
    }
    const order = ordersStore.find((o) => o.orderNumber === orderNumber);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ ok: true, order: sanitizeOrderForClient(order) });
  });

  app.post('/api/orders/lookup', (req: Request, res: Response) => {
    const list = req.body?.orderNumbers;
    if (!Array.isArray(list)) {
      res.status(400).json({ error: 'orderNumbers must be an array.' });
      return;
    }
    const allowed = new Set(list.filter(isSafeOrderNumber).slice(0, 50));
    const matches = ordersStore
      .filter((o) => allowed.has(o.orderNumber) && o.status === 'Accepted')
      .map(sanitizeOrderForClient);
    res.json({ ok: true, orders: matches });
  });

  return app;
}

const apiApp = createApiApp();
export default apiApp;

async function startServer() {
  const app = apiApp;
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr =
      process.env.DISABLE_HMR === 'true' ||
      Boolean(process.env.CLOUD_RUN_TIMEOUT_SECONDS) ||
      Boolean(process.env.APP_URL?.includes('.run.app'));
    if (disableHmr) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : undefined,
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(
      `ĞÌŤŤ server listening on http://${HOST}:${PORT} (Razorpay: ${RAZORPAY_CONFIG.mode}, Fulfillment: ${BOMBAY_LAB_NAME})`,
    );
  });
}

const isDirectEntry =
  !IS_VERCEL &&
  Boolean(process.argv[1]) &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectEntry) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
