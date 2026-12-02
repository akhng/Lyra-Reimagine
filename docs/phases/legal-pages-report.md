# Legal pages report: Privacy Policy and terms

## What was built
- Public pages `/privacy`, `/terms` (customers) and `/terms/business` (grooming businesses), using a shared `LegalDocument` frame (`apps/pet/src/components/legal/`).
- The terms follow `docs/legal/*-draft.md`. The Privacy Policy is new, written against the Australian Privacy Principles from what the product stores (accounts, pets and care notes, photos, bookings, messages, payment records) and who receives it (salons, Supabase, Vercel, Stripe, Resend).
- Links: a "Legal" footer on the landing page, sign-in/sign-up and the public booking pages; a consent line under "Create account".
- Operator details come from `PLATFORM_LEGAL_NAME`, `PLATFORM_ABN` and the new `PLATFORM_CONTACT_EMAIL`. A missing value shows as a highlighted `[PLACEHOLDER]`.

## Decisions
- **Draft notice until reviewed.** `LEGAL_REVIEW_COMPLETE` in `features/legal/details.ts` is `false`, so every page says "Draft" until a lawyer has reviewed the text and someone sets it to `true` (and all three details are set).
- Business terms clause 6.3 (no taking marketplace bookings off-platform) is included without its "[Optional]" note, since clause 7.2 already makes the same commitment for messages. Confirm with your lawyer.
- Governing law: Victoria (`GOVERNING_STATE`), as in the drafts. Confirm.
- There's no self-serve account deletion or data export, so the policy says to email the contact address (answered within 30 days).

## Tests
| Check | Result |
|---|---|
| `pnpm lint`, `pnpm typecheck`, `pnpm test` (59, incl. 2 new for the draft rule) | pass |
| `pnpm build` | pass |
| `legal.spec.ts` at 1440/820/390 with axe | pass |
| Full `pnpm db:test` and e2e suite | not run: the local Supabase stack couldn't download its images in this environment (CI runs them) |

## Before launch (product owner)
1. Have an Australian lawyer review all three documents, especially the Privacy Policy, ACL, GST and liability clauses.
2. Set `PLATFORM_LEGAL_NAME`, `PLATFORM_ABN` and `PLATFORM_CONTACT_EMAIL` in Vercel (Production).
3. After review, set `LEGAL_REVIEW_COMPLETE = true` and update `LEGAL_LAST_UPDATED`.
