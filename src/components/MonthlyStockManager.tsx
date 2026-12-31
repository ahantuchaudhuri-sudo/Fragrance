import { useEffect, useState, type FormEvent } from 'react';
import { Copy, Download, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { formatPrice } from '@/src/data/catalog';
import {
  MONTHLY_DROP_ARTWORK,
  getMonthKey,
  sortMonthlyDrops,
  validateDropInput,
  type DropStatus,
} from '@/src/data/monthlyDrops';
import { useStore } from '@/src/context/StoreContext';
import ResilientImage from '@/src/components/ResilientImage';

export default function MonthlyStockManager() {
  const {
    monthlyDrops,
    addMonthlyDrop,
    updateMonthlyDrop,
    removeMonthlyDrop,
    resetMonthlyDrops,
    showToast,
  } = useStore();

  const [waitlistCounts, setWaitlistCounts] = useState<Record<string, number>>({});
  const [dropTitle, setDropTitle] = useState('');
  const [dropMonth, setDropMonth] = useState(() => getMonthKey(new Date(), 1));
  const [dropStatus, setDropStatus] = useState<DropStatus>('upcoming');
  const [dropPrice, setDropPrice] = useState('2199');
  const [dropAllocation, setDropAllocation] = useState('80');
  const [dropNotes, setDropNotes] = useState('');
  const [dropImage, setDropImage] = useState<string>(MONTHLY_DROP_ARTWORK[0].url);
  const [dropError, setDropError] = useState('');

  useEffect(() => {
    fetch('/api/drops/waitlist-counts')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { counts?: Record<string, number> } | null) => {
        if (data?.counts) setWaitlistCounts(data.counts);
      })
      .catch(() => {
        // leave counts empty if offline
      });
  }, []);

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

  const handleDownloadDropsJson = () => {
    const blob = new Blob([JSON.stringify(orderedDrops, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monthly-drops-${getMonthKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded monthly drops JSON.');
  };

  return (
    <div className="mt-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-stone-900 dark:text-stone-50">
            Monthly Stock &amp; Upcoming Drops
          </h2>
          <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
            Auto-updates every month: old months&apos; stock is removed automatically, new
            current-month stock goes live as Fresh Stock, and the next two months queue without
            manual edits. Add custom releases below, or export JSON for{' '}
            <code>src/data/monthlyDrops.ts</code> on GitHub/Vercel.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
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
            onClick={handleDownloadDropsJson}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-4 py-2 text-xs font-medium text-stone-800 hover:border-[#8a6d46] dark:border-stone-700 dark:text-stone-200 dark:hover:border-[#e5cfa8]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download JSON</span>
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
                  {waitlistCounts[drop.id] ? ` · ${waitlistCounts[drop.id]} waiting` : ''}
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
                onClick={() => updateMonthlyDrop(drop.id, { allocation: drop.allocation + 25 })}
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
  );
}
