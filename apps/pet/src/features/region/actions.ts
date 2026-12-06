"use server";
import { z } from "zod";
import { logger } from "@lyra/platform/logger";
import { createSupabaseServerClient } from "@lyra/platform/supabase/server";
import { rememberPlace } from "./cookie";
import { findPlace, nearestPlace, searchPlaces, type Place } from "./places";

export type PlaceOption = { suburb: string; postcode: string; state: string };
const option = (p: Place): PlaceOption => ({ suburb: p.suburb, postcode: p.postcode, state: p.state });

/** Suggestions for the suburb box. Read-only and public (guests choose a suburb too). */
export async function searchPlacesAction(query: string): Promise<PlaceOption[]> {
  const q = z.string().max(60).safeParse(query);
  return q.success ? searchPlaces(q.data).map(option) : [];
}

/**
 * Choose your suburb (ADR 0016): a cookie for this device, and the account so
 * it follows you. Only the suburb, postcode and state are kept, never a
 * precise location.
 */
export async function setPlaceAction(postcode: string, suburb: string): Promise<{ ok: boolean }> {
  const p = z.object({ postcode: z.string().regex(/^\d{4}$/), suburb: z.string().min(1).max(80) }).safeParse({ postcode, suburb });
  const place = p.success ? findPlace(p.data.postcode, p.data.suburb) : null;
  if (!place) return { ok: false };
  await save(place);
  return { ok: true };
}

/** "Use my location": the nearest suburb to the phone's reading. The reading itself is not stored or logged. */
export async function locateMeAction(lat: number, lng: number): Promise<{ ok: true; place: PlaceOption } | { ok: false }> {
  const p = z.object({ lat: z.number().min(-45).max(-9), lng: z.number().min(112).max(155) }).safeParse({ lat, lng });
  const place = p.success ? nearestPlace(p.data) : null;
  if (!place) return { ok: false };
  await save(place);
  return { ok: true, place: option(place) };
}

async function save(place: Place) {
  await rememberPlace(place);
  const db = await createSupabaseServerClient();
  const { data } = await db.auth.getClaims();
  if (data?.claims?.sub) {
    const { error } = await db.auth.updateUser({ data: { country: "AU", state: place.state, postcode: place.postcode, suburb: place.suburb } });
    if (error) logger.warn({ code: error.code, status: error.status }, "saving suburb to account failed");
  }
}
