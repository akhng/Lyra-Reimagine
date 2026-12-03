# To pick up after the Android and iOS apps are ready

Saved on 3 December 2026 at the product owner's request.

## Vercel (Production environment variables)
- [ ] `PLATFORM_LEGAL_NAME`, e.g. `Generation Nova` (the registered business name of the sole trader ABN). Shown on the terms, the Privacy Policy and tax invoices.
- [ ] `PLATFORM_ABN`: the sole trader ABN (GST registered).
- [ ] `PLATFORM_CONTACT_EMAIL`: the privacy and support address shown on the legal pages.

Until these are set, the legal pages show highlighted placeholders and the Payments page doesn't show tax invoices.

## Ask the accountant
- [ ] Does "Lyra Pet" need registering as a business name (ASIC), or is using it as a product name of Generation Nova enough?
- [ ] Do the ATO's Sharing Economy Reporting Regime rules apply to Lyra Pet? Since 1 July 2024, many platforms that take payments for services report sellers and payments twice a year (by 31 January and 31 July). If they apply, the app needs to collect extra salon details and produce the report.

## App store listings
- [ ] Google Play → App content → Data safety → "Delete account URL": `https://<your domain>/delete-account` (ADR 0009).
- [ ] App Store Connect review notes: account deletion is under **Account → Delete your account** (`/me/account`).
