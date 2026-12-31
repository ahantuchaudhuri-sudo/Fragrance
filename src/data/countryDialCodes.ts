export interface CountryDialCode {
  iso: string;
  name: string;
  dial: string;
  flag: string;
}

export const MAX_PHONE_DIGITS = 10;

export const COUNTRY_DIAL_CODES: CountryDialCode[] = [
  { iso: 'IN', name: 'India', dial: '+91', flag: '🇮🇳' },
  { iso: 'US', name: 'United States', dial: '+1', flag: '🇺🇸' },
  { iso: 'GB', name: 'United Kingdom', dial: '+44', flag: '🇬🇧' },
  { iso: 'AE', name: 'United Arab Emirates', dial: '+971', flag: '🇦🇪' },
  { iso: 'SG', name: 'Singapore', dial: '+65', flag: '🇸🇬' },
  { iso: 'AU', name: 'Australia', dial: '+61', flag: '🇦🇺' },
  { iso: 'CA', name: 'Canada', dial: '+1', flag: '🇨🇦' },
  { iso: 'DE', name: 'Germany', dial: '+49', flag: '🇩🇪' },
  { iso: 'FR', name: 'France', dial: '+33', flag: '🇫🇷' },
  { iso: 'IT', name: 'Italy', dial: '+39', flag: '🇮🇹' },
  { iso: 'ES', name: 'Spain', dial: '+34', flag: '🇪🇸' },
  { iso: 'NL', name: 'Netherlands', dial: '+31', flag: '🇳🇱' },
  { iso: 'IE', name: 'Ireland', dial: '+353', flag: '🇮🇪' },
  { iso: 'JP', name: 'Japan', dial: '+81', flag: '🇯🇵' },
  { iso: 'SA', name: 'Saudi Arabia', dial: '+966', flag: '🇸🇦' },
  { iso: 'QA', name: 'Qatar', dial: '+974', flag: '🇶🇦' },
  { iso: 'KW', name: 'Kuwait', dial: '+965', flag: '🇰🇼' },
  { iso: 'OM', name: 'Oman', dial: '+968', flag: '🇴🇲' },
  { iso: 'BH', name: 'Bahrain', dial: '+973', flag: '🇧🇭' },
  { iso: 'NP', name: 'Nepal', dial: '+977', flag: '🇳🇵' },
  { iso: 'LK', name: 'Sri Lanka', dial: '+94', flag: '🇱🇰' },
  { iso: 'BD', name: 'Bangladesh', dial: '+880', flag: '🇧🇩' },
];

export const DEFAULT_INDIA_DIAL: CountryDialCode = COUNTRY_DIAL_CODES[0];

const SORTED_BY_DIAL_DESC: CountryDialCode[] = [...COUNTRY_DIAL_CODES].sort(
  (a, b) => b.dial.length - a.dial.length,
);

function isPhoneCharactersOnly(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('@') || /[a-zA-Z]/.test(trimmed)) return false;
  return /^[\d+\s()-]+$/.test(trimmed);
}

export function isLikelyPhoneInput(raw: string): boolean {
  if (!isPhoneCharactersOnly(raw)) return false;
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 3 || trimmed.startsWith('+');
}

export function detectCountryFromDialPrefix(raw: string): CountryDialCode | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('+')) return null;
  return SORTED_BY_DIAL_DESC.find((c) => trimmed.startsWith(c.dial)) ?? null;
}

/**
 * Automatically detects a country both with a leading "+" dial code and
 * without "+" once at least 3 digits are typed.
 *
 * Without "+":
 * - Exact 3-digit dial codes (e.g. 971, 966, 974, 977, 880, 353, 965, 968, 973) match immediately.
 * - 2-digit dial codes that do NOT start with Indian mobile digits 6–9 (e.g. 44, 49, 33, 39, 34, 31)
 *   match immediately, leaving common Indian mobiles (6/7/8/9...) safely on India (+91).
 */
export function detectCountryFromLeadingDigits(raw: string): CountryDialCode | null {
  const trimmed = raw.trim();
  if (!isPhoneCharactersOnly(trimmed)) return null;

  if (trimmed.startsWith('+')) {
    return detectCountryFromDialPrefix(trimmed);
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 3) return null;

  const threeDigitMatch = SORTED_BY_DIAL_DESC.find((c) => {
    const code = c.dial.slice(1);
    return code.length === 3 && digits.startsWith(code);
  });
  if (threeDigitMatch) return threeDigitMatch;

  const twoDigitNonIndianMatch = SORTED_BY_DIAL_DESC.find((c) => {
    const code = c.dial.slice(1);
    return code.length === 2 && !/^[6-9]/.test(code) && digits.startsWith(code);
  });
  return twoDigitNonIndianMatch ?? null;
}

