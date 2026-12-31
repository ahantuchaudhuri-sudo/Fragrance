import { normalizeIndianStateName } from '@/src/data/indiaPincodes';

export const GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';

export const MAPS_QUOTA_EXCEEDED_EVENT = 'gmp-quota-exceeded';

export function emitMapsQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MAPS_QUOTA_EXCEEDED_EVENT));
  }
}

export function isMapsQuotaOrAuthError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === 'object') {
    const rec = err as { status?: unknown; code?: unknown; message?: unknown };
    const status = String(rec.status ?? '');
    const code = Number(rec.code ?? 0);
    if (
      status === 'RESOURCE_EXHAUSTED' ||
      status === 'OVER_QUERY_LIMIT' ||
      code === 429
    ) {
      return true;
    }
  }
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('OverQuotaMapError') ||
    msg.includes('QuotaExceededError') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429')
  );
}

export interface ExtractedGoogleIndianAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
}

function getComponent(
  components: google.maps.places.AddressComponent[] | null | undefined,
  ...types: string[]
): string {
  if (!components) return '';
  for (const type of types) {
    const match = components.find((c) => c.types?.includes(type));
    if (match?.longText) return match.longText.trim();
  }
  return '';
}

export function extractIndianAddressFromPlace(
  place: google.maps.places.Place,
  fallbackLabel = '',
): ExtractedGoogleIndianAddress {
  const components = place.addressComponents ?? [];
  const premise = getComponent(components, 'premise', 'subpremise');
  const streetNumber = getComponent(components, 'street_number');
  const route = getComponent(components, 'route');
  const sublocality2 = getComponent(components, 'sublocality_level_2');
  const sublocality1 = getComponent(
    components,
    'sublocality_level_1',
    'sublocality',
    'neighborhood',
  );
  const city = getComponent(
    components,
    'locality',
    'administrative_area_level_3',
    'administrative_area_level_2',
  );
  const rawState = getComponent(components, 'administrative_area_level_1');
  const postalCode = getComponent(components, 'postal_code').replace(/\D/g, '').slice(0, 6);

  const streetParts = [
    premise,
    [streetNumber, route].filter(Boolean).join(' '),
    sublocality2,
    sublocality1,
  ].filter(Boolean);

  const uniqueStreetParts: string[] = [];
  for (const part of streetParts) {
    if (!uniqueStreetParts.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      uniqueStreetParts.push(part);
    }
  }

  const street =
    uniqueStreetParts.join(', ') ||
    place.formattedAddress?.split(',').slice(0, 2).join(', ').trim() ||
    fallbackLabel;

  return {
    street,
    city,
    state: normalizeIndianStateName(rawState),
    postalCode,
  };
}
