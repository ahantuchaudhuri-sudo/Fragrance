import { useEffect, useState, type FormEvent } from 'react';
import { Banknote, Check, ChevronDown, ExternalLink, MapPin, ShieldCheck, Tag } from 'lucide-react';
import { BRAND_NAME, formatPrice } from '@/src/data/catalog';
import {
  INDIAN_STATES,
  inferStateFromPincode,
  validateIndianPincodeForState,
} from '@/src/data/indiaPincodes';
import {
  COUNTRY_DIAL_CODES,
  DEFAULT_INDIA_DIAL,
  clampPhoneContactInput,
  type CountryDialCode,
  applyCountryDialCode,
  detectCountryFromDialPrefix,
  isLikelyPhoneInput,
  validatePhoneNumber,
} from '@/src/data/countryDialCodes';
import { useStore } from '@/src/context/StoreContext';
import ResilientImage from '@/src/components/ResilientImage';
import RazorpayModal from '@/src/components/RazorpayModal';
import AddressAutocompleteInput from '@/src/components/AddressAutocompleteInput';
import CountryPhoneContactInput from '@/src/components/CountryPhoneContactInput';
import type { Order, RouteView } from '@/src/types/store';

interface CheckoutPageProps {
  navigate: (next: RouteView) => void;
}

type RazorpayMode = 'live' | 'test' | 'invalid' | 'sandbox';

interface PendingRazorpaySession {
  orderNumber: string;
  orderToken?: string;
  razorpayOrderId: string;
  amount: number;
  amountPaise: number;
  currency: string;
  keyId: string | null;
  mode: 'live' | 'test' | 'sandbox';
  labName: string;
}

interface RazorpayCheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureEvent {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface SavedCheckoutInfo {
  contact?: string;
  countryIso?: string;
  firstName?: string;
  lastName?: string;
  address?: string;
  apartment?: string;
  city?: string;
  stateName?: string;
  postalCode?: string;
}

const SAVED_CHECKOUT_KEY = 'gitt_saved_checkout_v1';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response?: RazorpayFailureEvent) => void) => void;
    };
  }
}

function readSavedCheckout(): SavedCheckoutInfo {
  try {
    const raw = window.localStorage.getItem(SAVED_CHECKOUT_KEY);
    return raw ? (JSON.parse(raw) as SavedCheckoutInfo) : {};
  } catch {
    return {};
  }
}

function computeInclusiveGst(totalInr: number): number {
  if (!Number.isFinite(totalInr) || totalInr <= 0) return 0;
  return Math.round(((totalInr * 18) / 118) * 100) / 100;
}

function formatInrExact(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function loadRazorpayScript(retryAttempt = 0): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-razorpay-checkout="true"]',
    );
    if (existing) {
      if (existing.dataset.loadFailed === 'true') {
        existing.remove();
      } else {
        existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
        existing.addEventListener(
          'error',
          () => {
            existing.dataset.loadFailed = 'true';
            resolve(retryAttempt === 0 ? loadRazorpayScript(1) : false);
          },
          { once: true },
        );
        return;
      }
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.setAttribute('data-razorpay-checkout', 'true');
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      script.dataset.loadFailed = 'true';
      resolve(retryAttempt === 0 ? loadRazorpayScript(1) : false);
    };
    document.body.appendChild(script);
  });
}

async function fetchJsonWithRetry<T>(
  url: string,
  init?: RequestInit,
  retries = 1,
): Promise<{ ok: boolean; status: number; data: T | null }> {
  let lastStatus = 0;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, init);
      lastStatus = res.status;
      const text = await res.text();
      let parsed: T | null = null;
      if (text) {
        try {
          parsed = JSON.parse(text) as T;
        } catch {
          parsed = null;
        }
      }
      // Retry transient gateway/cold-start failures automatically so one click succeeds.
      if (attempt < retries && (res.status >= 502 || res.status === 429 || parsed === null)) {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }
      return { ok: res.ok && parsed !== null, status: res.status, data: parsed };
    } catch {
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }
    }
  }
  return { ok: false, status: lastStatus, data: null };
}

function InsetInputField({
  id,
  label,
  value,
  onChange,
  onBlur,
  required,
  maxLength,
  inputMode,
  placeholder,
  error,
  numeric,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  required?: boolean;
  maxLength?: number;
  inputMode?: 'text' | 'numeric' | 'tel' | 'email';
  placeholder?: string;
  error?: boolean;
  numeric?: boolean;
}) {
  return (
    <div className="relative">
      <label
        htmlFor={id}
        className="pointer-events-none absolute top-2 left-3.5 text-[11px] leading-none font-normal text-[#6b7280]"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        required={required}
        maxLength={maxLength}
        value={value}
        aria-invalid={error || undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder ?? ''}
        className={`min-h-[54px] w-full rounded-lg bg-white px-3.5 pt-6 pb-2 text-[14px] leading-tight text-[#111827] placeholder:text-[#9ca3af] focus:outline-none ${
          numeric ? 'tabular-nums' : ''
        } ${
          error ? 'ring-2 ring-red-400' : 'ring-1 ring-black/10 focus:ring-2 focus:ring-white/80'
        }`}
      />
    </div>
  );
}

