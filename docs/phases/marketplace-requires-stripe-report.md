# Marketplace requires Stripe, with a minimum fee: report (ADR 0017)

## Why
Salons that never connected Stripe got marketplace customers, booking requests and messaging with no fee. A salon could also switch payments off after its free first 3 months, or list a token price and charge the rest at the counter. The product owner chose to require Stripe for the marketplace and add a minimum fee.

## What changed
- **Migration** `20261208000000_marketplace_requires_stripe.sql`:
  - `marketplace_listings` and `marketplace_listing` only show salons with `payments_enabled`.
  - `submit_booking_request` refuses salons without it (`not_accepting`). Every new request is a `draft` until paid: the pay-at-salon branch is gone.
  - New `service_fee_cents(amount, bps)`: 5%, minimum 150 cents, capped at half the amount, 0 at a 0 rate. `record_checkout` stores the fee from it.
- **App**:
  - `fees.ts`: `MIN_FEE_CENTS` and the same rule in `serviceFee()`, used for Stripe's `application_fee_amount`.
  - `takesCardPayments()` query.
  - Requests and Listing settings show "Your salon is hidden from pet owners until you can take card payments…", linking the owner to Manage Payments.
  - Manage Payments says so under the Stripe status, shows the minimum in the fee line, and "Appointments you book yourself have no fee".
  - Copy is in all five languages (en, zh-Hans, ja, ko, vi). The non-English wording is mine and should get a native check.
- **Terms**: business terms 3.1, 3.3, 4.2 and 4.5 are updated, and 6.3 is no longer marked optional. The in-app page and `docs/legal/business-terms-draft.md` match. Last updated: 8 December 2026.
- **Docs**: ADR 0017; ADR 0004, ADR 0007 and ARCHITECTURE updated.
- **Tests**: shared `enablePayments` / `payRequest` helpers for database and e2e tests. Tests that book with a salon now give it a (test) Stripe account and pay the request, as a real booking would.

## Decisions
- **Minimum $1.50, capped at half the payment.** The cap stops an application fee from taking the whole charge, which would leave the salon negative after Stripe's own fee.
- **A salon without Stripe is hidden, not shown as "not taking requests".** Its listing page returns not found. Pet owners never land on a salon they can't book.
- **Messaging is unchanged.** A customer can still message a salon they're already a customer of. Contact details stay masked until a paid booking.

## Tests
| Check | Result |
|---|---|
| `pnpm check` (lint, typecheck, unit incl. new minimum-fee tests, build) | pass |
| `pnpm db:test` (new: unlisted without Stripe and requests refused; dropped when payments switch off and listed again when back on; fee examples; $1.50 recorded on a $20 booking) | 104/104 pass |
| `pnpm test:e2e` tablet (820) and mobile (390) | 72/72 pass |
| `pnpm test:e2e` desktop (1440) | 36/36: 26 untouched specs passed in the full run; the 9 updated spec files (12 tests) passed on rerun |

New e2e checks: the listing page warns an owner that the salon is hidden until it can take card payments, and the warning goes once Stripe is connected; Manage Payments explains the rule and shows the $1.50 minimum; a marketplace booking goes through the test checkout.

## Before launch / after merge
- **Run the migration in production** (Supabase SQL Editor, as with earlier migrations), then `notify pgrst, 'reload schema';`. Salons without Stripe disappear from the marketplace straight away.
- Stripe test mode: a $20 booking shows a $1.50 application fee; switching off charges in Stripe removes the salon from the marketplace after the `account.updated` webhook.
- Have the lawyer review clauses 3.1, 4.2 and 4.5 with the rest of the terms.
