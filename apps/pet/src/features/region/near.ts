import "server-only";
import { distanceKm } from "./distance";
import { locationPoint, type Place } from "./places";

/** Kilometres from the pet owner's suburb to a salon location, or null when either place is unknown. */
export function kmFrom(place: Place | null, salon: { postcode: string | null; locationSuburb: string | null }): number | null {
  if (!place) return null;
  const point = locationPoint(salon.postcode, salon.locationSuburb);
  return point ? distanceKm(place, point) : null;
}

/** The nearest of a salon's locations to the pet owner. */
export function nearestLocationKm(place: Place | null, locations: { postcode: string | null; locationSuburb: string | null }[]): number | null {
  const kms = locations.map((l) => kmFrom(place, l)).filter((k): k is number => k !== null);
  return kms.length ? Math.min(...kms) : null;
}
