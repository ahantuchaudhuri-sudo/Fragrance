export interface CountryDialCode {
  iso: string;
  name: string;
  dial: string;
  flag: string;
}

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
  { iso: 'JP', name: 'Japan', dial: '+81', flag: '🇯🇵' },
  { iso: 'SA', name: 'Saudi Arabia', dial: '+966', flag: '🇸🇦' },
  { iso: 'QA', name: 'Qatar', dial: '+974', flag: '🇶🇦' },
  { iso: 'NP', name: 'Nepal', dial: '+977', flag: '🇳🇵' },
  { iso: 'LK', name: 'Sri Lanka', dial: '+94', flag: '🇱🇰' },
  { iso: 'BD', name: 'Bangladesh', dial: '+880', flag: '🇧🇩' },
];

export const DEFAULT_INDIA_DIAL: CountryDialCode = COUNTRY_DIAL_CODES[0];

export function isLikelyPhoneInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('@')) return false;
  if (/[a-zA-Z]/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 4 || trimmed.startsWith('+');
}

export function detectCountryFromDialPrefix(raw: string): CountryDialCode | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('+')) return null;
  const sorted = [...COUNTRY_DIAL_CODES].sort((a, b) => b.dial.length - a.dial.length);
  return sorted.find((c) => trimmed.startsWith(c.dial)) ?? null;
}

export function applyCountryDialCode(raw: string, country: CountryDialCode): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) {
    const existing = detectCountryFromDialPrefix(trimmed);
    const remainder = existing ? trimmed.slice(existing.dial.length).trim() : trimmed.slice(1).trim();
    return remainder ? `${country.dial} ${remainder}` : country.dial;
  }
  const digits = trimmed.replace(/\D/g, '');
  return digits ? `${country.dial} ${digits}` : country.dial;
}
