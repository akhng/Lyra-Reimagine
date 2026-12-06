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
4. **Legal content stays in English.** The Privacy Policy, Customer terms and Business terms, their names wherever they are linked, the consent sentence at sign-up, the booking-policy and marketing consent on the public booking page, and the public account deletion page are English only, marked `lang="en-AU"` so screen readers pronounce them correctly. Where a translated page shows English legal text, a short translated note says it's in English. What account deletion removes and keeps mirrors the Privacy Policy, so it stays in English on the account page too.
5. **Messages.** All copy lives in `apps/pet/messages/<locale>.json` with identical keys. A unit test checks every language has the same keys, the same `{placeholders}` and `<tags>` as English, no empty strings, and that each message renders. Messages are typed from `en.json`, so a missing key fails the type check. Dates, times, lists and plurals use `next-intl`'s formatter with the salon's time zone; prices stay in Australian dollars.
6. **Fonts.** Nunito and Baloo load their Vietnamese subset. Chinese, Japanese and Korean use the device's own fonts, chosen per `html[lang]` in `globals.css`, so nothing large is downloaded.
7. **Rolled out in three steps.** (1) Foundation, the picker, and everything pet owners and new users see. (2) Salon staff screens. (3) Emails, in-app notification text and remaining strings. Until each step lands, the screens it covers stay in English; server messages from not-yet-converted features (for example some messaging and public booking errors) are English.

## Translation quality

The Chinese, Vietnamese, Japanese and Korean copy was written by the development assistant, aiming for natural, friendly phrasing rather than word-for-word translation. **It needs review by native speakers before wide release**, particularly:

- tone and politeness level in Japanese (です/ます) and Korean (해요체);
- grooming terms (breed, coat, "groom", size classes) in each language;
- Vietnamese diacritics and line breaks in narrow layouts;
- the loyalty level names (Puppy Pal, Fresh & Fluffy…), which were adapted rather than translated.

## Consequences

- Adding a string means adding it in all five files; the unit test and type check catch omissions.
- Staff screens, emails and notifications follow in later changes; mixed-language screens are possible until then.
- Legal documents need no translation or translated-version legal review, at the cost of non-English readers seeing them in English.
