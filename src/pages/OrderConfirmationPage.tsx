import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, MapPin, Printer } from 'lucide-react';
import { BRAND_NAME, formatPrice } from '@/src/data/catalog';
import { GOOGLE_MAPS_API_KEY } from '@/src/utils/googleMaps';
import { useStore } from '@/src/context/StoreContext';
import type { Order, RouteView } from '@/src/types/store';

interface OrderConfirmationPageProps {
  orderNumber: string;
  navigate: (next: RouteView) => void;
}

export default function OrderConfirmationPage({
  orderNumber,
  navigate,
}: OrderConfirmationPageProps) {
  const { orders } = useStore();
  const localMatch = orders.find((o) => o.orderNumber === orderNumber);
  const [remoteOrder, setRemoteOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(!localMatch);

  useEffect(() => {
    if (localMatch || !/^ZT-\d+$/.test(orderNumber)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    fetch(`/api/orders/${encodeURIComponent(orderNumber)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { order?: Order } | null) => {
        if (!cancelled && data?.order) {
          setRemoteOrder(data.order);
        }
      })
      .catch(() => {
        // leave null
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [localMatch, orderNumber]);

  const order = localMatch ?? remoteOrder;

  if (loading) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Loading order receipt from The Bombay Lab…
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-display text-4xl text-stone-900 dark:text-stone-50">
          Order not found
        </h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'products' })}
          className="mt-8 bg-stone-900 px-6 py-3 text-sm font-medium text-stone-50 dark:bg-stone-100 dark:text-stone-950"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  const labName = order.labName ?? 'The Bombay Lab';
  const labStatus = order.labStatus ?? `Accepted by ${labName}`;
  const shippingAddress = [
    order.shipping.address,
    order.shipping.apartment,
    order.shipping.city,
    order.shipping.state,
    order.shipping.postalCode,
    order.shipping.country ?? 'India',
  ]
    .filter(Boolean)
    .join(', ');
  const googleMapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shippingAddress)}`;
  const googleMapsEmbedUrl = GOOGLE_MAPS_API_KEY
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(GOOGLE_MAPS_API_KEY)}&q=${encodeURIComponent(shippingAddress)}`
    : null;

  return (
    <div className="mx-auto max-w-2xl px-6 py-16 lg:py-24">
      <div className="border border-stone-200 bg-white p-8 sm:p-10 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-start justify-between gap-4">
          <CheckCircle2
            className="h-8 w-8 text-[#8a6d46] dark:text-[#d4b380]"
            strokeWidth={1.5}
          />
          <button
            type="button"
            onClick={() => window.print()}
            className="print:hidden inline-flex items-center gap-1.5 border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-900 hover:text-stone-900 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-300"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Receipt</span>
          </button>
        </div>

        <p className="mt-4 text-xs font-medium text-stone-500 tabular-nums dark:text-stone-400">
          Order {order.orderNumber} · {labStatus}
          {order.labBatchCode ? ` · Batch ${order.labBatchCode}` : ''}
        </p>
        <h1 className="font-display mt-2 text-4xl font-normal text-stone-900 dark:text-stone-50">
          Thank you, {order.shipping.fullName}.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          Your {BRAND_NAME} order has been verified and accepted by{' '}
          <span className="font-medium text-stone-900 dark:text-stone-100">{labName}</span>. A
          complimentary 2 ml trial vial will be tucked inside your parcel.
        </p>

        <div className="mt-8 border-t border-stone-200 pt-6 dark:border-stone-800">
          <h2 className="font-sans text-xs font-semibold tracking-wider text-stone-900 dark:text-stone-100">
            Receipt Summary
          </h2>
          <ul className="mt-4 divide-y divide-stone-200 text-sm dark:divide-stone-800">
            {order.items.map((item) => (
              <li key={item.variantId} className="flex justify-between gap-4 py-3 tabular-nums">
                <span className="text-stone-700 dark:text-stone-300">
                  {item.title} · {item.size} × {item.quantity}
                </span>
                <span className="font-medium text-stone-900 dark:text-stone-100">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-2 space-y-1.5 border-t border-stone-200 pt-4 text-sm tabular-nums dark:border-stone-800">
            <div className="flex justify-between text-stone-600 dark:text-stone-400">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            {order.discountAmount && order.discountAmount > 0 && (
              <div className="flex justify-between text-[#8a6d46] dark:text-[#d4b380]">
                <span>Discount ({order.discountCode ?? 'Privilege'})</span>
                <span>− {formatPrice(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-600 dark:text-stone-400">
              <span>Shipping</span>
              <span>{order.shippingFee === 0 ? 'Complimentary' : formatPrice(order.shippingFee)}</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-medium text-stone-900 dark:text-stone-50">
              <span>{order.shipping.paymentMethod === 'razorpay' ? 'Total Paid' : 'Amount Due'}</span>
              <span>{formatPrice(order.total)}</span>
            </div>
            {typeof order.taxIncluded === 'number' && order.taxIncluded > 0 && (
              <p className="text-xs text-stone-500 tabular-nums dark:text-stone-400">
                Including ₹{order.taxIncluded.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} in taxes (18% GST)
              </p>
            )}
          </div>
        </div>

        <section className="mt-8 overflow-hidden rounded-lg border border-stone-200 dark:border-stone-700">
          <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3 dark:border-stone-700">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Shipping address
              </p>
              <p className="mt-1 text-sm font-medium text-stone-900 dark:text-stone-100">
                {order.shipping.city}, {order.shipping.state}
              </p>
            </div>
            <a
              href={googleMapsSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 transition-colors hover:border-[#8a6d46] hover:text-[#8a6d46] dark:border-stone-700 dark:text-stone-200 dark:hover:border-[#d4b380] dark:hover:text-[#d4b380]"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Open map</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          {googleMapsEmbedUrl ? (
            <iframe
              title={`Google Maps location for ${order.shipping.city}, ${order.shipping.state}`}
              src={googleMapsEmbedUrl}
              width="100%"
              height="240"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="block border-0 bg-stone-100 dark:bg-stone-800"
            />
          ) : (
            <a
              href={googleMapsSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-40 flex-col items-center justify-center gap-2 bg-stone-100 text-sm text-stone-600 dark:bg-stone-800 dark:text-stone-300"
            >
              <MapPin className="h-6 w-6 text-[#8a6d46] dark:text-[#d4b380]" />
              <span>View the shipping location in Google Maps</span>
            </a>
          )}
          <p className="px-4 py-3 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
            {shippingAddress}
          </p>
        </section>

        <div className="mt-8 grid grid-cols-1 gap-6 border-t border-stone-200 pt-6 text-xs text-stone-600 sm:grid-cols-2 dark:border-stone-800 dark:text-stone-400">
          <div>
            <p className="font-semibold text-stone-900 dark:text-stone-100">Shipping Address</p>
            <p className="mt-1 leading-relaxed">
              {order.shipping.address}
              {order.shipping.apartment ? `, ${order.shipping.apartment}` : ''},{' '}
              {order.shipping.city}, {order.shipping.state} – {order.shipping.postalCode}
            </p>
            {order.billingAddress && (
              <div className="mt-4">
                <p className="font-semibold text-stone-900 dark:text-stone-100">Billing Address</p>
                <p className="mt-1 leading-relaxed">
                  {order.billingAddress.fullName} · {order.billingAddress.address}
                  {order.billingAddress.apartment ? `, ${order.billingAddress.apartment}` : ''},{' '}
                  {order.billingAddress.city}, {order.billingAddress.state} –{' '}
                  {order.billingAddress.postalCode}
                </p>
              </div>
            )}
          </div>
          <div>
            <p className="font-semibold text-stone-900 dark:text-stone-100">
              Payment &amp; Lab Status
            </p>
            <p className="mt-1 tabular-nums">
              {order.shipping.paymentMethod === 'razorpay'
                ? `Razorpay (${order.shipping.razorpayChannel ?? 'Online'}) · ${order.shipping.paymentRef ?? 'Verified'}`
                : 'Cash on Delivery'}
            </p>
            {order.razorpayOrderId && (
              <p className="mt-1 text-stone-500 tabular-nums dark:text-stone-500">
                Razorpay Order: {order.razorpayOrderId}
              </p>
            )}
            <p className="mt-1 font-medium text-[#8a6d46] dark:text-[#d4b380]">
              {labStatus}
              {order.labAcceptedAt ? ` · ${order.labAcceptedAt}` : ''}
            </p>
          </div>
        </div>

        <div className="print:hidden mt-8 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => navigate({ page: 'products' })}
            className="bg-stone-900 px-6 py-3 text-sm font-medium text-stone-50 transition-colors hover:bg-[#8a6d46] dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-[#d4b380]"
          >
            Continue Shopping
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'account', tab: 'orders' })}
            className="border border-stone-300 px-6 py-3 text-sm font-medium text-stone-800 transition-colors hover:border-stone-900 dark:border-stone-700 dark:text-stone-200 dark:hover:border-stone-200"
          >
            View All Orders
          </button>
        </div>
      </div>
    </div>
  );
}
