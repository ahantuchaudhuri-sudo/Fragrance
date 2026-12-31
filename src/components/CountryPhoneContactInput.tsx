import { ChevronDown } from 'lucide-react';
import {
  COUNTRY_DIAL_CODES,
  type CountryDialCode,
  isLikelyPhoneInput,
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
          onChange={(e) => onChangeValue(e.target.value)}
          placeholder="Email or mobile phone number"
          className="min-h-[48px] w-full bg-white px-3.5 text-[14px] text-[#111827] placeholder:text-[#6b7280] focus:outline-none"
        />
      </div>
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
