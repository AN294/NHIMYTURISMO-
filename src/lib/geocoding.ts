export function isValidAngolaCoordinates(lat?: number | null, lng?: number | null): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat === 0 && lng === 0) return false;
  // Angola bounding box with generous coastal/island margin
  return lat >= -18.6 && lat <= -4.1 && lng >= 11.2 && lng <= 24.5;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistanceLabel(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '--';
  if (km < 1) {
    return `${Math.max(10, Math.round(km * 1000))} m`;
  }
  return `${km.toFixed(1)} km`;
}

export function estimateTravelMinutes(km: number, mode: 'DRIVING' | 'WALKING' = 'DRIVING'): number {
  if (!Number.isFinite(km) || km <= 0) return 0;
  // Road factor 1.25x over straight-line Haversine in Angola corridors
  const roadKm = km * 1.25;
  const speedKmh = mode === 'WALKING' ? 4.8 : roadKm > 80 ? 68 : 42;
  return Math.max(2, Math.round((roadKm / speedKmh) * 60));
}

export function formatEtaLabel(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '--';
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = Math.round(minutes % 60);
  return rem > 0 ? `${hrs}h ${rem}min` : `${hrs}h`;
}

export function computeBearingDegrees(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function bearingToCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(((deg % 360) / 45)) % 8];
}

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  formattedAddress: string;
  granularity: string;
  placeId: string;
}

export async function geocodeAddressInAngola(addressQuery: string): Promise<GeocodeResult> {
  const clean = addressQuery.trim();
  if (!clean) {
    throw new Error('GEOCODE_EMPTY_ADDRESS');
  }

  const res = await fetch(`/api/geocode?address=${encodeURIComponent(clean)}`);
  const payload = await res.json().catch(() => ({}));

  if (res.status === 429 || payload?.quotaExceeded) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    throw new Error(payload?.error || 'GEOCODE_QUOTA_EXCEEDED');
  }

  if (!res.ok) {
    throw new Error(payload?.error || 'GEOCODE_FAILED');
  }

  return {
    latitude: Number(payload.latitude),
    longitude: Number(payload.longitude),
    formattedAddress: String(payload.formattedAddress || clean),
    granularity: String(payload.granularity || 'APPROXIMATE'),
    placeId: String(payload.placeId || ''),
  };
}