export default function CheckoutPage({ navigate }: CheckoutPageProps) {
  const {
    cart,
    subtotal,
    shippingFee: baseShippingFee,
    totalQuantity,
    appliedPromo,
    recordAcceptedOrder,
    currentUser,
    openPolicy,
    dismissToast,
  } = useStore();

  const saved = readSavedCheckout();
  const initialParts = (currentUser?.name ?? '').trim().split(/\s+/);
  const initialCountry =
    COUNTRY_DIAL_CODES.find((c) => c.iso === saved.countryIso) ?? DEFAULT_INDIA_DIAL;

  const [contact, setContact] = useState(saved.contact ?? currentUser?.email ?? '');
  const [selectedCountry, setSelectedCountry] = useState<CountryDialCode>(initialCountry);
  const [whatsappUpdates, setWhatsappUpdates] = useState(false);
  const [whatsappContact, setWhatsappContact] = useState('');
  const [whatsappCountry, setWhatsappCountry] = useState<CountryDialCode>(initialCountry);
  const [firstName, setFirstName] = useState(
    saved.firstName ?? initialParts.slice(0, -1).join(' '),
  );
  const [lastName, setLastName] = useState(
    saved.lastName ?? (initialParts.length > 0 ? initialParts[initialParts.length - 1] : ''),
  );
  const [address, setAddress] = useState(saved.address ?? '');
  const [apartment, setApartment] = useState(saved.apartment ?? '');
  const [city, setCity] = useState(saved.city ?? '');
  const [stateName, setStateName] = useState(saved.stateName ?? '');
  const [postalCode, setPostalCode] = useState(saved.postalCode ?? '');
  const [pinTouched, setPinTouched] = useState(false);
  const [saveInfo, setSaveInfo] = useState(Boolean(saved.address || saved.contact));

  const [billingSame, setBillingSame] = useState(true);
  const [billingFirstName, setBillingFirstName] = useState('');
  const [billingLastName, setBillingLastName] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [billingApartment, setBillingApartment] = useState('');
  const [billingCity, setBillingCity] = useState('');
  const [billingState, setBillingState] = useState('');
  const [billingPostalCode, setBillingPostalCode] = useState('');

  const [discountInput, setDiscountInput] = useState(appliedPromo?.code ?? '');
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    amount: number;
    shippingFee: number;
  } | null>(appliedPromo);
  const [discountError, setDiscountError] = useState('');
  const [validatingDiscount, setValidatingDiscount] = useState(false);

  useEffect(() => {
    if (appliedPromo) {
      setDiscountInput(appliedPromo.code);
      setAppliedDiscount(appliedPromo);
    }
  }, [appliedPromo]);

  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [pendingSession, setPendingSession] = useState<PendingRazorpaySession | null>(null);
  const [razorpayMode, setRazorpayMode] = useState<RazorpayMode | null>(null);
  const [configIssue, setConfigIssue] = useState<string | null>(null);
  const [merchantName, setMerchantName] = useState('The Bombay Lab');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dismissToast();
    window.scrollTo({ top: 0, behavior: 'auto' });
    let cancelled = false;
    fetchJsonWithRetry<{ mode?: RazorpayMode; labName?: string; issue?: string | null }>(
      '/api/razorpay/config',
      undefined,
      1,
    )
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok || !data) {
          setRazorpayMode('sandbox');
          return;
        }
        const resolvedMode = data.mode ?? 'sandbox';
        setRazorpayMode(resolvedMode);
        setConfigIssue(data.issue ?? null);
        if (data.labName) setMerchantName(data.labName);
        if (resolvedMode === 'live' || resolvedMode === 'test') {
          void loadRazorpayScript();
        }
      })
      .catch(() => {
        if (!cancelled) setRazorpayMode('sandbox');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const HeaderBar = (
    <header className="border-b border-white/10 bg-[#3e524e]">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between px-6 py-5 sm:px-8">
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="text-[20px] font-semibold tracking-[-0.015em] text-white transition-opacity hover:opacity-85"
        >
          {merchantName}
        </button>
        <button
          type="button"
          onClick={() => navigate({ page: 'products' })}
          className="text-[12px] font-medium text-white/75 transition-colors hover:text-white"
        >
          Back to store
        </button>
      </div>
    </header>
  );

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-[#3e524e] text-white">
        {HeaderBar}
        <div className="mx-auto max-w-lg px-6 py-24 text-center">
          <h1 className="font-sans text-3xl font-semibold text-white">Your bag is empty</h1>
          <p className="mt-3 text-sm text-white/75">
            Add a fragrance to your bag before proceeding to checkout.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'products' })}
            className="mt-8 rounded-lg bg-white px-6 py-3 text-sm font-medium text-[#23322f] transition-opacity hover:opacity-90"
          >
            Shop Fragrances
          </button>
        </div>
      </div>
    );
  }

  const effectiveShippingFee = appliedDiscount ? appliedDiscount.shippingFee : baseShippingFee;
  const effectiveDiscountAmount = appliedDiscount ? appliedDiscount.amount : 0;
  const grandTotal = Math.max(0, subtotal - effectiveDiscountAmount + effectiveShippingFee);

  const isPhoneContact = isLikelyPhoneInput(contact);
  const derivedPhone = isPhoneContact
    ? detectCountryFromDialPrefix(contact)
      ? contact.trim()
      : applyCountryDialCode(contact, selectedCountry)
    : '';
  const derivedEmail = isPhoneContact ? '' : contact.trim();
  const derivedWhatsAppPhone = whatsappContact.trim()
    ? detectCountryFromDialPrefix(whatsappContact)
      ? whatsappContact.trim()
      : applyCountryDialCode(whatsappContact, whatsappCountry)
    : '';

  const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
  const billingFullName = [billingFirstName.trim(), billingLastName.trim()]
    .filter(Boolean)
    .join(' ');
  const inclusiveGst = computeInclusiveGst(grandTotal);

  const shippingPinCheck =
    postalCode.trim().length === 6 && stateName
      ? validateIndianPincodeForState(postalCode, stateName)
      : postalCode.trim().length > 0 && pinTouched && postalCode.trim().length < 6
        ? { ok: false as const, error: 'Enter a valid 6-digit PIN code.' }
        : { ok: true as const };

  const billingPinCheck =
    !billingSame && billingPostalCode.trim().length === 6 && billingState
      ? validateIndianPincodeForState(billingPostalCode, billingState)
      : { ok: true as const };

  const persistCheckoutPreference = () => {
    try {
      if (saveInfo) {
        const data: SavedCheckoutInfo = {
          contact: contact.trim(),
          countryIso: selectedCountry.iso,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          address: address.trim(),
          apartment: apartment.trim(),
          city: city.trim(),
          stateName: stateName.trim(),
          postalCode: postalCode.trim(),
        };
        window.localStorage.setItem(SAVED_CHECKOUT_KEY, JSON.stringify(data));
      } else {
        window.localStorage.removeItem(SAVED_CHECKOUT_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const orderPayload = () => ({
    items: cart.map((item) => ({
      variantId: item.variantId,
      quantity: item.quantity,
    })),
    discountCode: appliedDiscount?.code,
    shipping: {
      fullName: fullName || lastName.trim() || firstName.trim(),
      email: derivedEmail,
      phone: derivedPhone,
      whatsappPhone: whatsappUpdates ? derivedWhatsAppPhone : '',
      whatsappUpdates,
      address: address.trim(),
      apartment: apartment.trim(),
      city: city.trim(),
      state: stateName.trim(),
      postalCode: postalCode.trim(),
      country: 'India',
    },
    ...(billingSame
      ? {}
      : {
          billingAddress: {
            fullName: billingFullName || billingLastName.trim() || billingFirstName.trim(),
            address: billingAddress.trim(),
            apartment: billingApartment.trim(),
            city: billingCity.trim(),
            state: billingState.trim(),
            postalCode: billingPostalCode.trim(),
            country: 'India',
          },
        }),
  });

  const handleOrderAccepted = (order: Order) => {
    persistCheckoutPreference();
    setPendingSession(null);
    recordAcceptedOrder(order);
    navigate({ page: 'order-confirmation', orderNumber: order.orderNumber });
  };

  const launchRemoteRazorpay = async (session: PendingRazorpaySession) => {
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay || !session.keyId) {
      setError('Unable to load Razorpay Checkout right now. Please try again.');
      setSubmitting(false);
      return;
    }

    const rzp = new window.Razorpay({
      key: session.keyId,
      amount: session.amountPaise,
      currency: session.currency,
      name: session.labName,
      description: `${BRAND_NAME} · Order ${session.orderNumber}`,
      order_id: session.razorpayOrderId,
      prefill: {
        name: fullName,
        ...(derivedEmail ? { email: derivedEmail } : {}),
        ...(derivedPhone ? { contact: derivedPhone.replace(/[\s()-]/g, '') } : {}),
      },
      notes: {
        order_number: session.orderNumber,
        store: BRAND_NAME,
        fulfillment: session.labName,
        shipping_city: city.trim(),
        shipping_state: stateName.trim(),
        shipping_postal_code: postalCode.trim(),
      },
      theme: { color: '#243531' },
      handler: async (response: RazorpayCheckoutResponse) => {
        try {
          const { ok, data } = await fetchJsonWithRetry<{ order?: Order; error?: string }>(
            '/api/orders/verify',
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderNumber: session.orderNumber,
                orderToken: session.orderToken,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            },
            1,
          );
          if (!ok || !data?.order) {
            setError(data?.error ?? 'Razorpay payment verification failed.');
            return;
          }
          handleOrderAccepted(data.order);
        } catch {
          setError('Network error while verifying payment.');
        } finally {
          setSubmitting(false);
        }
      },
      modal: {
        ondismiss: () => setSubmitting(false),
        confirm_close: true,
      },
    });

    rzp.on('payment.failed', (evt) => {
      const desc = evt?.error?.description?.trim();
      setError(
        desc
          ? `Payment failed: ${desc}`
          : 'Payment was declined. Please retry or select Cash on Delivery.',
      );
      setSubmitting(false);
    });

    rzp.open();
  };

  const handleApplyDiscount = async () => {
    const code = discountInput.trim().toUpperCase();
    if (!code) {
      setDiscountError('Enter a discount code.');
      return;
    }
    setValidatingDiscount(true);
    setDiscountError('');
    try {
      const res = await fetch('/api/discounts/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          code,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        code?: string;
        discountAmount?: number;
        shippingFee?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setDiscountError(data.error ?? 'Enter a valid discount code.');
        setAppliedDiscount(null);
      } else {
        setAppliedDiscount({
          code: data.code ?? code,
          amount: data.discountAmount ?? 0,
          shippingFee: data.shippingFee ?? baseShippingFee,
        });
      }
    } catch {
      setDiscountError('Could not validate discount code.');
    } finally {
      setValidatingDiscount(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedContact = contact.trim();
    if (!trimmedContact) {
      setError('Enter your email or mobile phone number.');
      return;
    }
    if (isPhoneContact) {
      const phoneCheck = validatePhoneNumber(derivedPhone, selectedCountry);
      if (!phoneCheck.ok) {
        setError(phoneCheck.error);
        return;
      }
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedContact)) {
      setError('Enter a valid email address or mobile phone number.');
      return;
    }

    if (whatsappUpdates) {
      if (!whatsappContact.trim()) {
        setError('Enter a WhatsApp number or turn off WhatsApp order updates.');
        return;
      }
      const whatsappCheck = validatePhoneNumber(derivedWhatsAppPhone, whatsappCountry);
      if (!whatsappCheck.ok) {
        setError(`WhatsApp: ${whatsappCheck.error}`);
        return;
      }
    }

    if (fullName.length < 2) {
      setError('Please enter your name for delivery.');
      return;
    }
    if (!stateName) {
      setError('Please select a delivery state.');
      return;
    }
    const pinResult = validateIndianPincodeForState(postalCode, stateName);
    if (!pinResult.ok) {
      setError(pinResult.error);
      return;
    }

    if (!billingSame) {
      if (billingFullName.length < 2) {
        setError('Please enter the billing name.');
        return;
      }
      if (!billingAddress.trim() || !billingCity.trim() || !billingState) {
        setError('Please complete all required billing address fields.');
        return;
      }
      const billPin = validateIndianPincodeForState(billingPostalCode, billingState);
      if (!billPin.ok) {
        setError(`Billing: ${billPin.error}`);
        return;
      }
    }

    setError('');
    setSubmitting(true);

    try {
      if (paymentMethod === 'razorpay') {
        const { ok, data } = await fetchJsonWithRetry<
          Partial<PendingRazorpaySession> & { error?: string }
        >(
          '/api/orders/create',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderPayload()),
          },
          1,
        );
        if (!ok || !data?.orderNumber || !data.razorpayOrderId) {
          setError(
            data?.error ??
              'Unable to reach the order server right now. Please try again or select Cash on Delivery.',
          );
          setSubmitting(false);
          return;
        }

        const session: PendingRazorpaySession = {
          orderNumber: data.orderNumber,
          orderToken: data.orderToken,
          razorpayOrderId: data.razorpayOrderId,
          amount: data.amount ?? grandTotal,
          amountPaise: data.amountPaise ?? grandTotal * 100,
          currency: data.currency ?? 'INR',
          keyId: data.keyId ?? null,
          mode: data.mode === 'live' || data.mode === 'test' ? data.mode : 'sandbox',
          labName: data.labName ?? merchantName,
        };

        if ((session.mode === 'live' || session.mode === 'test') && session.keyId) {
          await launchRemoteRazorpay(session);
          return;
        }

        setPendingSession(session);
        setSubmitting(false);
        return;
      }

      const { ok, data } = await fetchJsonWithRetry<{ order?: Order; error?: string }>(
        '/api/orders/cod',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderPayload()),
        },
        1,
      );
      if (!ok || !data?.order) {
        setError(
          data?.error ??
            'Unable to reach the order server right now. Please check your connection and try again.',
        );
        setSubmitting(false);
        return;
      }
      handleOrderAccepted(data.order);
      setSubmitting(false);
    } catch {
      setError('Could not connect to the order server. Please try again.');
      setSubmitting(false);
    }
  };

  const singleLineInputClass =
    'min-h-[48px] w-full rounded-lg bg-white px-3.5 text-[14px] text-[#111827] placeholder:text-[#6b7280] ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-white/80';

  const insetAddressInputClass =
    'min-h-[54px] w-full rounded-lg bg-white pl-3.5 pt-6 pb-2 text-[14px] leading-tight text-[#111827] placeholder:text-[#9ca3af] ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-white/80';

  return (
    <div className="min-h-screen bg-[#3e524e] text-white">
      {HeaderBar}

      <div className="mx-auto max-w-[1120px] px-6 py-9 sm:px-8 lg:py-11">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <form onSubmit={handleSubmit} className="space-y-8 lg:col-span-7">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-300/60 bg-red-950/60 px-4 py-3 text-[13px] leading-relaxed text-red-100"
              >
                {error}
              </div>
            )}

            <section>
              <h2 className="mb-3 font-sans text-[20px] font-semibold tracking-[-0.01em] text-white">
                Contact
              </h2>
              <CountryPhoneContactInput
                value={contact}
                selectedCountry={selectedCountry}
                onChangeValue={(next) => {
                  setContact(next);
                  if (error) setError('');
                }}
                onSelectCountry={setSelectedCountry}
                onOpenPrivacy={() => openPolicy('privacy')}
                onOpenTerms={() => openPolicy('terms')}
              />
              <div className="mt-4 rounded-lg border border-white/15 bg-white/5 p-3.5">
                <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-white/95">
                  <input
                    type="checkbox"
                    checked={whatsappUpdates}
                    onChange={(event) => setWhatsappUpdates(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-white"
                  />
                  <span>Send my order confirmation on WhatsApp</span>
                </label>
                {whatsappUpdates && (
                  <div className="mt-3">
                    <label
                      htmlFor="checkout-whatsapp-number"
                      className="mb-1.5 block text-[12px] text-white/75"
                    >
                      WhatsApp number
                    </label>
                    <div className="flex overflow-hidden rounded-lg bg-white ring-1 ring-black/10 focus-within:ring-2 focus-within:ring-white/80">
                      <select
                        aria-label="WhatsApp country dial code"
                        value={whatsappCountry.iso}
                        onChange={(event) => {
                          const match = COUNTRY_DIAL_CODES.find((country) => country.iso === event.target.value);
                          if (match) setWhatsappCountry(match);
                        }}
                        className="shrink-0 border-r border-stone-200 bg-stone-50 px-2.5 text-[13px] text-[#111827] focus:outline-none"
                      >
                        {COUNTRY_DIAL_CODES.map((country) => (
                          <option key={country.iso} value={country.iso}>
                            {country.flag} {country.dial}
                          </option>
                        ))}
                      </select>
                      <input
                        id="checkout-whatsapp-number"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        value={whatsappContact}
                        onChange={(event) => setWhatsappContact(clampPhoneContactInput(event.target.value))}
                        placeholder="Mobile number"
                        className="min-h-[48px] w-full bg-white px-3.5 text-[14px] text-[#111827] placeholder:text-[#6b7280] focus:outline-none"
                      />
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-white/65">
                      We&apos;ll send the order receipt to this number after your order is accepted.
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section>
              <h2 className="mb-3 font-sans text-[20px] font-semibold tracking-[-0.01em] text-white">
                Delivery
              </h2>
              <div className="space-y-3">
                <div className="relative">
                  <label
                    htmlFor="checkout-country"
                    className="pointer-events-none absolute top-2 left-3.5 text-[11px] leading-none text-[#6b7280]"
                  >
                    Country/Region
                  </label>
                  <select
                    id="checkout-country"
                    value="India"
                    disabled
                    className="min-h-[54px] w-full appearance-none rounded-lg bg-white pt-6 pr-10 pb-2 pl-3.5 text-[14px] text-[#111827] ring-1 ring-black/10 focus:outline-none"
                  >
                    <option value="India">India</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#4b5563]"
                    strokeWidth={1.75}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name (optional)"
                    aria-label="First name (optional)"
                    className={singleLineInputClass}
                  />
                  <InsetInputField
                    id="checkout-last-name"
                    label="Last name"
                    required
                    value={lastName}
                    onChange={setLastName}
                  />
                </div>

                <AddressAutocompleteInput
                  inputId="checkout-address"
                  insetLabel="Address"
                  value={address}
                  required
                  ariaLabel="Delivery address"
                  placeholder="Street, locality, or 6-digit PIN"
                  inputClassName={insetAddressInputClass}
                  onChange={(next) => setAddress(next)}
                  onSelectAddress={(parsed) => {
                    setAddress(parsed.street);
                    if (parsed.city) setCity(parsed.city);
                    if (parsed.state) setStateName(parsed.state);
                    if (parsed.postalCode) setPostalCode(parsed.postalCode);
                    setError('');
                  }}
                />
                {(address.trim() || city.trim() || stateName.trim() || postalCode.trim()) && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      [address.trim(), apartment.trim(), city.trim(), stateName.trim(), postalCode.trim(), 'India']
                        .filter(Boolean)
                        .join(', '),
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="-mt-1 inline-flex w-fit items-center gap-1.5 text-[12px] font-medium text-white/85 underline decoration-white/40 underline-offset-4 transition-colors hover:text-white"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    See this address on Google Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}

                <input
                  type="text"
                  value={apartment}
                  onChange={(e) => setApartment(e.target.value)}
                  placeholder="Apartment, suite, etc. (optional)"
                  aria-label="Apartment, suite, etc. (optional)"
                  className={singleLineInputClass}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <InsetInputField
                    id="checkout-city"
                    label="City"
                    required
                    value={city}
                    onChange={setCity}
                  />

                  <div className="relative">
                    <label
                      htmlFor="checkout-state"
                      className="pointer-events-none absolute top-2 left-3.5 text-[11px] leading-none text-[#6b7280]"
                    >
                      State
                    </label>
                    <select
                      id="checkout-state"
                      required
                      value={stateName}
                      onChange={(e) => {
                        setStateName(e.target.value);
                        setPinTouched(true);
                      }}
                      className="min-h-[54px] w-full appearance-none rounded-lg bg-white pt-6 pr-8 pb-2 pl-3.5 text-[14px] text-[#111827] ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-white/80"
                    >
                      <option value="">Select state</option>
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[#4b5563]"
                      strokeWidth={1.75}
                    />
                  </div>

                  <InsetInputField
                    id="checkout-pin"
                    label="PIN code"
                    required
                    numeric
                    inputMode="numeric"
                    maxLength={6}
                    value={postalCode}
                    onBlur={() => setPinTouched(true)}
                    onChange={(val) => {
                      const digits = val.replace(/\D/g, '').slice(0, 6);
                      setPostalCode(digits);
                      if (digits.length === 6) {
                        setPinTouched(true);
                        if (!stateName) {
                          const inferred = inferStateFromPincode(digits);
                          if (inferred) setStateName(inferred);
                        }
                      }
                    }}
                    error={!shippingPinCheck.ok}
                  />
                </div>

                {!shippingPinCheck.ok && (
                  <p role="alert" className="text-[12px] font-medium text-red-200">
                    {shippingPinCheck.error}
                  </p>
                )}

                <label className="mt-1 inline-flex cursor-pointer items-center gap-2.5 pt-1 text-[13.5px] text-white/95 select-none">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={saveInfo}
                    onClick={() => setSaveInfo((prev) => !prev)}
                    className={`flex h-[18px] w-[18px] items-center justify-center rounded-[4px] border transition-colors ${
                      saveInfo
                        ? 'border-white bg-white text-[#2f423e]'
                        : 'border-white/75 bg-white text-transparent'
                    }`}
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </button>
                  <span>Save this information for next time</span>
                </label>
              </div>
            </section>

            <section>
              <h2 className="mb-3 font-sans text-[16px] font-semibold text-white">
                Shipping method
              </h2>
              <div className="flex items-center justify-between rounded-lg bg-white px-4 py-3.5 text-[#111827] ring-1 ring-black/15">
                <div>
                  <p className="text-[14px] font-medium leading-snug text-[#111827]">
                    Standard Delivery
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#4b5563]">5 to 8 business days</p>
                </div>
                <p className="text-[14px] font-semibold text-[#111827] tabular-nums">
                  {effectiveShippingFee === 0 ? 'FREE' : formatPrice(effectiveShippingFee)}
                </p>
              </div>
            </section>

            <section>
              <h2 className="font-sans text-[20px] font-semibold tracking-[-0.01em] text-white">
                Payment
              </h2>
              <p className="mt-1 mb-3 text-[13px] text-white/70">
                All transactions are secure and encrypted.
              </p>

              <div className="divide-y divide-[#e5e7eb] overflow-hidden rounded-lg bg-white text-[#111827] ring-1 ring-black/10">
                <label className="block cursor-pointer px-4 py-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'razorpay'}
                      onChange={() => setPaymentMethod('razorpay')}
                      className="mt-1 h-4 w-4 accent-[#111827]"
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#111827]">
                          <ShieldCheck className="h-4 w-4 text-[#0f2f66]" />
                          Razorpay Secure (UPI, Card, Int&apos;l Card, Wallet)
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="rounded-[3px] border border-[#d1d5db] px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide text-[#374151]">
                            UPI
                          </span>
                          <span className="rounded-[3px] border border-[#d1d5db] px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide text-[#1a1f71]">
                            VISA
                          </span>
                          <span className="rounded-[3px] border border-[#d1d5db] px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide text-[#374151]">
                            MC
                          </span>
                        </div>
                      </div>
                      {paymentMethod === 'razorpay' && (
                        <p className="mt-2 text-[12px] leading-relaxed text-[#4b5563]">
                          {razorpayMode === 'invalid' && configIssue
                            ? configIssue
                            : razorpayMode === 'sandbox'
                              ? `Preview checkout is active. No real money is charged in preview; live ${merchantName} Razorpay payments activate automatically once merchant keys are configured.`
                              : `After clicking Pay now, you will be directed to Razorpay Secure (UPI, Cards, EMI, Netbanking, Wallet).`}
                        </p>
                      )}
                    </div>
                  </div>
                </label>

                <label className="block cursor-pointer px-4 py-3.5">
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-0.5 h-4 w-4 accent-[#111827]"
                    />
                    <div className="flex-1">
                      <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#111827]">
                        <Banknote className="h-4 w-4 text-[#4b5563]" />
                        Cash on Delivery (COD)
                      </span>
                      {paymentMethod === 'cod' && (
                        <p className="mt-1 text-[12px] text-[#4b5563]">
                          Pay on arrival. Your order is accepted immediately by {merchantName}.
                        </p>
                      )}
                    </div>
                  </div>
                </label>
              </div>
            </section>

            <section>
              <h2 className="mb-3 font-sans text-[16px] font-semibold text-white">
                Billing address
              </h2>
              <div className="divide-y divide-[#e5e7eb] overflow-hidden rounded-lg bg-white text-[#111827] ring-1 ring-black/10">
                <label className="flex cursor-pointer items-center gap-3 px-4 py-3.5 text-[13.5px] text-[#111827]">
                  <input
                    type="radio"
                    name="billingAddress"
                    checked={billingSame}
                    onChange={() => setBillingSame(true)}
                    className="h-4 w-4 accent-[#111827]"
                  />
                  <span>Same as shipping address</span>
                </label>

                <div>
                  <label className="flex cursor-pointer items-center gap-3 px-4 py-3.5 text-[13.5px] text-[#111827]">
                    <input
                      type="radio"
                      name="billingAddress"
                      checked={!billingSame}
                      onChange={() => setBillingSame(false)}
                      className="h-4 w-4 accent-[#111827]"
                    />
                    <span>Use a different billing address</span>
                  </label>

                  {!billingSame && (
                    <div className="space-y-3 border-t border-[#e5e7eb] bg-[#f5f6f6] p-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          value={billingFirstName}
                          onChange={(e) => setBillingFirstName(e.target.value)}
                          placeholder="First name (optional)"
                          aria-label="Billing first name (optional)"
                          className={singleLineInputClass}
                        />
                        <InsetInputField
                          id="billing-last-name"
                          label="Last name"
                          required={!billingSame}
                          value={billingLastName}
                          onChange={setBillingLastName}
                        />
                      </div>

                      <AddressAutocompleteInput
                        inputId="billing-address"
                        insetLabel="Billing address"
                        value={billingAddress}
                        required={!billingSame}
                        ariaLabel="Billing address"
                        placeholder="Street, locality, or 6-digit PIN"
                        inputClassName={insetAddressInputClass}
                        onChange={(next) => setBillingAddress(next)}
                        onSelectAddress={(parsed) => {
                          setBillingAddress(parsed.street);
                          if (parsed.city) setBillingCity(parsed.city);
                          if (parsed.state) setBillingState(parsed.state);
                          if (parsed.postalCode) setBillingPostalCode(parsed.postalCode);
                          setError('');
                        }}
                      />

                      <input
                        type="text"
                        value={billingApartment}
                        onChange={(e) => setBillingApartment(e.target.value)}
                        placeholder="Apartment, suite, etc. (optional)"
                        aria-label="Billing apartment, suite, etc. (optional)"
                        className={singleLineInputClass}
                      />

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <InsetInputField
                          id="billing-city"
                          label="City"
                          required={!billingSame}
                          value={billingCity}
                          onChange={setBillingCity}
                        />
                        <div className="relative">
                          <label
                            htmlFor="billing-state"
                            className="pointer-events-none absolute top-2 left-3.5 text-[11px] leading-none text-[#6b7280]"
                          >
                            State
                          </label>
                          <select
                            id="billing-state"
                            required={!billingSame}
                            value={billingState}
                            onChange={(e) => setBillingState(e.target.value)}
                            className="min-h-[54px] w-full appearance-none rounded-lg bg-white pt-6 pr-8 pb-2 pl-3.5 text-[14px] text-[#111827] ring-1 ring-black/10 focus:outline-none"
                          >
                            <option value="">Select state</option>
                            {INDIAN_STATES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[#4b5563]"
                            strokeWidth={1.75}
                          />
                        </div>
                        <InsetInputField
                          id="billing-pin"
                          label="PIN code"
                          required={!billingSame}
                          numeric
                          inputMode="numeric"
                          maxLength={6}
                          value={billingPostalCode}
                          onChange={(val) => setBillingPostalCode(val.replace(/\D/g, '').slice(0, 6))}
                          error={!billingPinCheck.ok}
                        />
                      </div>
                      {!billingPinCheck.ok && (
                        <p className="text-[12px] font-medium text-red-600">
                          {billingPinCheck.error}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>

            <button
              type="submit"
              disabled={
                submitting ||
                (paymentMethod === 'razorpay' && razorpayMode === 'invalid') ||
                !shippingPinCheck.ok ||
                !billingPinCheck.ok
              }
              className="w-full rounded-lg bg-[#111827] px-6 py-4 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1f2937] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting
                ? `Connecting to ${merchantName}…`
                : paymentMethod === 'razorpay'
                  ? 'Pay now'
                  : 'Complete order'}
            </button>

            <div className="flex flex-wrap items-center justify-center gap-6 border-t border-white/10 pt-6 text-[12px] text-white/75">
              <button
                type="button"
                onClick={() => openPolicy('returns')}
                className="transition-colors hover:text-white"
              >
                Refund policy
              </button>
              <button
                type="button"
                onClick={() => openPolicy('privacy')}
                className="transition-colors hover:text-white"
              >
                Privacy policy
              </button>
              <button
                type="button"
                onClick={() => openPolicy('terms')}
                className="transition-colors hover:text-white"
              >
                Terms of service
              </button>
            </div>
          </form>

          {/* Sticky Summary Sidebar */}
          <aside className="lg:sticky lg:top-8 lg:col-span-5">
            <ul className="space-y-4">
              {cart.map((item) => (
                <li key={item.variantId} className="flex items-center gap-4">
                  <div className="relative h-16 w-16 shrink-0 rounded-lg border border-white/25 bg-white">
                    <div className="h-full w-full overflow-hidden rounded-lg">
                      <ResilientImage
                        src={item.imageUrl}
                        alt={item.title}
                        title={item.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="absolute -top-2 -right-2 flex h-[22px] min-w-[22px] items-center justify-center rounded-full border border-white/30 bg-[#6b7270] px-1 text-[11px] font-semibold text-white tabular-nums">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium leading-snug text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-white/70 tabular-nums">{item.size}</p>
                  </div>
                  <p className="shrink-0 text-[14px] font-normal text-white tabular-nums">
                    {formatInrExact(item.price * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>

            {/* Promo / Discount Code */}
            <div className="mt-6">
              <div className="flex items-center rounded-lg bg-white p-1.5 ring-1 ring-black/10 focus-within:ring-2 focus-within:ring-white/80">
                <input
                  type="text"
                  value={discountInput}
                  onChange={(e) => {
                    setDiscountInput(e.target.value);
                    if (discountError) setDiscountError('');
                  }}
                  placeholder="Discount code (GITT10, BOMBAY500)"
                  aria-label="Discount code"
                  className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-[14px] text-[#111827] placeholder:text-[#6b7280] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={validatingDiscount}
                  onClick={() => void handleApplyDiscount()}
                  className={`rounded-md border px-4 py-2 text-[13px] font-medium transition-colors ${
                    discountInput.trim()
                      ? 'border-[#111827] bg-[#111827] text-white hover:bg-[#1f2937]'
                      : 'border-[#d1d5db] bg-[#f3f4f6] text-[#6b7280] hover:bg-[#e5e7eb]'
                  }`}
                >
                  {validatingDiscount ? 'Applying…' : 'Apply'}
                </button>
              </div>
              {appliedDiscount && (
                <div className="mt-2 flex items-center justify-between rounded-md bg-white/10 px-3 py-1.5 text-[12px] text-white">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Tag className="h-3 w-3" />
                    {appliedDiscount.code} applied
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedDiscount(null);
                      setDiscountInput('');
                    }}
                    className="text-white/75 hover:text-white"
                  >
                    Remove
                  </button>
                </div>
              )}
              {discountError && (
                <p role="alert" className="mt-1.5 text-[12px] text-red-200">
                  {discountError}
                </p>
              )}
            </div>

            <div className="mt-6 space-y-2.5 text-[14px] tabular-nums">
              <div className="flex items-center justify-between text-white/95">
                <span>
                  Subtotal · {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}
                </span>
                <span>{formatInrExact(subtotal)}</span>
              </div>
              {appliedDiscount && appliedDiscount.amount > 0 && (
                <div className="flex items-center justify-between text-[#f0d8a8]">
                  <span>Discount ({appliedDiscount.code})</span>
                  <span>− {formatInrExact(appliedDiscount.amount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-white/95">
                <span>Shipping</span>
                <span>
                  {effectiveShippingFee === 0 ? 'FREE' : formatInrExact(effectiveShippingFee)}
                </span>
              </div>

              <div className="pt-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-[19px] font-semibold text-white">Total</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[12px] font-normal text-white/70">INR</span>
                    <span className="text-[19px] font-semibold text-white">
                      {formatInrExact(grandTotal)}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-[12.5px] text-white/70 tabular-nums">
                  Including {formatInrExact(inclusiveGst)} in taxes
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <RazorpayModal
        open={Boolean(pendingSession)}
        amount={pendingSession?.amount ?? grandTotal}
        orderNumber={pendingSession?.orderNumber ?? ''}
        orderToken={pendingSession?.orderToken}
        razorpayOrderId={pendingSession?.razorpayOrderId ?? ''}
        labName={pendingSession?.labName ?? merchantName}
        customerName={fullName || 'Guest'}
        customerEmail={derivedEmail}
        customerPhone={derivedPhone}
        onCancel={() => setPendingSession(null)}
        onVerified={handleOrderAccepted}
      />
    </div>
  );
}
