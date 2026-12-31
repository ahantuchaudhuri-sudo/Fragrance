import crypto from 'node:crypto';
import { getMonthlyRestockQuantity } from '../src/data/monthlyDrops.ts';
import path from 'node:path';
import { validateIndianPincodeForState } from '../src/data/indiaPincodes.ts';
import { validatePhoneNumber } from '../src/data/countryDialCodes.ts';

export const BOMBAY_LAB_NAME = 'The Bombay Lab';
export const FREE_SHIPPING_THRESHOLD = 2999;
export const STANDARD_SHIPPING_FEE = 149;

export type RazorpayChannel =
  | 'UPI'
  | 'Card'
  | 'Netbanking'
  | 'Wallet'
  | 'EMI'
  | 'Pay Later';

export interface RazorpayConfigStatus {
  configured: boolean;
  mode: 'live' | 'test' | 'invalid' | 'sandbox';
  keyId: string | null;
  keyIdValid: boolean;
  webhookConfigured: boolean;
  currency: 'INR';
  labName: string;
  issue: string | null;
}

export function cleanEnvSecret(value: string | undefined): string {
  return (value ?? '').trim().replace(/^["']|["']$/g, '').trim();
}

export function inspectRazorpayConfig(
  rawKeyId: string | undefined,
  rawKeySecret: string | undefined,
  rawWebhookSecret: string | undefined,
): RazorpayConfigStatus {
  const keyId = cleanEnvSecret(rawKeyId);
  const keySecret = cleanEnvSecret(rawKeySecret);
  const webhookConfigured = Boolean(cleanEnvSecret(rawWebhookSecret));

  if (!keyId && !keySecret) {
    return {
      configured: false,
      mode: 'sandbox',
      keyId: null,
      keyIdValid: false,
      webhookConfigured,
      currency: 'INR',
      labName: BOMBAY_LAB_NAME,
      issue: null,
    };
  }

  if (!keyId || !keySecret) {
    return {
      configured: false,
      mode: 'invalid',
      keyId: null,
      keyIdValid: false,
      webhookConfigured,
      currency: 'INR',
      labName: BOMBAY_LAB_NAME,
      issue: !keyId
        ? 'RAZORPAY_KEY_ID is missing. Add both RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings → Secrets.'
        : 'RAZORPAY_KEY_SECRET is missing. Add both RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings → Secrets.',
    };
  }

  const isLiveKey = /^rzp_live_[A-Za-z0-9]{10,}$/.test(keyId);
  const isTestKey = /^rzp_test_[A-Za-z0-9]{10,}$/.test(keyId);

  if (!isLiveKey && !isTestKey) {
    return {
      configured: false,
      mode: 'invalid',
      keyId: null,
      keyIdValid: false,
      webhookConfigured,
      currency: 'INR',
      labName: BOMBAY_LAB_NAME,
      issue:
        'RAZORPAY_KEY_ID must start with rzp_live_ or rzp_test_. Copy the API Key ID from Razorpay Dashboard → Account & Settings → API Keys.',
    };
  }

  return {
    configured: true,
    mode: isLiveKey ? 'live' : 'test',
    keyId,
    keyIdValid: true,
    webhookConfigured,
    currency: 'INR',
    labName: BOMBAY_LAB_NAME,
    issue: null,
  };
}

export function mapRazorpayHttpError(status: number, bodyText: string): string {
  let description = '';
  try {
    const parsed = JSON.parse(bodyText) as { error?: { description?: unknown } };
    if (typeof parsed.error?.description === 'string') {
      description = parsed.error.description.trim().slice(0, 160);
    }
  } catch {
    // ignore non-JSON body
  }

  if (status === 401) {
    return 'Razorpay authentication failed. Confirm RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET match the same mode (Live or Test).';
  }
  if (status === 403) {
    return description
      ? `Razorpay access denied: ${description}`
      : 'This Razorpay account is not permitted to create orders yet.';
  }
  if (status === 400) {
    return description
      ? `Razorpay rejected the order request: ${description}`
      : 'Razorpay rejected the order request. Please double-check your delivery details.';
  }
  return 'Razorpay could not create a payment order right now. Please try again shortly.';
}

export function computeInclusiveGst(totalInr: number, gstRatePercent = 18): number {
  if (!Number.isFinite(totalInr) || totalInr <= 0) return 0;
  return Math.round(((totalInr * gstRatePercent) / (100 + gstRatePercent)) * 100) / 100;
}

export interface ServerCatalogVariant {
  productId: string;
  handle: string;
  title: string;
  imageUrl: string;
  variantId: string;
  size: '30 ml' | '50 ml' | '100 ml';
  sku: string;
  price: number;
  inventoryQty: number;
}

export const SERVER_VARIANTS: Record<string, ServerCatalogVariant> = {
  'mm-30': {
    productId: 'prod-malabar-mornings',
    handle: 'malabar-mornings',
    title: 'Malabar Mornings',
    imageUrl: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg',
    variantId: 'mm-30',
    size: '30 ml',
    sku: 'ZT-MM-30',
    price: 1399,
    inventoryQty: 24,
  },
  'mm-50': {
    productId: 'prod-malabar-mornings',
    handle: 'malabar-mornings',
    title: 'Malabar Mornings',
    imageUrl: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg',
    variantId: 'mm-50',
    size: '50 ml',
    sku: 'ZT-MM-50',
    price: 1999,
    inventoryQty: 19,
  },
  'mm-100': {
    productId: 'prod-malabar-mornings',
    handle: 'malabar-mornings',
    title: 'Malabar Mornings',
    imageUrl: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg',
    variantId: 'mm-100',
    size: '100 ml',
    sku: 'ZT-MM-100',
    price: 3299,
    inventoryQty: 11,
  },
  'sp-30': {
    productId: 'prod-sunsets-pondicherry',
    handle: 'sunsets-pondicherry',
    title: 'Sunsets in Pondicherry',
    imageUrl: '/src/assets/images/gitt_sunsets_pondicherry_1798667839966.jpg',
    variantId: 'sp-30',
    size: '30 ml',
    sku: 'ZT-SP-30',
    price: 1399,
    inventoryQty: 28,
  },
  'sp-50': {
    productId: 'prod-sunsets-pondicherry',
    handle: 'sunsets-pondicherry',
    title: 'Sunsets in Pondicherry',
    imageUrl: '/src/assets/images/gitt_sunsets_pondicherry_1798667839966.jpg',
    variantId: 'sp-50',
    size: '50 ml',
    sku: 'ZT-SP-50',
    price: 1999,
    inventoryQty: 16,
  },
  'sp-100': {
    productId: 'prod-sunsets-pondicherry',
    handle: 'sunsets-pondicherry',
    title: 'Sunsets in Pondicherry',
    imageUrl: '/src/assets/images/gitt_sunsets_pondicherry_1798667839966.jpg',
    variantId: 'sp-100',
    size: '100 ml',
    sku: 'ZT-SP-100',
    price: 3299,
    inventoryQty: 9,
  },
  'wl-30': {
    productId: 'prod-winds-ladakh',
    handle: 'winds-of-ladakh',
    title: 'Winds of Ladakh',
    imageUrl: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
    variantId: 'wl-30',
    size: '30 ml',
    sku: 'ZT-WL-30',
    price: 1399,
    inventoryQty: 20,
  },
  'wl-50': {
    productId: 'prod-winds-ladakh',
    handle: 'winds-of-ladakh',
    title: 'Winds of Ladakh',
    imageUrl: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
    variantId: 'wl-50',
    size: '50 ml',
    sku: 'ZT-WL-50',
    price: 1999,
    inventoryQty: 22,
  },
  'wl-100': {
    productId: 'prod-winds-ladakh',
    handle: 'winds-of-ladakh',
    title: 'Winds of Ladakh',
    imageUrl: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
    variantId: 'wl-100',
    size: '100 ml',
    sku: 'ZT-WL-100',
    price: 3299,
    inventoryQty: 14,
  },
  'sb-30': {
    productId: 'prod-sundays-bandra',
    handle: 'sundays-in-bandra',
    title: 'Sundays in Bandra',
    imageUrl: '/src/assets/images/gitt_sundays_bandra_1798667842003.jpg',
    variantId: 'sb-30',
    size: '30 ml',
    sku: 'ZT-SB-30',
    price: 1399,
    inventoryQty: 30,
  },
  'sb-50': {
    productId: 'prod-sundays-bandra',
    handle: 'sundays-in-bandra',
    title: 'Sundays in Bandra',
    imageUrl: '/src/assets/images/gitt_sundays_bandra_1798667842003.jpg',
    variantId: 'sb-50',
    size: '50 ml',
    sku: 'ZT-SB-50',
    price: 1999,
    inventoryQty: 18,
  },
  'sb-100': {
    productId: 'prod-sundays-bandra',
    handle: 'sundays-in-bandra',
    title: 'Sundays in Bandra',
    imageUrl: '/src/assets/images/gitt_sundays_bandra_1798667842003.jpg',
    variantId: 'sb-100',
    size: '100 ml',
    sku: 'ZT-SB-100',
    price: 3299,
    inventoryQty: 12,
  },
  'eg-30': {
    productId: 'prod-echoes-ganga',
    handle: 'echoes-of-ganga',
    title: 'Echoes of Ganga',
    imageUrl: '/src/assets/images/gitt_echoes_ganga_1798667841709.jpg',
    variantId: 'eg-30',
    size: '30 ml',
    sku: 'ZT-EG-30',
    price: 1399,
    inventoryQty: 14,
  },
  'eg-50': {
    productId: 'prod-echoes-ganga',
    handle: 'echoes-of-ganga',
    title: 'Echoes of Ganga',
    imageUrl: '/src/assets/images/gitt_echoes_ganga_1798667841709.jpg',
    variantId: 'eg-50',
    size: '50 ml',
    sku: 'ZT-EG-50',
    price: 1999,
    inventoryQty: 11,
  },
  'eg-100': {
    productId: 'prod-echoes-ganga',
    handle: 'echoes-of-ganga',
    title: 'Echoes of Ganga',
    imageUrl: '/src/assets/images/gitt_echoes_ganga_1798667841709.jpg',
    variantId: 'eg-100',
    size: '100 ml',
    sku: 'ZT-EG-100',
    price: 3299,
    inventoryQty: 7,
  },
  'om-30': {
    productId: 'prod-old-manali-lanes',
    handle: 'old-manali-lanes',
    title: 'Old Manali Lanes',
    imageUrl: '/src/assets/images/gitt_old_manali_lanes_1798701104745.jpg',
    variantId: 'om-30',
    size: '30 ml',
    sku: 'ZT-OM-30',
    price: 1399,
    inventoryQty: 18,
  },
  'om-50': {
    productId: 'prod-old-manali-lanes',
    handle: 'old-manali-lanes',
    title: 'Old Manali Lanes',
    imageUrl: '/src/assets/images/gitt_old_manali_lanes_1798701104745.jpg',
    variantId: 'om-50',
    size: '50 ml',
    sku: 'ZT-OM-50',
    price: 1999,
    inventoryQty: 15,
  },
  'om-100': {
    productId: 'prod-old-manali-lanes',
    handle: 'old-manali-lanes',
    title: 'Old Manali Lanes',
    imageUrl: '/src/assets/images/gitt_old_manali_lanes_1798701104745.jpg',
    variantId: 'om-100',
    size: '100 ml',
    sku: 'ZT-OM-100',
    price: 3299,
    inventoryQty: 8,
  },
  'mn-30': {
    productId: 'prod-mysore-noir',
    handle: 'mysore-noir',
    title: 'Mysore Noir',
    imageUrl: '/src/assets/images/gitt_mysore_noir_1798667841597.jpg',
    variantId: 'mn-30',
    size: '30 ml',
    sku: 'ZT-MN-30',
    price: 1599,
    inventoryQty: 22,
  },
  'mn-50': {
    productId: 'prod-mysore-noir',
    handle: 'mysore-noir',
    title: 'Mysore Noir',
    imageUrl: '/src/assets/images/gitt_mysore_noir_1798667841597.jpg',
    variantId: 'mn-50',
    size: '50 ml',
    sku: 'ZT-MN-50',
    price: 2299,
    inventoryQty: 16,
  },
  'mn-100': {
    productId: 'prod-mysore-noir',
    handle: 'mysore-noir',
    title: 'Mysore Noir',
    imageUrl: '/src/assets/images/gitt_mysore_noir_1798667841597.jpg',
    variantId: 'mn-100',
    size: '100 ml',
    sku: 'ZT-MN-100',
    price: 3699,
    inventoryQty: 8,
  },
};

export interface OrderItemInput {
  variantId: unknown;
  quantity: unknown;
}

export interface NormalizedOrderItem {
  productId: string;
  handle: string;
  title: string;
  imageUrl: string;
  variantId: string;
  size: '30 ml' | '50 ml' | '100 ml';
  sku: string;
  price: number;
  quantity: number;
}

export interface OrderTotalsResult {
  ok: true;
  items: NormalizedOrderItem[];
  subtotal: number;
  discountCode?: string;
  discountAmount: number;
  shippingFee: number;
  total: number;
  taxIncluded: number;
  amountPaise: number;
}

export interface ValidationError {
  ok: false;
  error: string;
}

export interface NormalizedShipping {
  fullName: string;
  email: string;
  phone: string;
  whatsappPhone?: string;
  whatsappUpdates?: boolean;
  address: string;
  apartment?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
}

export interface BombayLabAcceptance {
  status: 'Accepted';
  labName: string;
  labStatus: string;
  labBatchCode: string;
  labAcceptedAt: string;
}

export interface DiscountDefinition {
  code: string;
  label: string;
  type: 'percent' | 'flat' | 'free_shipping';
  value: number;
  minSubtotal?: number;
}

export const SERVER_DISCOUNTS: Record<string, DiscountDefinition> = {
  GITT10: { code: 'GITT10', label: '10% off your order', type: 'percent', value: 10 },
  WELCOME10: { code: 'WELCOME10', label: '10% welcome privilege', type: 'percent', value: 10 },
  BOMBAY500: {
    code: 'BOMBAY500',
    label: '₹500 off orders ₹2,999+',
    type: 'flat',
    value: 500,
    minSubtotal: 2999,
  },
  FREESHIP: {
    code: 'FREESHIP',
    label: 'Complimentary standard delivery',
    type: 'free_shipping',
    value: 0,
  },
};

export function evaluateDiscount(
  rawCode: unknown,
  subtotal: number,
  baseShippingFee: number,
):
  | { ok: true; code?: string; discountAmount: number; shippingFee: number; label?: string }
  | ValidationError {
  const code = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
  if (!code) {
    return { ok: true, discountAmount: 0, shippingFee: baseShippingFee };
  }
  const def = Object.hasOwn(SERVER_DISCOUNTS, code) ? SERVER_DISCOUNTS[code] : undefined;
  if (!def) {
    return { ok: false, error: 'Enter a valid discount code.' };
  }
  if (def.minSubtotal && subtotal < def.minSubtotal) {
    return {
      ok: false,
      error: `${def.code} requires a minimum order value of ₹${def.minSubtotal.toLocaleString('en-IN')}.`,
    };
  }
  if (def.type === 'free_shipping') {
    return { ok: true, code: def.code, discountAmount: 0, shippingFee: 0, label: def.label };
  }
  const discountAmount =
    def.type === 'percent'
      ? Math.round((subtotal * def.value) / 100)
      : Math.min(subtotal, def.value);

  return {
    ok: true,
    code: def.code,
    discountAmount,
    shippingFee: baseShippingFee,
    label: def.label,
  };
}

export function computeOrderTotals(
  rawItems: unknown,
  rawDiscountCode?: unknown,
): OrderTotalsResult | ValidationError {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false, error: 'Your bag is empty.' };
  }
  if (rawItems.length > 25) {
    return { ok: false, error: 'Too many line items in a single order.' };
  }

  const merged = new Map<string, number>();

  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'Invalid bag item payload.' };
    }
    const { variantId, quantity } = raw as OrderItemInput;
    if (typeof variantId !== 'string' || !Object.hasOwn(SERVER_VARIANTS, variantId)) {
      return { ok: false, error: 'Unknown fragrance variant in your bag.' };
    }
    const qty = typeof quantity === 'number' ? Math.floor(quantity) : Number.NaN;
    const variant = SERVER_VARIANTS[variantId];
    if (!Number.isFinite(qty) || qty < 1 || qty > Math.min(20, variant.inventoryQty)) {
      return {
        ok: false,
        error: `Quantity for ${variant.title} (${variant.size}) must be between 1 and ${Math.min(20, variant.inventoryQty)}.`,
      };
    }
    const nextQty = (merged.get(variantId) ?? 0) + qty;
    if (nextQty > variant.inventoryQty) {
      return {
        ok: false,
        error: `Insufficient stock for ${variant.title} (${variant.size}).`,
      };
    }
    merged.set(variantId, nextQty);
  }

  const items: NormalizedOrderItem[] = [];
  let subtotal = 0;
  for (const [variantId, quantity] of merged.entries()) {
    const v = SERVER_VARIANTS[variantId];
    items.push({
      productId: v.productId,
      handle: v.handle,
      title: v.title,
      imageUrl: v.imageUrl,
      variantId: v.variantId,
      size: v.size,
      sku: v.sku,
      price: v.price,
      quantity,
    });
    subtotal += v.price * quantity;
  }

  const baseShippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const discountRes = evaluateDiscount(rawDiscountCode, subtotal, baseShippingFee);
  if (!discountRes.ok) return discountRes;

  const discountAmount = discountRes.discountAmount;
  const shippingFee = discountRes.shippingFee;
  const total = Math.max(0, subtotal - discountAmount + shippingFee);
  const taxIncluded = computeInclusiveGst(total);

  return {
    ok: true,
    items,
    subtotal,
    ...(discountRes.code ? { discountCode: discountRes.code } : {}),
    discountAmount,
    shippingFee,
    total,
    taxIncluded,
    amountPaise: total * 100,
  };
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

