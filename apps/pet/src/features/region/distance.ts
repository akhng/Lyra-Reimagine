/**
 * How far a salon is from a pet owner (ADR 0016). Pure: postcode points in,
 * kilometres out. Distances are straight-line between postcode areas, so the
 * app says "about" and rounds.
 */
export type Point = { lat: number; lng: number };

/** Beyond this, a salon is "far": flagged on the list and confirmed before booking. */
export const FAR_KM = 10;

export function distanceKm(a: Point, b: Point): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Rounded for people: under 1 km reads as 1, then whole kilometres. */
export const roundKm = (km: number) => Math.max(1, Math.round(km));

export const isFar = (km: number | null) => km !== null && km > FAR_KM;

/** Nearest first; salons with no known distance keep their order at the end. */
export function nearestFirst<T extends { km: number | null }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
}
