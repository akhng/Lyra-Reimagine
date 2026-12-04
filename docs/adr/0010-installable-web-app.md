# ADR 0010: Installable web app (PWA basics) and app-link files

- Status: accepted
- Date: 2026-12-03
- Decision owner: product owner (asked for the PWA basics before the Android and iOS apps)

## Context

The plan for the stores:
- **Android:** a Trusted Web Activity (TWA), a thin Play Store app that shows the website full screen.
- **iOS:** a Capacitor shell.

Both need a web app manifest and icons. The TWA also needs `/.well-known/assetlinks.json`, so Chrome trusts the app to hide the browser bar. iOS universal links need `/.well-known/apple-app-site-association`. Without an offline fallback, an installed app shows the browser's own error page when there's no connection.

## Decision

1. **Manifest** at `/manifest.webmanifest` (`app/manifest.ts`):
   - name "Lyra Pet", `start_url` `/home` (the signed-in landing page, which sends signed-out people to sign in), standalone display;
   - brand colours from `lib/brand.ts`, which mirrors the CSS tokens because manifests can't read CSS variables;
   - shortcuts to *Book a groom* and *My bookings*.
2. **Icons** made from the existing Coco badge (no new artwork):
   - `public/icons/icon-192.png` and `icon-512.png` (rounded badge);
   - `maskable-512.png` (full bleed, Coco inside the safe zone);
   - `app/apple-icon.png` (180 px) and `app/icon.png` (favicon), which Next.js links automatically.
3. **A minimal service worker** (`public/sw.js`, registered in production by `components/ServiceWorker.tsx`):
   - when a page navigation fails because the device is offline, it shows the self-contained `public/offline.html`;
   - it precaches only that page and one icon. **No pages, API responses or personal data are cached**, because Lyra Pet shows customer and pet details, and devices are shared.
   - `/sw.js` is served `no-cache`, so updates reach installed apps.
4. **App-link files** from environment variables, so nothing app-specific is hard-coded:
   - `ANDROID_APP_PACKAGE` + `ANDROID_APP_SHA256` (comma-separated fingerprints from Play Console → App integrity; include the upload key and Play App Signing key) → `assetlinks.json`, with `handle_all_urls` and `get_login_creds`;
   - `IOS_APP_ID` (`TEAMID.bundle.id`) → `apple-app-site-association`, for the customer paths (`/me/*`, `/book/*`, sign-in);
   - both return empty documents until set, and the values are validated at boot.
5. **iPhone home screen:** `appleWebApp` metadata makes "Add to Home Screen" open full screen with the Lyra Pet name.

## Consequences

- The site can be installed from Chrome and Safari today, and Bubblewrap (TWA) and Capacitor can be pointed at it.
- Offline, people see a friendly page instead of a browser error. Nothing they've viewed is readable offline, by design.
- Follow-ups:
  - Push notifications (needs a push service: web push on Android/desktop, APNs through Capacitor on iOS).
  - The Android and iOS projects themselves, and setting the environment variables once they exist. (Android: ADR 0013.)