export function extractLocalPhoneDigits(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('+')) {
    const matched = detectCountryFromDialPrefix(trimmed);
    const remainder = matched ? trimmed.slice(matched.dial.length) : trimmed.slice(1);
    return remainder.replace(/\D/g, '');
  }
  return trimmed.replace(/\D/g, '');
}

/**
 * Enforces a strict 10-digit cap on phone subscriber digits so an 11th digit
 * is never accepted, while leaving email addresses completely untouched.
 */
export function clampPhoneContactInput(raw: string): string {
  if (!isPhoneCharactersOnly(raw)) return raw;
  const trimmedStart = raw.trimStart();

  if (trimmedStart.startsWith('+')) {
    const matched = detectCountryFromDialPrefix(trimmedStart);
    if (matched) {
      const prefix = matched.dial;
      const afterPrefix = trimmedStart.slice(prefix.length);
      const localDigits = afterPrefix.replace(/\D/g, '').slice(0, MAX_PHONE_DIGITS);
      if (!localDigits) {
        return afterPrefix.startsWith(' ') ? `${prefix} ` : prefix;
      }
      const hadSpace = afterPrefix.startsWith(' ');
      return hadSpace ? `${prefix} ${localDigits}` : `${prefix}${localDigits}`;
    }
    // User is still typing the "+<code>" prefix; cap total digits safely at 13 (3-digit code + 10-digit number).
    const codeAndDigits = trimmedStart.slice(1).replace(/\D/g, '').slice(0, 3 + MAX_PHONE_DIGITS);
    return `+${codeAndDigits}`;
  }

  return raw.replace(/\D/g, '').slice(0, MAX_PHONE_DIGITS);
}

export function applyCountryDialCode(raw: string, country: CountryDialCode): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) {
    const existing = detectCountryFromDialPrefix(trimmed);
    const remainder = (existing ? trimmed.slice(existing.dial.length) : trimmed.slice(1))
      .replace(/\D/g, '')
      .slice(0, MAX_PHONE_DIGITS);
    return remainder ? `${country.dial} ${remainder}` : country.dial;
  }
  const digits = trimmed.replace(/\D/g, '').slice(0, MAX_PHONE_DIGITS);
  return digits ? `${country.dial} ${digits}` : country.dial;
}

export function validatePhoneNumber(
  rawPhone: string,
  country?: CountryDialCode,
): { ok: true; localDigits: string } | { ok: false; error: string } {
  const trimmed = rawPhone.trim();
  const detected = trimmed.startsWith('+') ? detectCountryFromDialPrefix(trimmed) : null;
  const effectiveCountry = detected ?? country ?? DEFAULT_INDIA_DIAL;
  const localDigits = extractLocalPhoneDigits(trimmed);

  if (localDigits.length > MAX_PHONE_DIGITS) {
    return {
      ok: false,
      error: `Phone number cannot be more than ${MAX_PHONE_DIGITS} digits.`,
    };
  }

  if (effectiveCountry.iso === 'IN') {
    if (localDigits.length !== MAX_PHONE_DIGITS) {
      return {
        ok: false,
        error: 'Enter a 10-digit Indian mobile number (e.g., +91 98765 43210).',
      };
    }
    if (!/^[6-9]/.test(localDigits)) {
      return {
        ok: false,
        error: 'Indian mobile numbers must start with 6, 7, 8, or 9 (e.g., +91 98765 43210).',
      };
    }
    return { ok: true, localDigits };
  }

  // Non-India countries allow domestic/local digits starting with any digit 0–9 (max 10 digits).
  if (localDigits.length < 7 || localDigits.length > MAX_PHONE_DIGITS) {
    return {
      ok: false,
      error: 'Enter a valid mobile phone number (up to 10 digits).',
    };
  }
  if (!/^[0-9]+$/.test(localDigits)) {
    return {
      ok: false,
      error: 'Enter a valid mobile phone number.',
    };
  }
  return { ok: true, localDigits };
}
