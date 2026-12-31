import { useEffect, useState, type FormEvent } from 'react';
import { Lock, Package, Trash2, User } from 'lucide-react';
import { PRODUCTS, formatPrice } from '@/src/data/catalog';
import { useStore } from '@/src/context/StoreContext';
import MonthlyStockManager from '@/src/components/MonthlyStockManager';
import ProductCard from '@/src/components/ProductCard';
import type { RouteView } from '@/src/types/store';

export function LoginPage({ navigate }: { navigate: (next: RouteView) => void }) {
  const { signInDemo } = useStore();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const displayName = name.trim() || email.split('@')[0] || 'Guest';
    signInDemo(displayName, email.trim());
    navigate({ page: 'account', tab: 'orders' });
  };

  return (
    <div className="mx-auto max-w-md px-6 py-20">
      <div className="border border-stone-200 bg-white p-8 dark:border-stone-800 dark:bg-stone-900">
        <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Account</p>
        <h1 className="font-display mt-1 text-3xl text-stone-900 dark:text-stone-50">Sign In</h1>
        <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
          Sign in locally to keep your profile and saved preferences handy alongside your orders.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-name" className="block text-xs font-medium text-stone-700 dark:text-stone-300">
              Full Name
            </label>
            <input
              id="login-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
          </div>
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-stone-700 dark:text-stone-300">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-stone-900 px-5 py-3 text-sm font-medium text-stone-50 hover:bg-[#8a6d46] dark:bg-stone-100 dark:text-stone-950"
          >
            Continue
          </button>
        </form>
      </div>
    </div>
  );
}

export function RegisterPage({ navigate }: { navigate: (next: RouteView) => void }) {
  return <LoginPage navigate={navigate} />;
}

export function ForgotPasswordPage({ navigate }: { navigate: (next: RouteView) => void }) {
  return (
    <div className="mx-auto max-w-md px-6 py-20 text-center">
      <h1 className="font-display text-3xl text-stone-900 dark:text-stone-50">Reset Access</h1>
      <p className="mt-3 text-sm text-stone-600 dark:text-stone-400">
        No password is stored for local storefront profiles. You can sign in directly with your name and email.
      </p>
      <button
        type="button"
        onClick={() => navigate({ page: 'login' })}
        className="mt-6 bg-stone-900 px-6 py-3 text-xs font-medium text-stone-50 dark:bg-stone-100 dark:text-stone-950"
      >
        Back to Sign In
      </button>
    </div>
  );
}

