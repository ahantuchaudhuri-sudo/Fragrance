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
  const nextMonth = getMonthKey(now, absoluteMonthIndex(thisMonth) >= absoluteMonthIndex('2026-12') && (absoluteMonthIndex(thisMonth) - absoluteMonthIndex('2026-12')) % 2 === 0 ? 2 : 1);
  const monthAfter = getMonthKey(now, absoluteMonthIndex(thisMonth) >= absoluteMonthIndex('2026-12') && (absoluteMonthIndex(thisMonth) - absoluteMonthIndex('2026-12')) % 2 === 0 ? 4 : 3);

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
      status: absoluteMonthIndex(thisMonth) >= absoluteMonthIndex('2026-12') && (absoluteMonthIndex(thisMonth) - absoluteMonthIndex('2026-12')) % 2 === 0 ? 'fresh_stock' : 'upcoming',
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
    baseId: 'drop-darjeeling-dusk',
    codeSuffix: 'DJD',
    title: 'Darjeeling Dusk',
    subtitle: 'Seasonal Fresh Release',
    allocation: 80,
    price: 2199,
    notes: 'First-flush black tea · Cold bergamot · Silver fir',
    imageUrl: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
  },
  {
    baseId: 'drop-coorg-rain-coffee',
    codeSuffix: 'CRC',
    title: 'Coorg Rain & Coffee',
    subtitle: 'Limited Monthly Edition',
    allocation: 75,
    price: 2199,
    notes: 'Roasted arabica · Wet cardamom leaf · Smoked teak',
    imageUrl: '/src/assets/images/gitt_malabar_mornings_1798667840270.jpg',
  },
  {
    baseId: 'drop-pondicherry-monsoon',
    codeSuffix: 'PND',
    title: 'Sunsets in Pondicherry',
    subtitle: 'Fresh Batch Restock',
    allocation: 65,
    price: 1999,
    notes: 'Coastal jasmine · Warm neroli · Sea-salt amber',
    imageUrl: '/src/assets/images/gitt_sunsets_pondicherry_1798667839966.jpg',
    linkedProductHandle: 'sunsets-in-pondicherry',
  },
  {
    baseId: 'drop-ganga-dawn',
    codeSuffix: 'GNG',
    title: 'Echoes of Ganga',
    subtitle: 'Temple Resin Allocation',
    allocation: 70,
    price: 1999,
    notes: 'Riverbank vetiver · Sacred incense · Pale cedar',
    imageUrl: '/src/assets/images/gitt_echoes_ganga_1798667841709.jpg',
    linkedProductHandle: 'echoes-of-ganga',
  },
  {
    baseId: 'drop-bandra-linen',
    codeSuffix: 'BND',
    title: 'Sundays in Bandra',
    subtitle: 'Small-Batch Restock',
    allocation: 60,
    price: 1999,
    notes: 'Crushed citrus leaf · White linen musk · Driftwood',
    imageUrl: '/src/assets/images/gitt_sundays_bandra_1798667842003.jpg',
    linkedProductHandle: 'sundays-in-bandra',
  },
  {
    baseId: 'drop-ladakh-altitude',
    codeSuffix: 'LDK',
    title: 'Winds of Ladakh',
    subtitle: 'High-Altitude Batch',
    allocation: 55,
    price: 1999,
    notes: 'Dry juniper · Cold slate mineral · Himalayan cedar',
    imageUrl: '/src/assets/images/gitt_winds_ladakh_1798667840789.jpg',
    linkedProductHandle: 'winds-of-ladakh',
  },
];

const GENERIC_UPCOMING_SUBTITLES = new Set([
  'Next-Month Release',
  'Upcoming Limited Edition',
  'Upcoming Monthly Drop',
]);

function absoluteMonthIndex(monthKey: string): number {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return 0;
  return Number(match[1]) * 12 + (Number(match[2]) - 1);
}

/**
 * Automatically advances the monthly schedule to match `now`:
 * - Removes old stock from previous months (`releaseMonth < currentMonth`).
 * - Promotes any `upcoming` drop for `currentMonth` to `fresh_stock` (keeps
 *   current-month `sold_out` drops locked).
 * - If `currentMonth` has fewer than 2 fresh batches, automatically adds new
 *   current-month batches from MONTHLY_RELEASE_ROTATION.
 * - Ensures the next 2 calendar months (`+1` and `+2`) always have `upcoming`
 *   drops queued without manual edits.
 */
