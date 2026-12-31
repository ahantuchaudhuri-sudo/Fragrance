export interface ParsedIndianAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
}

export const INDIAN_STATES: readonly string[] = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

/**
 * Authoritative India Post PIN code prefix boundaries per state / union territory.
 * Uses 2-digit or 3-digit prefix tuples [start, end] inclusive.
 */
const STATE_PIN_RANGES: Record<string, Array<[number, number]>> = {
  'Andaman and Nicobar Islands': [[744, 744]],
  'Andhra Pradesh': [[515, 535]],
  'Arunachal Pradesh': [[790, 792]],
  Assam: [[781, 788]],
  Bihar: [[800, 855]],
  Chandigarh: [[160, 160]],
  Chhattisgarh: [[490, 497]],
  'Dadra and Nagar Haveli and Daman and Diu': [
    [362, 362],
    [396, 396],
  ],
  Delhi: [[110, 110]],
  Goa: [[403, 403]],
  Gujarat: [[360, 396]],
  Haryana: [[121, 136]],
  'Himachal Pradesh': [[171, 177]],
  'Jammu and Kashmir': [[180, 194]],
  Jharkhand: [[813, 835]],
  Karnataka: [[560, 591]],
  Kerala: [[670, 695]],
  Ladakh: [[194, 194]],
  Lakshadweep: [[682, 682]],
  'Madhya Pradesh': [[450, 488]],
  Maharashtra: [[400, 445]],
  Manipur: [[795, 795]],
  Meghalaya: [[793, 794]],
  Mizoram: [[796, 796]],
  Nagaland: [[797, 798]],
  Odisha: [[751, 770]],
  Puducherry: [
    [533, 533], // Yanam
    [605, 605], // Puducherry
    [607, 607], // enclaves
    [609, 609], // Karaikal
    [673, 673], // Mahe
  ],
  Punjab: [[140, 160]],
  Rajasthan: [[301, 345]],
  Sikkim: [[737, 737]],
  'Tamil Nadu': [[600, 643]],
  Telangana: [[500, 509]],
  Tripura: [[799, 799]],
  'Uttar Pradesh': [[201, 285]],
  Uttarakhand: [[244, 263]],
  'West Bengal': [[700, 743]],
};

const STATE_ALIASES: Record<string, string> = {
  'nct of delhi': 'Delhi',
  'new delhi': 'Delhi',
  'jammu & kashmir': 'Jammu and Kashmir',
  'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'dadra & nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'dadra and nagar haveli and daman & diu': 'Dadra and Nagar Haveli and Daman and Diu',
  pondicherry: 'Puducherry',
  orissa: 'Odisha',
  uttaranchal: 'Uttarakhand',
  'andaman & nicobar islands': 'Andaman and Nicobar Islands',
};

export function normalizeIndianStateName(raw: string | undefined | null): string {
  const cleaned = (raw ?? '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  if (STATE_ALIASES[lower]) return STATE_ALIASES[lower];
  const exact = INDIAN_STATES.find((s) => s.toLowerCase() === lower);
  return exact ?? '';
}

export function inferStateFromPincode(postalCode: string): string {
  const digits = postalCode.replace(/\D/g, '');
  if (digits.length !== 6) return '';
  const prefix3 = Number(digits.slice(0, 3));
  // Prefer specific union territory enclaves / primary states cleanly
  const priorityOrder: string[] = [
    'Delhi',
    'Chandigarh',
    'Goa',
    'Lakshadweep',
    'Andaman and Nicobar Islands',
    'Sikkim',
    'Tripura',
    'Manipur',
    'Mizoram',
    'Nagaland',
    'Meghalaya',
    'Arunachal Pradesh',
    'Telangana',
    'Andhra Pradesh',
    'Karnataka',
    'Kerala',
    'Tamil Nadu',
    'Maharashtra',
    'Gujarat',
    'Rajasthan',
    'Madhya Pradesh',
    'Chhattisgarh',
    'Uttar Pradesh',
    'Uttarakhand',
    'Bihar',
    'Jharkhand',
    'West Bengal',
    'Odisha',
    'Assam',
    'Punjab',
    'Haryana',
    'Himachal Pradesh',
    'Jammu and Kashmir',
  ];

  for (const state of priorityOrder) {
    const ranges = STATE_PIN_RANGES[state];
    if (ranges?.some(([start, end]) => prefix3 >= start && prefix3 <= end)) {
      return state;
    }
  }
  return '';
}

export function validateIndianPincodeForState(
  rawPostalCode: string,
  rawState: string,
): { ok: true } | { ok: false; error: string } {
  const digits = rawPostalCode.trim();
  if (!/^\d{6}$/.test(digits)) {
    return { ok: false, error: 'Enter a valid 6-digit Indian PIN code.' };
  }
  if (digits.startsWith('0') || digits.startsWith('9')) {
    return { ok: false, error: 'Enter a valid postal code for India.' };
  }

  const normalizedState = normalizeIndianStateName(rawState);
  if (!normalizedState) {
    return { ok: false, error: 'Select a valid Indian state or union territory.' };
  }

  const ranges = STATE_PIN_RANGES[normalizedState];
  if (!ranges) {
    return { ok: true };
  }

  const prefix3 = Number(digits.slice(0, 3));
  const matches = ranges.some(([start, end]) => prefix3 >= start && prefix3 <= end);
  if (!matches) {
    return { ok: false, error: `Enter a valid postal code for ${normalizedState}` };
  }
  return { ok: true };
}