function OwnerAccessGate() {
  const { ownerAuthStatus, loginOwner, claimOwner } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const needsSetup =
    ownerAuthStatus !== null && !ownerAuthStatus.configured && !ownerAuthStatus.claimed;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = needsSetup
      ? await claimOwner(email, password)
      : await loginOwner(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Owner verification failed.');
    }
  };

  return (
    <div className="mt-8 max-w-md border border-stone-200 bg-white p-7 dark:border-stone-800 dark:bg-stone-900">
      <Lock className="h-5 w-5 text-[#8a6d46] dark:text-[#d4b380]" strokeWidth={1.6} />
      <h2 className="font-display mt-3 text-2xl text-stone-900 dark:text-stone-50">
        {needsSetup ? 'Set Up Owner Access' : 'Owner Access Only'}
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
        {needsSetup
          ? 'Create your owner email and password to lock Monthly Stock editing to you alone. For production on Vercel, set OWNER_ADMIN_EMAIL and OWNER_ADMIN_PASSWORD in Environment Variables.'
          : 'Only the store owner can add stock, change batch status, or remove bottles. Sign in with your owner credentials to manage Monthly Stock.'}
      </p>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="owner-email"
            className="block text-xs font-medium text-stone-700 dark:text-stone-300"
          >
            Owner Email
          </label>
          <input
            id="owner-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-sm border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          />
        </div>
        <div>
          <label
            htmlFor="owner-password"
            className="block text-xs font-medium text-stone-700 dark:text-stone-300"
          >
            {needsSetup ? 'Create Owner Password (min 8 chars)' : 'Owner Password'}
          </label>
          <input
            id="owner-password"
            type="password"
            required
            minLength={needsSetup ? 8 : 1}
            autoComplete={needsSetup ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-sm border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          />
        </div>
        {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-stone-900 px-5 py-2.5 text-xs font-medium tracking-wider text-stone-50 transition-colors hover:bg-[#8a6d46] disabled:opacity-60 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-[#e5cfa8]"
        >
          {submitting
            ? 'Verifying…'
            : needsSetup
              ? 'Save & Unlock Owner Access'
              : 'Unlock Monthly Stock'}
        </button>
      </form>
    </div>
  );
}

export function AccountDashboard({
  initialTab = 'orders',
  navigate,
}: {
  initialTab?: 'profile' | 'orders' | 'wishlist' | 'drops';
  navigate: (next: RouteView) => void;
}) {
  const { currentUser, signOut, orders, wishlist, toggleWishlist, monthlyDrops, isOwner } =
    useStore();
  const [tab, setTab] = useState<'profile' | 'orders' | 'wishlist' | 'drops'>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const savedProducts = PRODUCTS.filter((p) => wishlist.includes(p.id));
  const tabs = [
    { id: 'orders' as const, label: `Orders (${orders.length})` },
    { id: 'wishlist' as const, label: `Wishlist (${savedProducts.length})` },
    ...(isOwner
      ? [{ id: 'drops' as const, label: `Monthly Stock (${monthlyDrops.length})` }]
      : []),
    { id: 'profile' as const, label: 'Profile' },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-14 lg:px-8 lg:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Your Space</p>
          <h1 className="font-display mt-1 text-4xl font-normal text-stone-900 dark:text-stone-50">
            {currentUser ? currentUser.name : 'Orders & Saved Scents'}
          </h1>
        </div>
        {currentUser ? (
          <button
            type="button"
            onClick={signOut}
            className="border border-stone-300 px-4 py-2 text-xs font-medium text-stone-700 hover:border-stone-900 dark:border-stone-700 dark:text-stone-300"
          >
            Sign Out
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="bg-stone-900 px-4 py-2 text-xs font-medium text-stone-50 dark:bg-stone-100 dark:text-stone-950"
          >
            Sign In
          </button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-stone-200 pb-4 dark:border-stone-800">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-medium tabular-nums transition-colors ${
              tab === item.id
                ? 'bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-950'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-900 dark:text-stone-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="mt-8">
          {orders.length === 0 ? (
            <div className="border border-stone-200 bg-white py-16 text-center dark:border-stone-800 dark:bg-stone-900">
              <Package className="mx-auto h-7 w-7 text-stone-400" strokeWidth={1.5} />
              <p className="font-display mt-3 text-2xl text-stone-900 dark:text-stone-100">
                No orders yet
              </p>
              <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                Orders placed at checkout appear here with receipts and batch codes.
              </p>
              <button
                type="button"
                onClick={() => navigate({ page: 'products' })}
                className="mt-6 bg-stone-900 px-6 py-2.5 text-xs font-medium text-stone-50 dark:bg-stone-100 dark:text-stone-950"
              >
                Shop Fragrances
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {orders.map((order) => (
                <li
                  key={order.orderNumber}
                  className="flex flex-wrap items-center justify-between gap-4 border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900"
                >
                  <div>
                    <p className="text-xs text-stone-500 tabular-nums dark:text-stone-400">
                      {order.orderNumber} · {order.createdAt} · {order.labStatus ?? 'Accepted by The Bombay Lab'}
                    </p>
                    <p className="mt-1 text-sm font-medium text-stone-900 dark:text-stone-100">
                      {order.items.map((i) => `${i.title} (${i.size}) × ${i.quantity}`).join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-5">
                    <span className="text-base font-medium tabular-nums text-stone-900 dark:text-stone-50">
                      {formatPrice(order.total)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        navigate({ page: 'order-confirmation', orderNumber: order.orderNumber })
                      }
                      className="border border-stone-300 px-4 py-2 text-xs font-medium text-stone-800 hover:border-stone-900 dark:border-stone-700 dark:text-stone-200"
                    >
                      View Receipt
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        <div className="mt-8">
          {savedProducts.length === 0 ? (
            <div className="border border-stone-200 bg-white py-16 text-center dark:border-stone-800 dark:bg-stone-900">
              <p className="font-display text-2xl text-stone-900 dark:text-stone-100">
                Your wishlist is empty
              </p>
              <button
                type="button"
                onClick={() => navigate({ page: 'products' })}
                className="mt-5 bg-stone-900 px-6 py-2.5 text-xs font-medium text-stone-50 dark:bg-stone-100 dark:text-stone-950"
              >
                Explore Fragrances
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {savedProducts.map((product) => (
                <div key={product.id} className="relative">
                  <ProductCard
                    product={product}
                    onSelect={(handle) => navigate({ page: 'product', handle })}
                  />
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'drops' && (isOwner ? <MonthlyStockManager /> : <OwnerAccessGate />)}

      {tab === 'profile' && (
        <div className="mt-8 max-w-lg border border-stone-200 bg-white p-7 dark:border-stone-800 dark:bg-stone-900">
          <User className="h-6 w-6 text-[#8a6d46] dark:text-[#d4b380]" strokeWidth={1.6} />
          {currentUser ? (
            <div className="mt-4 space-y-2 text-sm">
              <p className="font-medium text-stone-900 dark:text-stone-50">{currentUser.name}</p>
              <p className="text-stone-600 dark:text-stone-400">{currentUser.email}</p>
              <p className="text-xs text-stone-500 dark:text-stone-500">
                Member since {currentUser.joinedAt}
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Sign in to save your name and email for faster checkout across visits.
              </p>
              <button
                type="button"
                onClick={() => navigate({ page: 'login' })}
                className="mt-4 bg-stone-900 px-5 py-2.5 text-xs font-medium text-stone-50 dark:bg-stone-100 dark:text-stone-950"
              >
                Sign In
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
