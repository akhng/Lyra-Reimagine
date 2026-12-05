# ADR 0013: Android app as a Trusted Web Activity

- Status: accepted
- Date: 2026-12-04
- Decision owner: product owner (has a Google Play developer account; chose `pet.lyra-life.com.au` and `au.com.lyralife.pet`)

## Context

ADR 0010 made the site installable and published `/.well-known/assetlinks.json` from environment variables, ready for a Play Store app. The production address is `https://pet.lyra-life.com.au`; `lyra-life.com.au` itself is kept free for the wider Lyra brand. The package name is permanent once uploaded, so it follows the domain (reversed; package names can't contain hyphens).

## Decision

1. **A Trusted Web Activity in `apps/android`**, generated with Google's Bubblewrap (`@bubblewrap/core` 1.28.1) from the same name, colours, icons and shortcuts as `app/manifest.ts`:
   - package `au.com.lyralife.pet`, host `pet.lyra-life.com.au`, start `/home`;
   - status and navigation bars in the brand background, the Coco badge for the launcher, adaptive and splash icons;
   - **notification delegation** on, so web push from the site (a later step) shows as the app's own notifications;
   - fallback to a Custom Tab where Chrome's TWA support is missing.
   `twa-manifest.json` is kept, so the Bubblewrap CLI can regenerate the project.
2. **No native features or app-only code.** The app is the website, so everything (including account deletion and payments) behaves the same, and most updates need no new upload.
3. **Built by GitHub Actions** (`.github/workflows/android.yml`):
   - any push touching the app: an unsigned build;
   - manual runs: a signed `.aab` using the upload key from repository secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`). The key is never in the repository; the version code is the run number, so it always increases.
4. **Play App Signing**: Google holds the app signing key; we keep only the upload key. Both fingerprints go into `ANDROID_APP_SHA256`.

## Consequences

- The product owner makes the upload key, adds two GitHub secrets, runs the workflow and uploads to Play Console (steps in `apps/android/README.md`).
- Until `ANDROID_APP_PACKAGE` and `ANDROID_APP_SHA256` are set in Vercel, the app shows a browser address bar.
- The Android SDK can't be downloaded in the cloud session where this was built, so CI is the build check.
- Follow-ups: web push notifications; the iOS app (Capacitor, needs an Apple Developer account).

## Update (2026-12-05): which fingerprints

On the first internal release the APK Play delivered was signed with a certificate (`CC:B9…`) that Play Console did not show as the app signing key, so Chrome kept the browser bar until it was added. `ANDROID_APP_SHA256` now lists every Play Console signing fingerprint (classic, post-quantum, upload) plus the certificate read from the Play-signed APK with `apps/android/tools/apk-certificates.ps1`. `assetlinks.json` and `apple-app-site-association` are cached for 5 minutes instead of an hour, so a fingerprint change takes effect quickly.
