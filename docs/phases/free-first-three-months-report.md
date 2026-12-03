# Free first 3 months report

## What changed
- Migration `20261203000000_free_first_three_months.sql`: `fee_free_until` and `service_fee_bps` (server-only), and `record_checkout` now requires the salon's current rate (0 or 500) instead of always 500.
- `features/payments`:
  - `startCheckout` reads the rate from the database.
  - Stripe Checkout gets no application fee during the free period.
  - Refunds return the application fee only when one was taken.
  - `fees.ts` has `FREE_PERIOD_MONTHS` and `inFreePeriod`.
- Manage Payments: shows when the free period ends, or when it ended; the invoice line no longer says "(5%)"; a note that free-period bookings have no fee.
- Terms:
  - Business terms 1.2 and clause 4 rewritten: 4.1 Introductory Period, 4.2 5% after it, 4.7 a fee change never shortens a started period. Clauses 4.3–4.7 renumbered. 5.3 now says "any service fee", and invoices are in Manage Payments.
  - Customer terms 3.3: the salon *may* pay a fee, and it never changes the customer's price.
  - The app pages and `docs/legal/*-draft.md` match. Last updated: 3 December 2026.
- Docs: ADR 0007, with ADR 0004 and ARCHITECTURE updated.

## Decisions
See ADR 0007:
- The period is per salon, from business creation, in calendar months.
- The fee depends on when the customer pays.
- One period per business (terms; not enforced in code).

## Tests
| Check | Result |
|---|---|
| `pnpm lint`, `pnpm typecheck`, `pnpm test` (incl. new fee and free-period tests) | pass |
| `pnpm db:test` payments (7, 2 new: no fee and 5% refused in the first 3 months, 0% refused after; calendar-month clamping; helpers server-only; `created_at` can't be changed) | pass |
| `pnpm db:test` overall | 84/85 locally; the one failure is a photo upload because the storage service couldn't run here (CI runs it) |
| `pnpm build`; e2e `payments.spec.ts` (new salon sees its free period; established salon pays 5%) and `legal.spec.ts` at 1440/820/390 | pass |

## Before launch
- Stripe test mode: pay during the free period (no application fee in the Stripe Dashboard), refund it, then repeat for an established salon (5% fee, refunded with the payment).
- Have the lawyer review clause 4 (Introductory Period) with the rest of the terms.
