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
  { label: 'Old Manali Lanes', url: '/src/assets/images/gitt_old_manali_lanes_1798701104745.jpg' },
  { label: 'Mysore Noir', url: '/src/assets/images/gitt_mysore_noir_1798667841597.jpg' },
  { label: 'Malabar Mornings', url: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg' },
  { label: 'Winds of Ladakh', url: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg' },
  { label: 'Sunsets in Pondicherry', url: '/src/assets/images/gitt_sunsets_pondicherry_1798667839966.jpg' },
  { label: 'Sundays in Bandra', url: '/src/assets/images/gitt_sundays_bandra_1798667842003.jpg' },
  { label: 'Echoes of Ganga', url: '/src/assets/images/gitt_echoes_ganga_1798667841709.jpg' },
] as const;

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Product restocks repeat every two months; monthly drops rotate separately forever. */
export const RESTOCK_INTERVAL_MONTHS = 2;
const RESTOCK_ANCHOR_MONTH = '2026-12';

export function getMonthKey(from: Date = new Date(), offsetMonths = 0): string {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + offsetMonths, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return y + '-' + m;
}

export function formatMonthLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return monthKey;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const name = MONTH_NAMES[monthIdx];
  return name ? name + ' ' + year : monthKey;
}

export function createBatchCode(monthKey: string, suffix: string): string {
  const digits = monthKey.replace('-', '').slice(2);
  const cleanSuffix = suffix.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'DROP';
  return 'BL-' + digits + '-' + cleanSuffix;
}

function isRestockMonth(monthKey: string): boolean {
  const monthsSinceAnchor = absoluteMonthIndex(monthKey) - absoluteMonthIndex(RESTOCK_ANCHOR_MONTH);
  return monthsSinceAnchor >= 0 && monthsSinceAnchor % RESTOCK_INTERVAL_MONTHS === 0;
}

const STATUS_RANK: Record<DropStatus, number> = {
  fresh_stock: 0,
  upcoming: 1,
  sold_out: 2,
};

interface RotationTemplate {
  baseId: string;
  codeSuffix: string;
  title: string;
  subtitle: string;
  allocation: number;
  price: number;
  notes: string;
  imageUrl: string;
  linkedProductHandle?: string;
}

const MONTHLY_RELEASE_ROTATION: readonly RotationTemplate[] = [
  {
    baseId: 'drop-darjeeling-dusk', codeSuffix: 'DJD', title: 'Darjeeling Dusk',
    subtitle: 'Seasonal Fresh Release', allocation: 80, price: 2199,
    notes: 'First-flush black tea · Cold bergamot · Silver fir',
    imageUrl: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
  },
  {
    baseId: 'drop-coorg-rain-coffee', codeSuffix: 'CRC', title: 'Coorg Rain & Coffee',
    subtitle: 'Limited Monthly Edition', allocation: 75, price: 2199,
    notes: 'Roasted arabica · Wet cardamom leaf · Smoked teak',
    imageUrl: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg',
  },
  {
    baseId: 'drop-pondicherry-monsoon', codeSuffix: 'PND', title: 'Sunsets in Pondicherry',
    subtitle: 'Fresh Batch Restock', allocation: 65, price: 1999,
    notes: 'Coastal jasmine · Warm neroli · Sea-salt amber',
    imageUrl: '/src/assets/images/gitt_sunsets_pondicherry_1798667839966.jpg',
    linkedProductHandle: 'sunsets-in-pondicherry',
  },
  {
    baseId: 'drop-ganga-dawn', codeSuffix: 'GNG', title: 'Echoes of Ganga',
    subtitle: 'Temple Resin Allocation', allocation: 70, price: 1999,
    notes: 'Riverbank vetiver · Sacred incense · Pale cedar',
    imageUrl: '/src/assets/images/gitt_echoes_ganga_1798667841709.jpg',
    linkedProductHandle: 'echoes-of-ganga',
  },
  {
    baseId: 'drop-bandra-linen', codeSuffix: 'BND', title: 'Sundays in Bandra',
    subtitle: 'Small-Batch Restock', allocation: 60, price: 1999,
    notes: 'Crushed citrus leaf · White linen musk · Driftwood',
    imageUrl: '/src/assets/images/gitt_sundays_bandra_1798667842003.jpg',
    linkedProductHandle: 'sundays-in-bandra',
  },
  {
    baseId: 'drop-ladakh-altitude', codeSuffix: 'LDK', title: 'Winds of Ladakh',
    subtitle: 'High-Altitude Batch', allocation: 55, price: 1999,
    notes: 'Dry juniper · Cold slate mineral · Himalayan cedar',
    imageUrl: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
    linkedProductHandle: 'winds-of-ladakh',
  },
];

const GENERIC_UPCOMING_SUBTITLES = new Set([
  'Next-Month Release', 'Upcoming Limited Edition', 'Upcoming Monthly Drop',
]);

function absoluteMonthIndex(monthKey: string): number {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return 0;
  return Number(match[1]) * 12 + (Number(match[2]) - 1);
}

