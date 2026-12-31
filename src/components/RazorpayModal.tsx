import { useState } from 'react';
import { CreditCard, Landmark, ShieldCheck, Smartphone, Wallet, X } from 'lucide-react';
import type { Order } from '@/src/types/store';

interface RazorpayModalProps {
  open: boolean;
  amount: number;
  orderNumber: string;
  orderToken?: string;
  razorpayOrderId: string;
  labName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  onCancel: () => void;
  onVerified: (order: Order) => void;
}

type Channel = 'UPI' | 'Card' | 'Netbanking' | 'Wallet';

export default function RazorpayModal({
  open,
  amount,
  orderNumber,
  orderToken,
  razorpayOrderId,
  labName,
  customerName,
  customerEmail,
  customerPhone,
  onCancel,
  onVerified,
}: RazorpayModalProps) {
  const [channel, setChannel] = useState<Channel>('UPI');
  const [upiId, setUpiId] = useState('customer@okaxis');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handlePay = async () => {
    if (channel === 'UPI' && !upiId.trim().includes('@')) {
      setError('Enter a valid UPI ID (for example, name@okaxis).');
      return;
    }
    setError('');
    setProcessing(true);

    try {
      const res = await fetch('/api/orders/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber,
          orderToken,
          razorpayOrderId,
          channel,
          upiId: upiId.trim(),
        }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error ?? 'Could not verify payment.');
        return;
      }
      onVerified(data.order);
    } catch {
      setError('Network error while verifying payment.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Razorpay Preview Checkout">
      <button
        type="button"
        aria-label="Close payment modal"
        onClick={onCancel}
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-xl bg-white text-[#111827] shadow-2xl">
        <div className="flex items-start justify-between bg-[#0f2f66] px-6 py-5 text-white">
          <div>
            <p className="text-xs text-blue-200">{labName}</p>
            <h2 className="mt-0.5 text-lg font-semibold">Order {orderNumber}</h2>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel payment"
            className="rounded-md p-1 text-white/75 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
            Preview checkout mode — no real money is charged. Configure{' '}
            <code className="font-mono text-[11px]">RAZORPAY_KEY_ID</code> and{' '}
            <code className="font-mono text-[11px]">RAZORPAY_KEY_SECRET</code> to accept live payments.
          </div>

          <div className="grid grid-cols-2 gap-2">
            {([
              { id: 'UPI', label: 'UPI', Icon: Smartphone },
              { id: 'Card', label: 'Card', Icon: CreditCard },
              { id: 'Netbanking', label: 'Netbanking', Icon: Landmark },
              { id: 'Wallet', label: 'Wallet', Icon: Wallet },
            ] as const).map(({ id, label, Icon }) => {
              const active = channel === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setChannel(id);
                    setError('');
                  }}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#0f2f66] bg-[#eef3fb] text-[#0f2f66]'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {channel === 'UPI' && (
            <div>
              <label htmlFor="preview-upi-id" className="block text-xs font-medium text-stone-700">
                Enter UPI ID
              </label>
              <input
                id="preview-upi-id"
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="name@okaxis"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#0f2f66] focus:outline-none"
              />
            </div>
          )}

          <div className="text-xs text-stone-500">
            Paying as <strong className="text-stone-800">{customerName}</strong>
            {customerEmail ? ` · ${customerEmail}` : customerPhone ? ` · ${customerPhone}` : ''}
          </div>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          <button
            type="button"
            disabled={processing}
            onClick={() => void handlePay()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0f2f66] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#0b234d] disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>
              {processing
                ? 'Verifying with The Bombay Lab…'
                : `Pay ₹${amount.toLocaleString('en-IN')}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
