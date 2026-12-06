# ADR 0014: Guests can look around before signing up

- Status: accepted
- Date: 2026-12-05
- Decision owner: product owner (asked for new users to explore the menu and pages first, and to see a sign-up prompt only when they try to do something important)

## Context

The Android app (ADR 0013) opens `/home`. Until now every pet owner page sat behind sign-in, so a new user's first screen was a login form, before they had seen anything the app does. The salon directory and salon pages were already readable without an account (`marketplace_listings` and `marketplace_listing` are granted to `anon`), and the public booking page (`/book/<salon>`) already worked without one.

## Decision

1. **Guest pages.** A signed-out visitor can open the pet owner menu: Home (`/me`), Book, Bookings, Salons (and each salon's page), Messages and Rewards (`isGuestRoute` in `lib/routes.ts`). A signed-out `/home` goes to `/me` instead of the login page.
2. **Real data where it's public; explanations where it's personal.** Salons and their services, prices and hours are the real listings. Pages that hold someone's own data (bookings, messages, rewards, booking a groom) show what the page is for, one made-up example clearly badged "Example", and a "Create a free account" button.
3. **Ask at the point of action.** Adding a pet, requesting a groom, messaging a salon and saving a favourite look the same for a guest, but open a sign-up prompt (a native `<dialog>`: create an account, sign in, or keep looking around). Sign-up and sign-in carry `next`, so after confirming their email the guest lands back where they were (for example `/me/book?salon=<slug>`).
4. **Everything else stays private.** Account, notifications, pet profiles, request details, conversations, grooming records and the whole salon staff area (`/b/...`) still redirect to sign-in. Nothing changes in the database: guest pages call no personal queries, and row-level security is unchanged.

## Consequences

- New users see the app before giving an email address; Play reviewers can look around without a test login (one is still useful to try booking).
- Each guest page has a guest version to keep in step with the signed-in page when either changes.
- The no-account booking page (`/book/<salon>`) is unchanged, so salons' existing links keep working.
