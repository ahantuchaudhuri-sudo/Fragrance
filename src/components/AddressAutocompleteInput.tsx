import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Search } from 'lucide-react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { normalizeIndianStateName, type ParsedIndianAddress } from '@/src/data/indiaPincodes';
import {
  GOOGLE_MAPS_API_KEY,
  MAPS_QUOTA_EXCEEDED_EVENT,
  emitMapsQuotaExceeded,
  extractIndianAddressFromPlace,
  isMapsQuotaOrAuthError,
} from '@/src/utils/googleMaps';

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
  source: 'google' | 'fallback';
  googleSuggestion?: google.maps.places.AutocompleteSuggestion;
}

function AddressAutocompleteCore({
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
  placesLib,
  mapsBlocked,
}: AddressAutocompleteInputProps & {
  placesLib: google.maps.PlacesLibrary | null;
  mapsBlocked: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchItem[]>([]);
  const [searchError, setSearchError] = useState('');
  const [sourceUsed, setSourceUsed] = useState<'google' | 'fallback'>('fallback');
  const [googleFailedForSession, setGoogleFailedForSession] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const lastFetchedQueryRef = useRef<string>('');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const onSelectRef = useRef(onSelectAddress);
  onSelectRef.current = onSelectAddress;

  const canUseGoogle = Boolean(placesLib && !mapsBlocked && !googleFailedForSession);

  const resetGoogleSession = useCallback(() => {
    sessionTokenRef.current = null;
  }, []);

  const runFallbackSearch = useCallback(async (query: string) => {
    const res = await fetch(`/api/address/search?q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('Search failed');
    const data = (await res.json()) as { suggestions?: Omit<SearchItem, 'source'>[] };
    const list: SearchItem[] = (data.suggestions ?? []).map((item) => ({
      ...item,
      source: 'fallback',
    }));
    setSuggestions(list);
    setSourceUsed('fallback');
    setOpen(true);
    if (list.length === 0) {
      setSearchError('No matching Indian address found. You can enter your address manually.');
    }
  }, []);

  const runSearch = useCallback(
    async (rawQuery: string, force = false) => {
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
        if (canUseGoogle && placesLib) {
          try {
            const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
            if (!sessionTokenRef.current) {
              sessionTokenRef.current = new AutocompleteSessionToken();
            }
            const response = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
              input: query,
              sessionToken: sessionTokenRef.current,
              includedRegionCodes: ['in'],
              language: 'en',
              region: 'IN',
            });
            const mapped: SearchItem[] = (response.suggestions ?? [])
              .filter((s) => Boolean(s.placePrediction))
              .slice(0, 6)
              .map((s, idx) => {
                const pred = s.placePrediction!;
                return {
                  id: pred.placeId || `g-${idx}-${pred.text.text}`,
                  label: pred.text.text,
                  street: pred.mainText?.text || pred.text.text,
                  city: '',
                  state: '',
                  postalCode: '',
                  source: 'google',
                  googleSuggestion: s,
                };
              });
            if (mapped.length > 0) {
              setSuggestions(mapped);
              setSourceUsed('google');
              setOpen(true);
              return;
            }
          } catch (err: unknown) {
            if (isMapsQuotaOrAuthError(err)) {
              emitMapsQuotaExceeded();
            }
            // Do not auto-retry failed Google Places calls; fall back cleanly.
            setGoogleFailedForSession(true);
            resetGoogleSession();
            console.error('Google Places autocomplete unavailable, using fallback:', err);
          }
        }

        await runFallbackSearch(query);
      } catch {
        setSearchError('Unable to fetch suggestions right now. You can enter your address manually.');
        setSuggestions([]);
        setOpen(true);
      } finally {
        setLoading(false);
      }
    },
    [canUseGoogle, placesLib, resetGoogleSession, runFallbackSearch],
  );

  useEffect(() => {
    const trimmed = value.trim();
    if (!trimmed) {
      setSuggestions([]);
      setSearchError('');
      setOpen(false);
      lastFetchedQueryRef.current = '';
      resetGoogleSession();
      return;
    }
    if (!open) return;

    const timer = window.setTimeout(() => {
      void runSearch(trimmed, false);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [open, resetGoogleSession, runSearch, value]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const handleChoose = async (item: SearchItem) => {
    setOpen(false);

    if (item.source === 'google' && item.googleSuggestion?.placePrediction) {
      setLoading(true);
      try {
        const place = item.googleSuggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['addressComponents', 'formattedAddress'],
        });
        const extracted = extractIndianAddressFromPlace(place, item.label);
        lastFetchedQueryRef.current = extracted.street || item.label;
        onSelectRef.current({
          street: extracted.street,
          city: extracted.city,
          state: extracted.state,
          postalCode: extracted.postalCode,
        });
        resetGoogleSession();
        return;
      } catch (err: unknown) {
        if (isMapsQuotaOrAuthError(err)) {
          emitMapsQuotaExceeded();
        }
        setGoogleFailedForSession(true);
        resetGoogleSession();
        console.error('Google Places detail fetch halted:', err);
      } finally {
        setLoading(false);
      }
    }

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
                    onClick={() => void handleChoose(item)}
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
              {sourceUsed === 'google' ? 'Powered by Google' : 'Pan-India Address & PIN Lookup'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function GooglePlacesAddressAutocomplete(props: AddressAutocompleteInputProps) {
  const placesLib = useMapsLibrary('places');
  const [mapsBlocked, setMapsBlocked] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapsBlocked(true);
    window.addEventListener(MAPS_QUOTA_EXCEEDED_EVENT, onQuota);
    return () => window.removeEventListener(MAPS_QUOTA_EXCEEDED_EVENT, onQuota);
  }, []);

  return (
    <AddressAutocompleteCore
      {...props}
      placesLib={placesLib}
      mapsBlocked={mapsBlocked}
    />
  );
}

export default function AddressAutocompleteInput(props: AddressAutocompleteInputProps) {
  if (!GOOGLE_MAPS_API_KEY) {
    return <AddressAutocompleteCore {...props} placesLib={null} mapsBlocked={true} />;
  }
  return <GooglePlacesAddressAutocomplete {...props} />;
}
