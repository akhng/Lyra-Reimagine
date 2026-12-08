# ADR 0017: Marketplace bookings require Stripe, with a minimum service fee

- Status: accepted
- Date: 2026-12-08
- Amends: ADR 0004 (point 4) and ADR 0007
- Decision owner: product owner ("require Stripe for marketplace plus minimum fee")

## Context

ADR 0004 let salons that hadn't connected Stripe keep the original flow: the customer paid at the salon and there was no fee. That made the service fee optional. A salon could get marketplace customers, booking requests and messaging for free, forever, in three ways:

1. **Never connect Stripe.**
2. **Connect, enjoy the free first 3 months (ADR 0007), then switch card payments off.** The salon fell back to pay-at-salon.
3. **List services at a token price** (say $1) and charge the rest at the counter. Business terms clause 3.4 puts amounts settled at the salon outside the fee, so 5% of $1 is 5 cents.

The fee pays for the customers Lyra Pet brings a salon. Bookings that salons make themselves stay free.

## Decision

1. **The marketplace requires Stripe.** A salon appears in `marketplace_listings`, has a `marketplace_listing` page, and is accepted by `submit_booking_request` only while `payments_enabled` (its Stripe account has charges enabled). Otherwise requests are refused with `not_accepting`, the same answer as a salon that has paused requests. Salons without Stripe keep using Lyra Pet, free, for appointments they create themselves.
2. **Every customer request is paid at booking.** The pay-at-salon branch of `submit_booking_request` is removed: a new request is always a `draft` until Stripe Checkout succeeds (ADR 0004 point 4, otherwise unchanged).
3. **Turning payments off takes the salon off the marketplace** straight away (the next `sync_payment_account` or webhook). Requests it already has are unaffected: paid requests continue, and unpaid drafts can't be paid (`startCheckout` refuses) and lapse after 2 hours.
4. **Minimum service fee.** After the free period the fee is 5% of the amount paid (GST included) with a **minimum of $1.50** (`MIN_FEE_CENTS = 150`), **capped at half the amount paid**. The cap keeps the fee from swallowing a very cheap booking: Stripe's own fee comes out of the salon's share, and an application fee equal to the whole charge would leave the salon with a negative balance. Free-period payments still carry no fee.
   - `public.service_fee_cents(amount, bps)` computes it in the database. `record_checkout` stores the fee from it, still checking that the rate is the salon's current one (`service_fee_bps`).
   - `serviceFee()` in `features/payments/fees.ts` mirrors it for the Stripe `application_fee_amount`. Both are unit tested on the same examples.
5. **Salons are told.** Requests and Listing settings show "Your salon is hidden from pet owners until you can take card payments…", with a link to Manage Payments for the owner. Manage Payments says the same under the Stripe status, and the fee line shows the minimum.
6. **Terms.** Business terms clauses 3.1, 3.3, 4.2 and 4.5 are updated, and clause 6.3 (no moving marketplace customers off the app to avoid the fee) is no longer optional.

## Consequences

- **Existing salons without Stripe disappear from the marketplace** when the migration runs. Before launch these are test accounts. After launch, clause 4.7's 30 days' notice applies to any further change in the fee.
- **Signup friction.** A salon must finish Stripe onboarding before customers can find it. The free first 3 months is the incentive to do so.
- **Price changes at the counter** (clause 3.4) still carry no fee. The minimum fee makes the token-price route unattractive rather than impossible. Listings that look like token prices are a support or admin matter.
- **Messages.** A customer can still message a salon they already have a customer record with, even without Stripe. Contact details stay masked until a paid booking (or, for salons without Stripe, a confirmed appointment the salon created), as before.
- **Live verification.** As with ADR 0004 and 0007, a Stripe test-mode check should confirm the $1.50 minimum appears as the application fee on a cheap booking, and that turning charges off in Stripe removes the salon from the marketplace after the `account.updated` webhook.
