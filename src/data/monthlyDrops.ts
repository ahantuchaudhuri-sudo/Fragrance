export type DropStatus = 'fresh_stock' | 'upcoming' | 'sold_out';

export interface MonthlyDrop {
  id: string;
  title: string;
  subtitle: string;
  releaseMonth: string; // YYYY-MM
  releaseLabel: string;
  batchCode: string;
  status: DropStatus;
  allocation: number;
  price: number;
  notes: string;
  imageUrl: string;
  linkedProductHandle?: string;
}

export const MONTHLY_DROP_ARTWORK = [
  {
    label: 'Old Manali Lanes',
    url: '/src/assets/images/gitt_old_manali_lanes_1798701104745.jpg',
  },
  {
    label: 'Mysore Noir',
    url: '/src/assets/images/gitt_mysore_noir_1798667841597.jpg',
  },
  {
    label: 'Malabar Mornings',
    url: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg',
  },
  {
    label: 'Winds of Ladakh',
    url: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
  },
  {
    label: 'Sunsets in Pondicherry',
    url: '/src/assets/images/gitt_sunsets_pondicherry_1798667839966.jpg',
  },
  {
    label: 'Sundays in Bandra',
    url: '/src/assets/images/gitt_sundays_bandra_1798667842003.jpg',
  },
  {
    label: 'Echoes of Ganga',
    url: '/src/assets/images/gitt_echoes_ganga_1798667841709.jpg',
  },
] as const;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function getMonthKey(from: Date = new Date(), offsetMonths = 0): string {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + offsetMonths, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMonthLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return monthKey;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const name = MONTH_NAMES[monthIdx];
  return name ? `${name} ${year}` : monthKey;
}

export function createBatchCode(monthKey: string, suffix: string): string {
  const digits = monthKey.replace('-', '').slice(2);
  const cleanSuffix = suffix.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'DROP';
  return `BL-${digits}-${cleanSuffix}`;
}

export function buildDefaultMonthlyDrops(now: Date = new Date()): MonthlyDrop[] {
  const thisMonth = getMonthKey(now, 0);
  const nextMonth = getMonthKey(now, 1);
  const monthAfter = getMonthKey(now, 2);

  return [
    {
      id: 'drop-old-manali-fresh',
      title: 'Old Manali Lanes',
      subtitle: 'Fresh Batch Restock',
      releaseMonth: thisMonth,
      releaseLabel: formatMonthLabel(thisMonth),
      batchCode: createBatchCode(thisMonth, 'OML'),
      status: 'fresh_stock',
      allocation: 60,
      price: 1999,
      notes: 'Deodar pine · Toasted applewood · Wool musk',
      imageUrl: '/src/assets/images/gitt_old_manali_lanes_1798701104745.jpg',
      linkedProductHandle: 'old-manali-lanes',
    },
    {
      id: 'drop-mysore-noir-batch',
      title: 'Mysore Noir',
      subtitle: 'Black Edition Allocation',
      releaseMonth: thisMonth,
      releaseLabel: formatMonthLabel(thisMonth),
      batchCode: createBatchCode(thisMonth, 'MNR'),
      status: 'fresh_stock',
      allocation: 40,
      price: 2299,
      notes: 'Smoked agarwood · Aged sandalwood · Black saffron',
      imageUrl: '/src/assets/images/gitt_mysore_noir_1798667841597.jpg',
      linkedProductHandle: 'mysore-noir',
    },
    {
      id: 'drop-darjeeling-dusk',
      title: 'Darjeeling Dusk',
      subtitle: 'Next-Month Release',
      releaseMonth: nextMonth,
      releaseLabel: formatMonthLabel(nextMonth),
      batchCode: createBatchCode(nextMonth, 'DJD'),
      status: 'upcoming',
      allocation: 80,
      price: 2199,
      notes: 'First-flush black tea · Cold bergamot · Silver fir',
      imageUrl: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
    },
    {
      id: 'drop-coorg-rain-coffee',
      title: 'Coorg Rain & Coffee',
      subtitle: 'Upcoming Limited Edition',
      releaseMonth: monthAfter,
      releaseLabel: formatMonthLabel(monthAfter),
      batchCode: createBatchCode(monthAfter, 'CRC'),
      status: 'upcoming',
      allocation: 75,
      price: 2199,
      notes: 'Roasted arabica · Wet cardamom leaf · Smoked teak',
      imageUrl: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg',
    },
  ];
}

export const DEFAULT_MONTHLY_DROPS: MonthlyDrop[] = buildDefaultMonthlyDrops();

const STATUS_RANK: Record<DropStatus, number> = {
  fresh_stock: 0,
  upcoming: 1,
  sold_out: 2,
};

export function sortMonthlyDrops(drops: MonthlyDrop[]): MonthlyDrop[] {
  return [...drops].sort((a, b) => {
    const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (rankDiff !== 0) return rankDiff;
    return a.releaseMonth.localeCompare(b.releaseMonth);
  });
}

export interface NewDropDraft {
  title: string;
  subtitle?: string;
  releaseMonth: string;
  status: DropStatus;
  allocation: number;
  price: number;
  notes: string;
  imageUrl: string;
  linkedProductHandle?: string;
}

export function validateDropInput(
  draft: NewDropDraft,
): { ok: true; drop: MonthlyDrop } | { ok: false; error: string } {
  const title = draft.title.trim().slice(0, 64);
  if (title.length < 2) {
    return { ok: false, error: 'Enter a perfume name (at least 2 characters).' };
  }
  const releaseMonth = draft.releaseMonth.trim();
  if (!/^\d{4}-\d{2}$/.test(releaseMonth)) {
    return { ok: false, error: 'Choose a valid release month (YYYY-MM).' };
  }
  const allocation = Math.floor(Number(draft.allocation));
  if (!Number.isFinite(allocation) || allocation < 0 || allocation > 5000) {
    return { ok: false, error: 'Bottle allocation must be between 0 and 5,000.' };
  }
  const price = Math.round(Number(draft.price));
  if (!Number.isFinite(price) || price < 99 || price > 100000) {
    return { ok: false, error: 'Price must be between ₹99 and ₹1,00,000.' };
  }
  const notes = draft.notes.trim().slice(0, 120);
  if (notes.length < 3) {
    return { ok: false, error: 'Add a short scent note preview.' };
  }
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);

  const safeStatus: DropStatus =
    draft.status === 'fresh_stock' || draft.status === 'sold_out' ? draft.status : 'upcoming';

  const subtitle =
    draft.subtitle?.trim().slice(0, 48) ||
    (safeStatus === 'fresh_stock'
      ? 'Monthly Fresh Batch'
      : safeStatus === 'sold_out'
        ? 'Batch Sold Out'
        : 'Upcoming Monthly Drop');

  return {
    ok: true,
    drop: {
      id: `drop-${slug || 'scent'}-${releaseMonth.replace('-', '')}`,
      title,
      subtitle,
      releaseMonth,
      releaseLabel: formatMonthLabel(releaseMonth),
      batchCode: createBatchCode(releaseMonth, slug || title),
      status: safeStatus,
      allocation,
      price,
      notes,
      imageUrl: draft.imageUrl || MONTHLY_DROP_ARTWORK[0].url,
      ...(draft.linkedProductHandle?.trim()
        ? { linkedProductHandle: draft.linkedProductHandle.trim() }
        : {}),
    },
  };
}

export function isSafeDropId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9-]{2,64}$/.test(value);
}
