# ADR 0007: No service fee for a salon's first 3 months

- Status: accepted; amended by ADR 0017 (minimum fee of $1.50 after the free period)
- Date: 2026-12-03
- Amends: ADR 0004
- Decision owner: product owner ("$0 fee for first 3 months, then 5% going forward")

## Context

ADR 0004 charges a 5% service fee (GST included) on every booking paid through Lyra Pet. To attract salons at launch, the product owner wants Lyra Pet to be completely free for a salon's first 3 months. There is no subscription, so the service fee is the only charge.

## Decision

1. **Per salon, from when the business is created.** Each business gets 3 calendar months with no service fee, counted from `businesses.created_at`. The period is the same for every salon whenever it joins. It doesn't depend on a launch date or on when Stripe is connected, which keeps the rule simple to state in the terms and to check.
2. **Calendar months, in UTC, clamped to the end of a short month.** Postgres `+ interval '3 months'`, so a business created on 30 November is free until 28 February at the same time of day.
3. **The fee depends on when the customer pays,** not on the appointment date. A payment made during the free period has no fee, even if the groom is later.
4. **The database decides the rate.**
   - `fee_free_until(business)` returns the end of the period.
   - `service_fee_bps(business)` returns 0 before it and 500 after it.
   - `record_checkout` refuses any other rate (`invalid_fee`).
   - Both helpers are server-only (service role): they reveal when a business joined. Members can't change `created_at`, so the period can't be extended.
   - The server reads the rate before creating the Stripe Checkout session. A payment started seconds before the period ends and recorded after it is refused, and the customer retries at the new rate.
5. **No Stripe application fee during the period.** The Checkout session is created without `application_fee_amount` (rather than a zero fee). Refunds only ask Stripe to return the application fee when one was taken (`fee_cents > 0`).
6. **Salons see it.** Manage Payments shows "No service fee until <date>" during the period and "Your first 3 months free ended on <date>" after it. Free-period payments appear in the statement with a $0.00 fee.
7. **Terms.** Business terms clause 4.1 (Introductory Period) and 4.2 (5% after it). Clause 4.7 says a fee change never shortens a period that has started, and clause 4.1 limits it to one per business. Customers' prices are unchanged.

## Consequences

- **Existing businesses.** Any business created before this change gets the free period from its own creation date. Before launch these are test accounts only.
- **Gaming.** The code gives every new business account its own period. Terms clause 4.1 forbids a new account for the same business; detecting that is manual (support or platform admin).
- **Stripe's fees still apply.** Stripe's processing fees are charged to the salon's account throughout, as in ADR 0004.
- **Live verification.** Stripe test mode should check a Checkout session with no application fee and its refund, as well as the 5% case (see the payments report).
