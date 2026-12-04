# To pick up after the Android and iOS apps are ready

Saved on 3 December 2026 at the product owner's request.

## Vercel (Production environment variables)
- [ ] `PLATFORM_LEGAL_NAME`, e.g. `Generation Nova` (the registered business name of the sole trader ABN). Shown on the terms, the Privacy Policy and tax invoices.
- [ ] `PLATFORM_ABN`: the sole trader ABN (GST registered).
- [ ] `PLATFORM_CONTACT_EMAIL`: the privacy and support address shown on the legal pages.

Until these are set, the legal pages show highlighted placeholders and the Payments page doesn't show tax invoices.

### Mobile app identities (ADR 0010)
- [ ] `ANDROID_APP_PACKAGE`: `au.com.lyralife.pet` (ADR 0013; steps in `apps/android/README.md`).
- [ ] `ANDROID_APP_SHA256`: SHA-256 fingerprints from Play Console → App integrity, comma-separated (the Play App Signing key and the upload key).
- [ ] `IOS_APP_ID`: `TEAMID.bundle.id` from your Apple Developer account.

Then check `https://pet.lyra-life.com.au/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` show the values.

## Ask the accountant
- [ ] Does "Lyra Pet" need registering as a business name (ASIC), or is using it as a product name of Generation Nova enough?
- [ ] Do the ATO's Sharing Economy Reporting Regime rules apply to Lyra Pet? Since 1 July 2024, many platforms that take payments for services report sellers and payments twice a year (by 31 January and 31 July). If they apply, the app needs to collect extra salon details and produce the report.

## App store listings
- [ ] Google Play → App content → Data safety → "Delete account URL": `https://pet.lyra-life.com.au/delete-account` (ADR 0009).
- [ ] App Store Connect review notes: account deletion is under **Account → Delete your account** (`/me/account`).
