import { useState, type FormEvent } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD, formatPrice } from '@/src/data/catalog';
import { useStore } from '@/src/context/StoreContext';
import ResilientImage from '@/src/components/ResilientImage';
import type { RouteView } from '@/src/types/store';

interface CartDrawerProps {
  navigate: (next: RouteView) => void;
}

export default function CartDrawer({ navigate }: CartDrawerProps) {
  const {
    cart,
    cartOpen,
    setCartOpen,
    subtotal,
    shippingFee,
    totalQuantity,
    appliedPromo,
    applyPromoCode,
    clearPromoCode,
    updateQuantity,
    removeFromCart,
  } = useStore();

  const [discountInput, setDiscountInput] = useState('');
  const [discountError, setDiscountError] = useState('');
  const [applying, setApplying] = useState(false);

  if (!cartOpen) return null;

  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const discountAmount = appliedPromo?.amount ?? 0;
  const effectiveShipping = appliedPromo ? appliedPromo.shippingFee : shippingFee;
  const estimatedTotal = Math.max(0, subtotal - discountAmount + effectiveShipping);

  const handleApplyDiscount = async (e: FormEvent) => {
    e.preventDefault();
    const code = discountInput.trim();
    if (!code) {
      setDiscountError('Enter a discount code.');
      return;
    }
    setApplying(true);
    setDiscountError('');
    const result = await applyPromoCode(code);
    if (result.ok) {
      setDiscountInput('');
    } else {
      setDiscountError(result.error ?? 'Invalid discount code.');
    }
    setApplying(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <button
        type="button"
        aria-label="Close cart overlay"
        onClick={() => setCartOpen(false)}
        className="fixed inset-0 bg-black/55"
      />

      <aside className="relative z-10 flex h-full w-full max-w-sm flex-col bg-white text-stone-900 shadow-2xl backdrop-blur-md dark:bg-stone-950/95 dark:text-stone-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-stone-800">
          <h2 className="text-xs font-semibold tracking-[0.2em] text-stone-900 dark:text-stone-100">
            YOUR CART {totalQuantity > 0 ? `(${totalQuantity})` : ''}
          </h2>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
            className="flex h-8 w-8 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-950 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="border-b border-stone-200/80 bg-stone-50 px-5 py-2.5 text-xs text-stone-600 dark:border-stone-800 dark:bg-stone-900/70 dark:text-stone-300">
            {remainingForFreeShip === 0 ? (
              <span>Your order qualifies for complimentary delivery.</span>
            ) : (
              <span>
                Add <strong className="tabular-nums">{formatPrice(remainingForFreeShip)}</strong>{' '}
                more for free shipping.
              </span>
            )}
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 py-20 text-center">
              <p className="text-sm text-stone-500 dark:text-stone-400">Your cart is empty</p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate({ page: 'products' });
                }}
                className="text-xs font-medium text-stone-800 underline hover:text-[#8a6d46] dark:text-stone-200 dark:hover:text-[#e5cfa8]"
              >
                Continue shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-stone-200 dark:divide-stone-800">
              {cart.map((item) => (
                <li key={item.variantId} className="flex gap-4 py-4">
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate({ page: 'product', handle: item.handle });
                    }}
                    className="h-20 w-16 shrink-0 overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-900"
                  >
                    <ResilientImage
                      src={item.imageUrl}
                      alt={item.title}
                      title={item.title}
                      className="h-full w-full object-cover"
                    />
                  </button>

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCartOpen(false);
                          navigate({ page: 'product', handle: item.handle });
                        }}
                        className="truncate text-left text-sm font-medium text-stone-900 hover:underline dark:text-stone-100"
                      >
                        {item.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variantId)}
                        aria-label={`Remove ${item.title} ${item.size}`}
                        className="shrink-0 text-stone-400 transition-colors hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-stone-500 dark:text-stone-400">{item.size}</p>

                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center gap-2 rounded-full border border-stone-300 px-2 py-0.5 dark:border-stone-700">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          aria-label={`Decrease quantity for ${item.title}`}
                          className="text-stone-500 hover:text-stone-950 dark:text-stone-400 dark:hover:text-white"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          aria-label={`Increase quantity for ${item.title}`}
                          className="text-stone-500 hover:text-stone-950 dark:text-stone-400 dark:hover:text-white"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="text-sm font-medium tabular-nums text-stone-900 dark:text-stone-100">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer with Patel-style inline Discount Code input + Totals */}
        {cart.length > 0 && (
          <div className="space-y-4 border-t border-stone-200 px-5 py-5 dark:border-stone-800">
            <form onSubmit={handleApplyDiscount} className="flex gap-2">
              <input
                type="text"
                value={discountInput}
                onChange={(e) => {
                  setDiscountInput(e.target.value);
                  if (discountError) setDiscountError('');
                }}
                placeholder="Discount code"
                aria-label="Discount code"
                className="flex-1 rounded-full border border-stone-300 bg-transparent px-4 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-[#e5cfa8]"
              />
              <button
                type="submit"
                disabled={applying}
                className="rounded-full bg-stone-100 px-4 py-2 text-sm font-medium text-stone-800 transition-colors hover:bg-stone-200 disabled:opacity-50 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700"
              >
                {applying ? '…' : 'Apply'}
              </button>
            </form>

            {appliedPromo && (
              <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400">
                <span>✓ {appliedPromo.code} applied</span>
                <button
                  type="button"
                  onClick={clearPromoCode}
                  className="text-stone-500 underline hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                >
                  Remove
                </button>
              </div>
            )}

            {discountError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{discountError}</p>
            )}

            <div className="space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Discount ({appliedPromo?.code})</span>
                  <span>− {formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>Shipping</span>
                <span>{effectiveShipping === 0 ? 'Free' : formatPrice(effectiveShipping)}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 font-semibold text-stone-900 dark:border-stone-800 dark:text-stone-50">
                <span>Total</span>
                <span>{formatPrice(estimatedTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              id="cart-checkout-button"
              onClick={() => {
                setCartOpen(false);
                navigate({ page: 'checkout' });
              }}
              className="liquid-btn-sheen block w-full rounded-full bg-stone-900 py-3.5 text-center text-sm font-medium tracking-wider text-white transition-colors hover:bg-[#8a6d46] dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-[#e5cfa8]"
            >
              Checkout
            </button>
            <p className="text-center text-xs text-stone-500 dark:text-stone-400">
              Shipping &amp; taxes calculated at checkout
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
