import { useEffect, useState, type FormEvent } from 'react';
import { Copy, Package, Plus, RotateCcw, Trash2, User } from 'lucide-react';
import { PRODUCTS, formatPrice } from '@/src/data/catalog';
import {
  MONTHLY_DROP_ARTWORK,
  getMonthKey,
  sortMonthlyDrops,
  validateDropInput,
  type DropStatus,
} from '@/src/data/monthlyDrops';
import { useStore } from '@/src/context/StoreContext';
import ProductCard from '@/src/components/ProductCard';
import ResilientImage from '@/src/components/ResilientImage';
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

export function AccountDashboard({
  initialTab = 'orders',
  navigate,
}: {
  initialTab?: 'profile' | 'orders' | 'wishlist' | 'drops';
  navigate: (next: RouteView) => void;
}) {
  const {
    currentUser,
    signOut,
    orders,
    wishlist,
    toggleWishlist,
    monthlyDrops,
    addMonthlyDrop,
    updateMonthlyDrop,
    removeMonthlyDrop,
    resetMonthlyDrops,
    showToast,
  } = useStore();
  const [tab, setTab] = useState<'profile' | 'orders' | 'wishlist' | 'drops'>(initialTab);
  const [waitlistCounts, setWaitlistCounts] = useState<Record<string, number>>({});

  // Monthly drop creator state
  const [dropTitle, setDropTitle] = useState('');
  const [dropMonth, setDropMonth] = useState(() => getMonthKey(new Date(), 1));
  const [dropStatus, setDropStatus] = useState<DropStatus>('upcoming');
  const [dropPrice, setDropPrice] = useState('2199');
  const [dropAllocation, setDropAllocation] = useState('80');
  const [dropNotes, setDropNotes] = useState('');
  const [dropImage, setDropImage] = useState<string>(MONTHLY_DROP_ARTWORK[0].url);
  const [dropError, setDropError] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (tab !== 'drops') return;
    fetch('/api/drops/waitlist-counts')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { counts?: Record<string, number> } | null) => {
        if (data?.counts) setWaitlistCounts(data.counts);
      })
      .catch(() => {
        // leave counts empty if offline
      });
  }, [tab]);

  const savedProducts = PRODUCTS.filter((p) => wishlist.includes(p.id));
  const orderedDrops = sortMonthlyDrops(monthlyDrops);

  const handleAddDrop = (e: FormEvent) => {
    e.preventDefault();
    setDropError('');
    const result = validateDropInput({
      title: dropTitle,
      releaseMonth: dropMonth,
      status: dropStatus,
      allocation: Number(dropAllocation),
      price: Number(dropPrice),
      notes: dropNotes,
      imageUrl: dropImage,
    });
    if (!result.ok) {
      setDropError(result.error);
      return;
    }
    addMonthlyDrop(result.drop);
    setDropTitle('');
    setDropNotes('');
  };

  const handleCopyDropsJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(orderedDrops, null, 2));
      showToast('Copied monthly drops JSON for GitHub.');
    } catch {
      showToast('Select and copy the schedule manually.');
    }
  };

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
        {([
          { id: 'orders', label: `Orders (${orders.length})` },
          { id: 'wishlist', label: `Wishlist (${savedProducts.length})` },
          { id: 'drops', label: `Monthly Stock (${monthlyDrops.length})` },
          { id: 'profile', label: 'Profile' },
        ] as const).map((item) => (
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

      {tab === 'drops' && (
        <div className="mt-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl text-stone-900 dark:text-stone-50">
                Monthly Stock &amp; Upcoming Drops
              </h2>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                Add new monthly batches or upcoming launches here. Changes preview instantly on the
                home page; copy the JSON into <code>src/data/monthlyDrops.ts</code> to publish to
                all visitors on Vercel.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopyDropsJson}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-4 py-2 text-xs font-medium text-stone-800 hover:border-[#8a6d46] dark:border-stone-700 dark:text-stone-200 dark:hover:border-[#e5cfa8]"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy JSON</span>
              </button>
              <button
                type="button"
                onClick={resetMonthlyDrops}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-4 py-2 text-xs font-medium text-stone-600 hover:text-stone-950 dark:border-stone-700 dark:text-stone-400 dark:hover:text-stone-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Defaults</span>
              </button>
            </div>
          </div>

          <form
            onSubmit={handleAddDrop}
            className="grid grid-cols-1 gap-4 rounded-sm border border-stone-200 bg-white p-6 sm:grid-cols-2 lg:grid-cols-3 dark:border-stone-800 dark:bg-stone-900"
          >
            <div>
              <label
                htmlFor="drop-title"
                className="block text-xs font-medium text-stone-700 dark:text-stone-300"
              >
                Perfume Name
              </label>
              <input
                id="drop-title"
                type="text"
                required
                value={dropTitle}
                onChange={(e) => setDropTitle(e.target.value)}
                placeholder="e.g., Shillong Mist"
                className="mt-1.5 w-full rounded-sm border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>

            <div>
              <label
                htmlFor="drop-month"
                className="block text-xs font-medium text-stone-700 dark:text-stone-300"
              >
                Release Month
              </label>
              <input
                id="drop-month"
                type="month"
                required
                value={dropMonth}
                onChange={(e) => setDropMonth(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>

            <div>
              <label
                htmlFor="drop-status"
                className="block text-xs font-medium text-stone-700 dark:text-stone-300"
              >
                Stock Status
              </label>
              <select
                id="drop-status"
                value={dropStatus}
                onChange={(e) => setDropStatus(e.target.value as DropStatus)}
                className="mt-1.5 w-full rounded-sm border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              >
                <option value="upcoming">Upcoming Drop</option>
                <option value="fresh_stock">Fresh Stock (Available Now)</option>
                <option value="sold_out">Sold Out</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="drop-price"
                className="block text-xs font-medium text-stone-700 dark:text-stone-300"
              >
                Price (₹)
              </label>
              <input
                id="drop-price"
                type="number"
                min={99}
                max={100000}
                required
                value={dropPrice}
                onChange={(e) => setDropPrice(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-stone-300 bg-stone-50 px-3 py-2 text-sm tabular-nums text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>

            <div>
              <label
                htmlFor="drop-allocation"
                className="block text-xs font-medium text-stone-700 dark:text-stone-300"
              >
                Monthly Bottles
              </label>
              <input
                id="drop-allocation"
                type="number"
                min={0}
                max={5000}
                required
                value={dropAllocation}
                onChange={(e) => setDropAllocation(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-stone-300 bg-stone-50 px-3 py-2 text-sm tabular-nums text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>

            <div>
              <label
                htmlFor="drop-image"
                className="block text-xs font-medium text-stone-700 dark:text-stone-300"
              >
                Bottle Photo
              </label>
              <select
                id="drop-image"
                value={dropImage}
                onChange={(e) => setDropImage(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              >
                {MONTHLY_DROP_ARTWORK.map((art) => (
                  <option key={art.url} value={art.url}>
                    {art.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <label
                htmlFor="drop-notes"
                className="block text-xs font-medium text-stone-700 dark:text-stone-300"
              >
                Scent Note Preview
              </label>
              <input
                id="drop-notes"
                type="text"
                required
                value={dropNotes}
                onChange={(e) => setDropNotes(e.target.value)}
                placeholder="e.g., Rainwater accord · White pine · Vetiver"
                className="mt-1.5 w-full rounded-sm border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-stone-900 px-5 py-2.5 text-xs font-medium tracking-wider text-stone-50 transition-colors hover:bg-[#8a6d46] dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-[#e5cfa8]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add to Schedule</span>
              </button>
            </div>

            {dropError && (
              <p className="text-xs text-rose-600 sm:col-span-2 lg:col-span-3 dark:text-rose-400">
                {dropError}
              </p>
            )}
          </form>

          <ul className="space-y-3">
            {orderedDrops.map((drop) => (
              <li
                key={drop.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="h-16 w-14 shrink-0 overflow-hidden rounded-sm bg-stone-900">
                    <ResilientImage
                      src={drop.imageUrl}
                      alt={drop.title}
                      title={drop.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-stone-900 dark:text-stone-50">
                      {drop.title}
                    </p>
                    <p className="text-xs text-stone-500 tabular-nums dark:text-stone-400">
                      {drop.releaseLabel} · {drop.batchCode} · {drop.allocation} bottles ·{' '}
                      {formatPrice(drop.price)}
                      {waitlistCounts[drop.id]
                        ? ` · ${waitlistCounts[drop.id]} waiting`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Status for ${drop.title}`}
                    value={drop.status}
                    onChange={(e) =>
                      updateMonthlyDrop(drop.id, { status: e.target.value as DropStatus })
                    }
                    className="rounded-full border border-stone-300 bg-transparent px-3 py-1.5 text-xs text-stone-800 focus:outline-none dark:border-stone-700 dark:text-stone-200"
                  >
                    <option value="fresh_stock">Fresh Stock</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="sold_out">Sold Out</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      updateMonthlyDrop(drop.id, { allocation: drop.allocation + 25 })
                    }
                    className="rounded-full border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:border-[#8a6d46] dark:border-stone-700 dark:text-stone-300 dark:hover:border-[#e5cfa8]"
                  >
                    +25 Bottles
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${drop.title}`}
                    onClick={() => removeMonthlyDrop(drop.id)}
                    className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-rose-600 dark:hover:bg-stone-800 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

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
