# ADR 0016: Salons near you, by suburb and postcode

- Status: accepted
- Date: 2026-12-06
- Decision owner: product owner (wants pet owners to choose groomers near them; set 10 km as "far", with a warning that still allows booking)

## Context

Pet owners should pick a groomer they can easily drive to for drop-off and pick-up. We don't know where a pet owner is when they sign up, and asking at sign-up adds friction for people who only want to look around. A country and state selector was considered first, but state borders are a poor proxy for "near": Albury and Wodonga are minutes apart across a border, while Mildura and Melbourne are in the same state and 550 km apart.

## Decision

1. **Ask when it matters, not at sign-up.** The first time a pet owner views the salon list or chooses a salon to book, a "Where are you?" card asks for a suburb or postcode, with suggestions as they type and a "Use my location" button. Until they answer, salons are listed as before.
2. **Store the suburb only.** The choice is kept in an httpOnly `lyra_place` cookie (postcode and suburb, one year) and, for signed-in people, in `user_metadata` (`country`, `state`, `postcode`, `suburb`). It is recorded at sign-up if chosen while browsing as a guest and restored at sign-in, so it follows the person to new devices. "Use my location" sends the device's coordinates once to find the nearest suburb (within about 50 km, inside Australia); the coordinates are not stored.
3. **Distance from postcodes.** Suburbs and postcodes come from the free GeoNames postal code data for Australia (CC BY 4.0), built into `src/features/region/au-places.json` by `scripts/build-au-places.py` (about 18,500 places, coordinates rounded to about 100 m). Distance is the straight-line (haversine) distance between the customer's suburb and the salon's location, rounded to whole kilometres, and labelled approximate with the GeoNames credit wherever distances show.
4. **Nearest first; far is flagged.** When the place is known, the salon list and the booking salon step are sorted nearest first and show "About X km away". A salon more than 10 km away (`FAR_KM`) shows a red "Far from you" badge, a warning on its page, and a confirmation step before booking ("Book with a salon about X km away?"), with a link back to choose a nearer salon. Confirming continues to the booking with a reminder of the distance. Booking a far salon is allowed.
5. **Salons need a postcode to be listed.** Turning on a marketplace listing requires at least one active location with a postcode. Salons already listed without one stay listed and simply show no distance.
6. **Privacy Policy.** Updated (in English, per ADR 0015) to say we collect suburb, postcode and state, that device location is only used to find the suburb and isn't stored, and that a preference cookie remembers it.

## Consequences

- No paid geocoding service and no network call at request time: lookups are in memory on the server.
- Straight-line distance understates travel across rivers and bays; the copy says "about" and the threshold is generous.
- The public booking page (`/book/[slug]`), reached from a salon's own link, doesn't ask for a location or warn; the customer already chose that salon.
- Only Australia is supported; the country is fixed to `AU`.
