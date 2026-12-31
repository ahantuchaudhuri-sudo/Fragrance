import { useState, type FormEvent } from 'react';
import { Bell, Calendar, Check, ChevronRight } from 'lucide-react';
import { formatPrice } from '@/src/data/catalog';
import { selectFeaturedMonthlyDrops, type MonthlyDrop } from '@/src/data/monthlyDrops';
import { useStore } from '@/src/context/StoreContext';
import ResilientImage from '@/src/components/ResilientImage';
import type { RouteView } from '@/src/types/store';

interface MonthlyDropsSectionProps {
  navigate: (next: RouteView) => void;
}

const STATUS_LABEL: Record<MonthlyDrop['status'], string> = {
  fresh_stock: 'Fresh Stock',
  upcoming: 'Upcoming',
  sold_out: 'Sold Out',
};

export default function MonthlyDropsSection({ navigate }: MonthlyDropsSectionProps) {
  const { monthlyDrops, dropSubscriptions, subscribeToDrop, isOwner } = useStore();
  const [notifyOpenId, setNotifyOpenId] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [notifyError, setNotifyError] = useState('');
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const orderedDrops = selectFeaturedMonthlyDrops(monthlyDrops, 4);

  const handleNotifySubmit = async (e: FormEvent, dropId: string) => {
    e.preventDefault();
    setNotifyError('');
    setSubmittingId(dropId);
    const res = await subscribeToDrop(dropId, emailInput);
    setSubmittingId(null);
    if (res.ok) {
      setEmailInput('');
      setNotifyOpenId(null);
    } else {
      setNotifyError(res.error ?? 'Enter a valid email address.');
    }
  };

  return (
    <section
      id="monthly-drops"
      className="border-t border-stone-200/80 bg-stone-50/60 dark:border-stone-800/80 dark:bg-stone-950"
    >
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-[#8a6d46] dark:text-[#e5cfa8]">
              Monthly Batch Schedule
            </p>
            <h2 className="font-display mt-1 text-3xl font-normal text-stone-900 sm:text-4xl dark:text-stone-50">
              New Stock &amp; Upcoming Drops
            </h2>
            <p className="mt-2 max-w-xl text-sm text-stone-600 dark:text-stone-400">
              Small batches compounded every month at The Bombay Lab. Shop this month&apos;s fresh
              arrivals or join the alert list for upcoming releases.
            </p>
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={() => navigate({ page: 'account', tab: 'drops' })}
              className="inline-flex shrink-0 items-center gap-1 text-sm text-stone-700 transition-colors hover:text-[#8a6d46] dark:text-stone-300 dark:hover:text-[#e5cfa8]"
            >
              <span>Manage monthly stock</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {orderedDrops.map((drop) => {
            const isSubscribed = dropSubscriptions.includes(drop.id);
            const isOpen = notifyOpenId === drop.id;
            const statusText = STATUS_LABEL[drop.status];

            return (
              <article
                key={drop.id}
                className="flex flex-col rounded-sm border border-stone-200/80 bg-white dark:border-stone-800/80 dark:bg-stone-900/60"
              >
                <div
                  data-retina-media="true"
                  className="relative aspect-[4/5] w-full overflow-hidden rounded-t-sm bg-stone-900"
                >
                  <ResilientImage
                    src={drop.imageUrl}
                    alt={drop.title}
                    title={drop.title}
                    className={`h-full w-full object-cover transition-transform duration-700 ease-out hover:scale-105 ${
                      drop.status === 'upcoming' ? 'brightness-[0.86]' : ''
                    } ${drop.status === 'sold_out' ? 'grayscale opacity-65' : ''}`}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                  <div className="absolute right-3.5 bottom-3.5 left-3.5 z-10 flex items-center justify-between gap-2 text-[11px] font-medium tracking-[0.08em] text-stone-100">
                    <span className="truncate">{statusText}</span>
                    <span className="shrink-0 whitespace-nowrap tabular-nums text-[#e5cfa8]">
                      {drop.batchCode}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-xl font-medium text-stone-900 dark:text-stone-50">
                        {drop.title}
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-stone-400">{drop.subtitle}</p>
                    </div>
                    <span className="shrink-0 text-sm font-medium tabular-nums text-stone-900 dark:text-stone-100">
                      {formatPrice(drop.price)}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                    {drop.notes}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5 text-[11px] text-stone-500 tabular-nums dark:text-stone-400">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {drop.releaseLabel} · {drop.allocation} bottles
                    </span>
                  </div>

                  <div className="mt-auto pt-4">
                    {drop.status === 'fresh_stock' && drop.linkedProductHandle ? (
                      <button
                        type="button"
                        onClick={() =>
                          navigate({ page: 'product', handle: drop.linkedProductHandle! })
                        }
                        className="liquid-btn-sheen w-full rounded-full bg-stone-900 py-2.5 text-xs font-medium tracking-wider text-white transition-colors hover:bg-[#8a6d46] dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-[#e5cfa8]"
                      >
                        Shop Fresh Batch
                      </button>
                    ) : isSubscribed ? (
                      <div className="flex items-center justify-center gap-1.5 rounded-full border border-emerald-700/40 bg-emerald-950/20 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        <span>You&apos;re on the alert list</span>
                      </div>
                    ) : drop.status === 'sold_out' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifyOpenId(isOpen ? null : drop.id);
                          setNotifyError('');
                        }}
                        className="w-full rounded-full border border-stone-300 py-2.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-900 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-300"
                      >
                        Notify on Restock
                      </button>
                    ) : isOpen ? (
                      <form
                        onSubmit={(e) => handleNotifySubmit(e, drop.id)}
                        className="space-y-2"
                      >
                        <input
                          type="email"
                          required
                          value={emailInput}
                          onChange={(e) => {
                            setEmailInput(e.target.value);
                            if (notifyError) setNotifyError('');
                          }}
                          placeholder="Your email for drop alert"
                          aria-label={`Email alert for ${drop.title}`}
                          className="w-full rounded-full border border-stone-300 bg-transparent px-3.5 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none dark:border-stone-700 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-[#e5cfa8]"
                        />
                        {notifyError && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400">
                            {notifyError}
                          </p>
                        )}
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={submittingId === drop.id}
                            className="flex-1 rounded-full bg-stone-900 py-2 text-xs font-medium text-white hover:bg-[#8a6d46] disabled:opacity-50 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-[#e5cfa8]"
                          >
                            {submittingId === drop.id ? 'Saving…' : 'Join Waitlist'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setNotifyOpenId(null);
                              setNotifyError('');
                            }}
                            className="rounded-full border border-stone-300 px-3 py-2 text-xs text-stone-600 hover:text-stone-950 dark:border-stone-700 dark:text-stone-400 dark:hover:text-stone-100"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifyOpenId(drop.id);
                          setNotifyError('');
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-stone-300 py-2.5 text-xs font-medium tracking-wider text-stone-800 transition-colors hover:border-[#8a6d46] hover:text-[#8a6d46] dark:border-stone-700 dark:text-stone-200 dark:hover:border-[#e5cfa8] dark:hover:text-[#e5cfa8]"
                      >
                        <Bell className="h-3.5 w-3.5" />
                        <span>Notify Me</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