function templateForMonth(monthKey: string): RotationTemplate {
  const rotationOffset = absoluteMonthIndex(monthKey) - absoluteMonthIndex(RESTOCK_ANCHOR_MONTH);
  const index = ((rotationOffset % MONTHLY_RELEASE_ROTATION.length) + MONTHLY_RELEASE_ROTATION.length) % MONTHLY_RELEASE_ROTATION.length;
  return MONTHLY_RELEASE_ROTATION[index];
}

function createRotatedDrop(monthKey: string, status: DropStatus): MonthlyDrop {
  const template = templateForMonth(monthKey);
  return {
    id: template.baseId + '-' + monthKey.replace('-', ''),
    title: template.title,
    subtitle: status === 'fresh_stock' ? template.subtitle : 'Upcoming Monthly Drop',
    releaseMonth: monthKey,
    releaseLabel: formatMonthLabel(monthKey),
    batchCode: createBatchCode(monthKey, template.codeSuffix),
    status,
    allocation: template.allocation,
    price: template.price,
    notes: template.notes,
    imageUrl: template.imageUrl,
    ...(template.linkedProductHandle ? { linkedProductHandle: template.linkedProductHandle } : {}),
  };
}

export function buildDefaultMonthlyDrops(now: Date = new Date()): MonthlyDrop[] {
  return reconcileMonthlyDropsForDate([], now);
}

/** Promotes the next month, clears expired stock, and queues one new bottle indefinitely. */
export function reconcileMonthlyDropsForDate(
  drops: MonthlyDrop[],
  now: Date = new Date(),
): MonthlyDrop[] {
  const currentMonth = getMonthKey(now, 0);
  const currentLabel = formatMonthLabel(currentMonth);
  const activeDrops = drops.filter((drop) => drop.releaseMonth >= currentMonth);
  const current = activeDrops.find((drop) => drop.releaseMonth === currentMonth);
  const currentDrop = current
    ? {
        ...current,
        status: current.status === 'sold_out' ? 'sold_out' as const : 'fresh_stock' as const,
        releaseLabel: currentLabel,
        subtitle: GENERIC_UPCOMING_SUBTITLES.has(current.subtitle)
          ? 'Fresh Monthly Batch'
          : current.subtitle,
      }
    : createRotatedDrop(currentMonth, 'fresh_stock');

  const nextMonth = getMonthKey(now, 1);
  const next = activeDrops.find((drop) => drop.releaseMonth === nextMonth);
  const nextDrop = next
    ? { ...next, status: 'upcoming' as const, releaseLabel: formatMonthLabel(nextMonth) }
    : createRotatedDrop(nextMonth, 'upcoming');

  return [currentDrop, nextDrop];
}

/** Adds the two-month product restock batch to the 50 ml inventory display. */
export function getMonthlyRestockQuantity(
  productHandle: string,
  size: string,
  now: Date = new Date(),
): number {
  if (size !== '50 ml' || !isRestockMonth(getMonthKey(now))) return 0;
  if (productHandle === 'old-manali-lanes') return 60;
  if (productHandle === 'mysore-noir') return 40;
  return 0;
}

export function sortMonthlyDrops(drops: MonthlyDrop[]): MonthlyDrop[] {
  return [...drops].sort((a, b) => {
    const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (rankDiff !== 0) return rankDiff;
    if (a.status === 'fresh_stock') return b.releaseMonth.localeCompare(a.releaseMonth);
    return a.releaseMonth.localeCompare(b.releaseMonth);
  });
}

export function selectFeaturedMonthlyDrops(drops: MonthlyDrop[], limit = 4): MonthlyDrop[] {
  const sorted = sortMonthlyDrops(drops);
  const fresh = sorted.filter((d) => d.status === 'fresh_stock').slice(0, 2);
  const upcoming = sorted.filter((d) => d.status === 'upcoming').slice(0, 2);
  const picked = [...fresh, ...upcoming];
  const seen = new Set(picked.map((d) => d.id));
  for (const drop of sorted) {
    if (picked.length >= limit) break;
    if (!seen.has(drop.id)) {
      picked.push(drop);
      seen.add(drop.id);
    }
  }
  return picked.slice(0, limit);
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
  if (title.length < 2) return { ok: false, error: 'Enter a perfume name (at least 2 characters).' };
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
  if (notes.length < 3) return { ok: false, error: 'Add a short scent note preview.' };
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
  const safeStatus: DropStatus =
    draft.status === 'fresh_stock' || draft.status === 'sold_out' ? draft.status : 'upcoming';
  const subtitle = draft.subtitle?.trim().slice(0, 48) ||
    (safeStatus === 'fresh_stock' ? 'Monthly Fresh Batch' : safeStatus === 'sold_out' ? 'Batch Sold Out' : 'Upcoming Monthly Drop');
  return {
    ok: true,
    drop: {
      id: 'drop-' + (slug || 'scent') + '-' + releaseMonth.replace('-', ''),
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
      ...(draft.linkedProductHandle?.trim() ? { linkedProductHandle: draft.linkedProductHandle.trim() } : {}),
    },
  };
}

export function isSafeDropId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9-]{2,64}$/.test(value);
}