export function validateShippingInput(
  raw: unknown,
): { ok: true; shipping: NormalizedShipping } | ValidationError {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Shipping details are required.' };
  }
  const src = raw as Record<string, unknown>;
  const fullName = cleanText(src.fullName, 120);
  const email = cleanText(src.email, 160).toLowerCase();
  const phone = cleanText(src.phone, 24);
  const whatsappPhone = cleanText(src.whatsappPhone, 24);
  const whatsappUpdates = src.whatsappUpdates === true;
  const address = cleanText(src.address, 260);
  const apartment = cleanText(src.apartment, 140);
  const city = cleanText(src.city, 80);
  const state = cleanText(src.state, 80);
  const postalCode = cleanText(src.postalCode, 10);
  const country = cleanText(src.country, 60) || 'India';

  if (fullName.length < 2) return { ok: false, error: 'Enter your full name.' };
  const hasEmail = email.length > 0;
  const hasPhone = phone.replace(/\D/g, '').length > 0;
  if (!hasEmail && !hasPhone) {
    return { ok: false, error: 'Enter your email or mobile phone number.' };
  }
  if (hasEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  if (hasPhone) {
    const phoneCheck = validatePhoneNumber(phone);
    if (!phoneCheck.ok) {
      return { ok: false, error: phoneCheck.error };
    }
  }
  if (whatsappUpdates) {
    const whatsappCheck = validatePhoneNumber(whatsappPhone);
    if (!whatsappCheck.ok) {
      return { ok: false, error: 'Enter a valid WhatsApp number or turn off WhatsApp updates.' };
    }
  }
  if (address.length < 1) return { ok: false, error: 'Enter your street address.' };
  if (city.length < 2 || state.length < 2) {
    return { ok: false, error: 'Enter both city and state.' };
  }

  const pinCheck = validateIndianPincodeForState(postalCode, state);
  if (!pinCheck.ok) {
    return { ok: false, error: pinCheck.error };
  }

  return {
    ok: true,
    shipping: {
      fullName,
      email,
      phone,
      ...(whatsappUpdates ? { whatsappPhone, whatsappUpdates: true } : { whatsappUpdates: false }),
      address,
      ...(apartment ? { apartment } : {}),
      city,
      state,
      postalCode,
      country,
    },
  };
}

