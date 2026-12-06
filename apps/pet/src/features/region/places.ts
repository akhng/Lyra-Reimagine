import "server-only";
import data from "./au-places.json";
import type { Point } from "./distance";
import { isAuState, type AuState } from "./states";

/**
 * Australian suburbs and postcodes with a rough point each (ADR 0016), from
 * GeoNames (CC BY 4.0, credited where distances are shown). Server only: the
 * file is about 800 KB.
 */
export type Place = { suburb: string; postcode: string; state: AuState } & Point;

const PLACES: Place[] = (data as [string, string, string, number, number][]).flatMap(([suburb, postcode, state, lat, lng]) => (isAuState(state) ? [{ suburb, postcode, state, lat, lng }] : []));

/** A place by suburb and postcode (the pair people choose), case-insensitive. */
export function findPlace(postcode: string, suburb: string): Place | null {
  const s = suburb.trim().toLowerCase();
  return PLACES.find((p) => p.postcode === postcode && p.suburb.toLowerCase() === s) ?? null;
}

/** The middle of a postcode's suburbs, for a salon whose suburb isn't matched exactly. */
export function postcodePoint(postcode: string): Point | null {
  const ps = PLACES.filter((p) => p.postcode === postcode);
  if (!ps.length) return null;
  return { lat: ps.reduce((n, p) => n + p.lat, 0) / ps.length, lng: ps.reduce((n, p) => n + p.lng, 0) / ps.length };
}

/** Where a salon location is: its suburb in its postcode, else the postcode as a whole. */
export function locationPoint(postcode: string | null | undefined, suburb: string | null | undefined): Point | null {
  if (!postcode) return null;
  return (suburb ? findPlace(postcode, suburb) : null) ?? postcodePoint(postcode);
}

/** Suggestions as someone types a suburb or postcode: postcode prefix, or suburb prefix then suburb words. */
export function searchPlaces(query: string, limit = 8): Place[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  if (/^\d+$/.test(q)) return PLACES.filter((p) => p.postcode.startsWith(q)).sort((a, b) => a.postcode.localeCompare(b.postcode)).slice(0, limit);
  const starts = PLACES.filter((p) => p.suburb.toLowerCase().startsWith(q));
  const words = starts.length >= limit ? [] : PLACES.filter((p) => !p.suburb.toLowerCase().startsWith(q) && p.suburb.toLowerCase().includes(` ${q}`));
  return [...starts, ...words].slice(0, limit);
}

/** The nearest suburb to a point (from "use my location"); the point itself is never stored. */
export function nearestPlace(point: Point): Place | null {
  let best: Place | null = null;
  let bestD = Infinity;
  for (const p of PLACES) {
    const d = (p.lat - point.lat) ** 2 + ((p.lng - point.lng) * Math.cos((point.lat * Math.PI) / 180)) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  // Farther than ~50 km from any Australian suburb (overseas, or a bad reading): no match.
  return bestD < 0.2 ? best : null;
}
