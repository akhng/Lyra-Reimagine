# ADR 0015: Five languages, with legal documents in English

- Status: accepted
- Date: 2026-12-06
- Decision owner: product owner (chose English, Simplified Chinese, Vietnamese, Japanese and Korean for Australia's largest language communities, and asked that legal references and terms and conditions stay in English)

## Context

Lyra Pet was English only. Many pet owners in Australian cities speak Mandarin, Vietnamese, Japanese or Korean at home and are more comfortable reading the app in that language. The sister product Lyra Life OS already uses `next-intl`.

## Decision

1. **Languages.** English (`en`, shown as en-AU), Simplified Chinese (`zh-Hans`), Vietnamese (`vi`), Japanese (`ja`) and Korean (`ko`). English stays the default and the fallback.
2. **No language in the URL.** The language comes from the `lyra_locale` cookie, then the browser's `Accept-Language` (Traditional Chinese, `zh-TW`/`zh-HK`/`zh-Hant`, is not matched to Simplified), then English. Links, salons' booking links and the Android app's start URL keep working unchanged. Pages read the cookie, so they render per request.
3. **Choosing a language.** A language picker (a native `<select>`, so it works with screen readers and on phones) sits in the pet owner header, the sign-in pages, the landing page and the public booking page. Signed-in choices are also saved to the account (`user_metadata.locale`), recorded at sign-up and restored at sign-in, so the language follows the person to a new device.
4. **Legal content stays in English.** The Privacy Policy, Customer terms and Business terms, their names wherever they are linked, the consent sentence at sign-up, the booking-policy and marketing consent on the public booking page, and the public account deletion page are English only, marked `lang="en-AU"` so screen readers pronounce them correctly. Where a translated page shows English legal text, a short translated note says it's in English. What account deletion removes and keeps mirrors the Privacy Policy, so it stays in English on the account page too. The monthly tax invoice for Lyra Pet's service fee (on Manage Payments and a closed business's records) is a tax document, so it also stays in English; the statement summary above it is translated.
5. **Messages.** All copy lives in `apps/pet/messages/<locale>.json` with identical keys. A unit test checks every language has the same keys, the same `{placeholders}` and `<tags>` as English, no empty strings, and that each message renders. Messages are typed from `en.json`, so a missing key fails the type check. Dates, times, lists and plurals use `next-intl`'s formatter with the salon's time zone; prices stay in Australian dollars.
6. **Fonts.** Nunito and Baloo load their Vietnamese subset. Chinese, Japanese and Korean use the device's own fonts, chosen per `html[lang]` in `globals.css`, so nothing large is downloaded.
7. **Rolled out in three steps.** (1) Foundation, the picker, and everything pet owners and new users see. (2) Salon staff screens: dashboard, calendar, appointments, requests, shift board, customers, pets, grooming records, services, waitlist, hours, team and invitations, payments, loyalty, reviews, staff messages, settings and closing the business. (3) Emails, in-app notification text, server validation and error messages, and remaining strings. Until each step lands, the text it covers stays in English; in particular, error messages returned by server actions (for example "That time clashes with another appointment") are English until step 3. Australian time zone names in business settings stay in English (they are city names).

## Translation quality

The Chinese, Vietnamese, Japanese and Korean copy was written by the development assistant, aiming for natural, friendly phrasing rather than word-for-word translation. **It needs review by native speakers before wide release**, particularly:

- tone and politeness level in Japanese (です/ます) and Korean (해요체);
- grooming terms (breed, coat, "groom", size classes) in each language;
- Vietnamese diacritics and line breaks in narrow layouts;
- the loyalty level names (Puppy Pal, Fresh & Fluffy…), which were adapted rather than translated;
- salon terms on staff screens (shift board, front desk, allocation, waitlist), and Chinese "request", which staff screens write as 请求 while some pet-owner screens use 申请.

## Consequences

- Adding a string means adding it in all five files; the unit test and type check catch omissions.
- Staff screens, emails and notifications follow in later changes; mixed-language screens are possible until then.
- Legal documents need no translation or translated-version legal review, at the cost of non-English readers seeing them in English.