export function reconcileMonthlyDropsForDate(
  drops: MonthlyDrop[],
  now: Date = new Date(),
): MonthlyDrop[] {
  const currentMonth = getMonthKey(now, 0), isRestockMonth = currentMonth >= '2026-12' && (absoluteMonthIndex(currentMonth) - absoluteMonthIndex('2026-12')) % 2 === 0;
  const currentLabel = formatMonthLabel(currentMonth);
  const baseDrops = drops.length > 0 ? drops : buildDefaultMonthlyDrops(now);

  // Drop all expired stock from previous months and promote current-month drops.
  const updated: MonthlyDrop[] = baseDrops
    .filter((drop) => drop.releaseMonth > currentMonth || (drop.releaseMonth === currentMonth && isRestockMonth))
    .map((drop) => {
      if (drop.status === 'upcoming' && drop.releaseMonth === currentMonth && isRestockMonth) {
        return {
          ...drop,
          status: 'fresh_stock', && (absoluteMonthIndex(thisMonth) - absoluteMonthIndex('2026-12')) % 2 === 0 ? 'fresh_stock' : 'upcoming',
          releaseLabel: currentLabel,
          subtitle: GENERIC_UPCOMING_SUBTITLES.has(drop.subtitle)
            ? 'Fresh Monthly Batch'
            : drop.subtitle,
        };
      }
      return drop;
    });

  const existingTitles = new Set(updated.map((d) => d.title.toLowerCase()));

  const pickTemplateForMonth = (monthKey: string, salt = 0): RotationTemplate => {
    const startIdx = (absoluteMonthIndex(monthKey) + salt) % MONTHLY_RELEASE_ROTATION.length;
    const rotated = [
      ...MONTHLY_RELEASE_ROTATION.slice(startIdx),
      ...MONTHLY_RELEASE_ROTATION.slice(0, startIdx),
    ];
    return rotated.find((item) => !existingTitles.has(item.title.toLowerCase())) ?? rotated[0];
  };

  // Ensure the current month has at least 2 fresh batches loaded automatically.
  let currentMonthFreshCount = updated.filter(
    (d) => d.releaseMonth === currentMonth && d.status === 'fresh_stock',
  ).length;
  let fillSalt = 0;
  while (isRestockMonth && currentMonthFreshCount < 2 && fillSalt < MONTHLY_RELEASE_ROTATION.length) {
    const template = pickTemplateForMonth(currentMonth, fillSalt);
    fillSalt += 1;
    const newId = `${template.baseId}-${currentMonth.replace('-', '')}`;
    if (updated.some((d) => d.id === newId) || existingTitles.has(template.title.toLowerCase())) {
      continue;
    }
    updated.push({
      id: newId,
      title: template.title,
      subtitle: template.subtitle,
      releaseMonth: currentMonth,
      releaseLabel: currentLabel,
      batchCode: createBatchCode(currentMonth, template.codeSuffix),
      status: 'fresh_stock',
      allocation: template.allocation,
      price: template.price,
      notes: template.notes,
      imageUrl: template.imageUrl,
      ...(template.linkedProductHandle
        ? { linkedProductHandle: template.linkedProductHandle }
        : {}),
    });
    existingTitles.add(template.title.toLowerCase());
    currentMonthFreshCount += 1;
  }

  // Always keep upcoming queue populated for the next 2 calendar months.
  const futureMonths = [getMonthKey(now, isRestockMonth ? 2 : 1), getMonthKey(now, isRestockMonth ? 4 : 3)];
  for (const targetMonth of futureMonths) {
    const alreadyScheduled = updated.some(
      (d) => d.status === 'upcoming' && d.releaseMonth === targetMonth,
    );
    if (alreadyScheduled) continue;

    const template = pickTemplateForMonth(targetMonth);
    const newId = `${template.baseId}-${targetMonth.replace('-', '')}`;
    if (updated.some((d) => d.id === newId)) continue;

    updated.push({
      id: newId,
      title: template.title,
      subtitle: 'Upcoming Monthly Drop',
      releaseMonth: targetMonth,
      releaseLabel: formatMonthLabel(targetMonth),
      batchCode: createBatchCode(targetMonth, template.codeSuffix),
      status: 'upcoming',
      allocation: template.allocation,
      price: template.price,
      notes: template.notes,
      imageUrl: template.imageUrl,
      ...(template.linkedProductHandle
        ? { linkedProductHandle: template.linkedProductHandle }
        : {}),
    });
    existingTitles.add(template.title.toLowerCase());
  }

  return updated;
}

export function sortMonthlyDrops(drops: MonthlyDrop[]): MonthlyDrop[] {
  return [...drops].sort((a, b) => {
    const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (rankDiff !== 0) return rankDiff;
    if (a.status === 'fresh_stock') {
      return b.releaseMonth.localeCompare(a.releaseMonth);
    }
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


/** Returns this month's released batch quantity for a product's 50 ml variant. */
export function getMonthlyRestockQuantity(
  productHandle: string,
  size: string,
  now: Date = new Date(),
): number {
  if (size !== '50 ml') return 0;
  return reconcileMonthlyDropsForDate(buildDefaultMonthlyDrops(now), now).reduce(
    (quantity, drop) =>
      drop.status === 'fresh_stock' && drop.linkedProductHandle === productHandle
        ? quantity + drop.allocation
        : quantity,
    0,
  );
}
