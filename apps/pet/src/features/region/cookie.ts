import "server-only";
import { cookies } from "next/headers";
import { findPlace, type Place } from "./places";

const ONE_YEAR = 60 * 60 * 24 * 365;
export const PLACE_COOKIE = "lyra_place";

/** The pet owner's suburb on this device ("3121|Richmond"), or null if they haven't said. */
export async function myPlace(): Promise<Place | null> {
  const v = (await cookies()).get(PLACE_COOKIE)?.value;
  const [postcode = "", suburb = ""] = (v ?? "").split("|");
  return postcode && suburb ? findPlace(postcode, suburb) : null;
}

/** Remember a suburb on this device. Not a server action: callers pass a place from the list. */
export async function rememberPlace(place: Place) {
  (await cookies()).set(PLACE_COOKIE, `${place.postcode}|${place.suburb}`, { path: "/", maxAge: ONE_YEAR, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
}
