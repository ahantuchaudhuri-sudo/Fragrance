import { ChevronDown } from 'lucide-react';
import {
  COUNTRY_DIAL_CODES,
  MAX_PHONE_DIGITS,
  clampPhoneContactInput,
  detectCountryFromLeadingDigits,
  extractLocalPhoneDigits,
  isLikelyPhoneInput,
  type CountryDialCode,
} from '@/src/data/countryDialCodes';

interface CountryPhoneContactInputProps {
  value: string;
  selectedCountry: CountryDialCode;
  onChangeValue: (next: string) => void;
  onSelectCountry: (country: CountryDialCode) => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
}

export default function CountryPhoneContactInput({
  value,
  selectedCountry,
  onChangeValue,
  onSelectCountry,
  onOpenPrivacy,
  onOpenTerms,
}: CountryPhoneContactInputProps) {
  const showDialPicker = isLikelyPhoneInput(value);
  const localDigits = showDialPicker ? extractLocalPhoneDigits(value) : '';
  const showIndiaPrefixWarning =
    showDialPicker &&
    selectedCountry.iso === 'IN' &&
    localDigits.length > 0 &&
    !/^[6-9]/.test(localDigits);

  return (
    <div>
      <div className="flex overflow-hidden rounded-lg bg-white ring-1 ring-black/10 focus-within:ring-2 focus-within:ring-white/80">
        {showDialPicker && (
          <div className="relative flex shrink-0 items-center border-r border-stone-200 bg-stone-50">
            <select
              aria-label="Country dial code"
              value={selectedCountry.iso}
              onChange={(e) => {
                const match = COUNTRY_DIAL_CODES.find((c) => c.iso === e.target.value);
                if (match) onSelectCountry(match);
              }}
              className="h-full appearance-none bg-transparent py-3 pr-7 pl-3 text-[13px] font-medium text-[#111827] focus:outline-none"
            >
              {COUNTRY_DIAL_CODES.map((c) => (
                <option key={c.iso} value={c.iso}>
                  {c.flag} {c.dial}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#4b5563]" />
          </div>
        )}
        <input
          type="text"
          value={value}
          required
          aria-label="Email or mobile phone number"
          onChange={(e) => {
            const clamped = clampPhoneContactInput(e.target.value);
            const detected = detectCountryFromLeadingDigits(clamped);
            if (detected && detected.iso !== selectedCountry.iso) {
              onSelectCountry(detected);
            }
            onChangeValue(clamped);
          }}
          placeholder="Email or mobile phone number"
          className="min-h-[48px] w-full bg-white px-3.5 text-[14px] text-[#111827] placeholder:text-[#6b7280] focus:outline-none"
        />
        {showDialPicker && (
          <span
            aria-hidden="true"
            className="flex shrink-0 items-center pr-3 text-[11px] font-medium text-[#6b7280] tabular-nums"
          >
            {localDigits.length}/{MAX_PHONE_DIGITS}
          </span>
        )}
      </div>

      {showIndiaPrefixWarning && (
        <p role="alert" className="mt-1.5 text-[12px] font-medium text-amber-200">
          Indian mobile numbers must start with 6, 7, 8, or 9 (10 digits, e.g., +91 98765 43210).
        </p>
      )}

      <p className="mt-2 text-[11.5px] leading-relaxed text-white/65">
        Order receipts and dispatch updates are sent here. View our{' '}
        <button type="button" onClick={onOpenPrivacy} className="underline hover:text-white">
          Privacy policy
        </button>{' '}
        and{' '}
        <button type="button" onClick={onOpenTerms} className="underline hover:text-white">
          Terms
        </button>
        .
      </p>
    </div>
  );
}
