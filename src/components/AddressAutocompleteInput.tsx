import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Search } from 'lucide-react';
import { normalizeIndianStateName, type ParsedIndianAddress } from '@/src/data/indiaPincodes';

interface AddressAutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectAddress: (parsed: ParsedIndianAddress) => void;
  placeholder?: string;
  required?: boolean;
  inputClassName: string;
  ariaLabel?: string;
  insetLabel?: string;
  inputId?: string;
  iconButtonClassName?: string;
  dropdownClassName?: string;
}

interface SearchItem {
  id: string;
  label: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
}

export default function AddressAutocompleteInput({
  value,
  onChange,
  onSelectAddress,
  placeholder = 'Search street, area, city, or 6-digit PIN across India',
  required = false,
  inputClassName,
  ariaLabel = 'Address',
  insetLabel,
  inputId,
  iconButtonClassName,
  dropdownClassName,
}: AddressAutocompleteInputProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchItem[]>([]);
  const [searchError, setSearchError] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const lastFetchedQueryRef = useRef<string>('');
  const onSelectRef = useRef(onSelectAddress);
  onSelectRef.current = onSelectAddress;

  const runSearch = useCallback(async (rawQuery: string, force = false) => {
    const query = rawQuery.trim();
    if (!query) {
      setSuggestions([]);
      setSearchError('');
      setOpen(false);
      return;
    }

    if (!force && query.length < 3 && !/^\d{6}$/.test(query)) {
      return;
    }

    if (!force && lastFetchedQueryRef.current === query) {
      return;
    }

    lastFetchedQueryRef.current = query;
    setLoading(true);
    setSearchError('');

    try {
      const res = await fetch(`/api/address/search?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error('Search failed');
      const data = (await res.json()) as { suggestions?: SearchItem[] };
      const list = data.suggestions ?? [];
      setSuggestions(list);
      setOpen(true);
      if (list.length === 0) {
        setSearchError('No matching Indian address found. You can enter your address manually.');
      }
    } catch {
      setSearchError('Unable to fetch suggestions right now. You can enter your address manually.');
      setSuggestions([]);
      setOpen(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const trimmed = value.trim();
    if (!trimmed) {
      setSuggestions([]);
      setSearchError('');
      setOpen(false);
      lastFetchedQueryRef.current = '';
      return;
    }
    if (!open) return;

    const timer = window.setTimeout(() => {
      void runSearch(trimmed, false);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [open, runSearch, value]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const handleChoose = (item: SearchItem) => {
    setOpen(false);
    lastFetchedQueryRef.current = item.street || item.label;
    onSelectRef.current({
      street: item.street || item.label,
      city: item.city,
      state: normalizeIndianStateName(item.state),
      postalCode: item.postalCode,
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        {insetLabel && (
          <label
            htmlFor={inputId}
            className="pointer-events-none absolute top-2 left-3.5 z-10 text-[11px] leading-none font-normal text-[#6b7280]"
          >
            {insetLabel}
          </label>
        )}
        <input
          id={inputId}
          type="text"
          required={required}
          value={value}
          aria-label={ariaLabel}
          autoComplete="off"
          onFocus={() => {
            if (value.trim()) setOpen(true);
          }}
          onChange={(e) => {
            const next = e.target.value;
            onChange(next);
            if (next.trim().length > 0) {
              setOpen(true);
            }
          }}
          placeholder={placeholder}
          className={`${inputClassName} pr-11`}
        />
        <button
          type="button"
          onClick={() => void runSearch(value, true)}
          aria-label="Search India addresses"
          title="Search India addresses"
          className={
            iconButtonClassName ??
            'absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-[#4b5563] transition-colors hover:text-[#111827]'
          }
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#4b5563]" />
          ) : (
            <Search className="h-4 w-4 text-[#4b5563]" strokeWidth={1.75} />
          )}
        </button>
      </div>

      {open && (suggestions.length > 0 || searchError) && (
        <div
          role="listbox"
          className={
            dropdownClassName ??
            'absolute right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-lg border border-black/10 bg-white text-[#111827] shadow-2xl'
          }
        >
          {suggestions.length > 0 && (
            <ul className="divide-y divide-stone-100">
              {suggestions.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleChoose(item)}
                    className="flex w-full items-start gap-2.5 px-4 py-3 text-left text-xs leading-snug text-[#111827] transition-colors hover:bg-stone-100"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6b7280]" />
                    <span className="font-normal">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {searchError && <p className="px-4 py-3 text-xs text-[#4b5563]">{searchError}</p>}

          {suggestions.length > 0 && (
            <p className="border-t border-stone-100 px-4 py-1.5 text-right text-[10px] text-[#9ca3af]">
              Pan-India Address &amp; PIN Lookup
            </p>
          )}
        </div>
      )}
    </div>
  );
}