export interface NormalizedBillingAddress {
  fullName: string;
  address: string;
  apartment?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export function validateBillingAddress(
  raw: unknown,
): { ok: true; billingAddress?: NormalizedBillingAddress } | ValidationError {
  if (raw === undefined || raw === null) {
    return { ok: true };
  }
  if (typeof raw !== 'object') {
    return { ok: false, error: 'Invalid billing address details.' };
  }
  const src = raw as Record<string, unknown>;
  const fullName = cleanText(src.fullName, 120);
  const address = cleanText(src.address, 260);
  const apartment = cleanText(src.apartment, 140);
  const city = cleanText(src.city, 80);
  const state = cleanText(src.state, 80);
  const postalCode = cleanText(src.postalCode, 10);
  const country = cleanText(src.country, 60) || 'India';

  if (fullName.length < 2) return { ok: false, error: 'Enter billing full name.' };
  if (address.length < 1) return { ok: false, error: 'Enter billing street address.' };
  if (city.length < 2 || state.length < 2) {
    return { ok: false, error: 'Enter both billing city and state.' };
  }

  const pinCheck = validateIndianPincodeForState(postalCode, state);
  if (!pinCheck.ok) {
    return { ok: false, error: `Billing: ${pinCheck.error}` };
  }

  return {
    ok: true,
    billingAddress: {
      fullName,
      address,
      ...(apartment ? { apartment } : {}),
      city,
      state,
      postalCode,
      country,
    },
  };
}

export function signPaymentPayload(orderId: string, paymentId: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string,
): boolean {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = signPaymentPayload(orderId, paymentId, secret);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export function verifyWebhookSignature(
  rawBody: Buffer | string,
  signature: string,
  secret: string,
): boolean {
  if (!signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(signature.trim(), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export function mapRazorpayMethodToChannel(method: unknown): RazorpayChannel {
  switch (typeof method === 'string' ? method.toLowerCase() : '') {
    case 'upi':
      return 'UPI';
    case 'card':
      return 'Card';
    case 'netbanking':
      return 'Netbanking';
    case 'wallet':
      return 'Wallet';
    case 'emi':
      return 'EMI';
    case 'paylater':
      return 'Pay Later';
    default:
      return 'UPI';
  }
}

export function validateCapturedPayment(
  payment: unknown,
  expectedOrderId: string,
  expectedAmountPaise: number,
): { ok: true; channel: RazorpayChannel; status: 'captured' | 'authorized' } | ValidationError {
  if (!payment || typeof payment !== 'object') {
    return { ok: false, error: 'Razorpay returned an empty payment record.' };
  }
  const p = payment as Record<string, unknown>;
  if (p.order_id !== expectedOrderId) {
    return { ok: false, error: 'Payment does not belong to this order.' };
  }
  if (p.currency !== 'INR') {
    return { ok: false, error: 'Unexpected payment currency.' };
  }
  if (p.amount !== expectedAmountPaise) {
    return { ok: false, error: 'Paid amount does not match the order total.' };
  }
  if (p.status !== 'captured' && p.status !== 'authorized') {
    return {
      ok: false,
      error: `Payment is not complete (status: ${String(p.status ?? 'unknown')}).`,
    };
  }
  return {
    ok: true,
    channel: mapRazorpayMethodToChannel(p.method),
    status: p.status,
  };
}

export function createBombayLabAcceptance(
  orderNumber: string,
  now: Date = new Date(),
): BombayLabAcceptance {
  const numPart = orderNumber.replace(/\D/g, '').slice(-4).padStart(4, '0');
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const year = String(now.getUTCFullYear()).slice(-2);
  return {
    status: 'Accepted',
    labName: BOMBAY_LAB_NAME,
    labStatus: `Accepted by ${BOMBAY_LAB_NAME}`,
    labBatchCode: `BL-${year}${month}-${numPart}`,
    labAcceptedAt: now.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

export function isSafeOrderNumber(value: unknown): value is string {
  return typeof value === 'string' && /^ZT-\d{4,10}$/.test(value);
}

export function resolveOrdersFilePath(baseDir: string): string {
  const resolvedBase = path.resolve(baseDir);
  const target = path.resolve(resolvedBase, 'data', 'orders.json');
  if (!target.startsWith(resolvedBase + path.sep)) {
    throw new Error('Orders storage path escaped base directory');
  }
  return target;
}

export function createSignedOrderToken(payload: Record<string, unknown>, secret: string): string {
  const json = JSON.stringify(payload);
  const b64 = Buffer.from(json, 'utf8').toString('base64url');
  const hmac = crypto.createHmac('sha256', secret).update(b64).digest('base64url');
  return `${b64}.${hmac}`;
}

export function verifySignedOrderToken<T = Record<string, unknown>>(
  token: unknown,
  secret: string,
): T | null {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64, hmac] = parts;
  if (!b64 || !hmac) return null;
  const expected = crypto.createHmac('sha256', secret).update(b64).digest('base64url');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(hmac, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return null;
  if (!crypto.timingSafeEqual(expectedBuf, receivedBuf)) return null;
  try {
    const raw = Buffer.from(b64, 'base64url').toString('utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

for (const variant of Object.values(SERVER_VARIANTS)) {
  variant.inventoryQty += getMonthlyRestockQuantity(variant.handle, variant.size);
}
