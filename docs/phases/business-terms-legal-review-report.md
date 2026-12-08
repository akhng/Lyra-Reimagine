# Business terms: revisions after a first-pass legal review

## What changed
A first-pass review of the business terms against Commonwealth and Victorian law led to these changes, all approved by the product owner. They are in `docs/legal/business-terms-draft.md` and the in-app `/terms/business` page, which now use the same clause numbers (previously the draft's 6A was the app's 7).

| Clause | Change | Why |
|---|---|---|
| 1.2 | "Joining Lyra Pet is free" | "Free" claims must not mislead (ACL ss 18, 29) |
| 2.1, 2.3 | Legal name collected; consent to reporting to the ATO | Sharing economy reporting regime (TAA 1953 Sch 1 Div 396), if it applies |
| 3.4 | Genuine prices, "from" prices, top-ups only for things that couldn't be assessed at booking, right to remove misleading prices | ACL s 48 (single price), s 35 (bait advertising), s 18 |
| 3.6 (new) | Salon authorises payments, fee deduction and refunds on its Stripe account | Refunds are taken from the salon's account |
| 4.1 | "Same business" defined, with a consequence | Enforceable one-Introductory-Period rule |
| 4.2 | "5% or $1.50 if greater, never more than half"; "includes GST" | Clear rule, matching `serviceFee()` / `service_fee_cents` |
| 4.7, 12.2 | One change rule: 30 days' notice, applies to later bookings, leave without penalty, no-notice changes only if required by law or not disadvantageous | Unfair contract terms (ACL s 25, terms allowing one side to change the contract) |
| 5.2 | Cancellation policies must be reasonable | Unfair terms and penalties in salon–customer contracts |
| 6.1 | No fake or incentivised reviews | ACL; ACCC guidance on online reviews |
| 6.2 | Victorian animal welfare law named | Prevention of Cruelty to Animals Act 1986 (Vic) and any replacement |
| 6.3 | "Marketplace Customer" defined, 12 months, fee-recovery remedy | Certainty; restraint of trade; avoids a penalty |
| 6.4 (new) | $10m public liability, care/custody/control cover, indemnity | Animal injury is the most likely claim |
| 7.1, 7.2 | Staff told in writing; links to 6.3 | Workplace transparency |
| 8 | Use, security, 72-hour breach notice, deletion on closure | Privacy Act / APPs, Notifiable Data Breaches scheme |
| 9.2 | s 64A limitation; cap is the greater of fees and $1,000; mutual exclusion of consequential loss; carve-outs | The old cap was $0 in the Introductory Period (likely unfair) |
| 10.2 | Grounds, 14 days to fix, refunds | Unfair terms (suspending or ending on one side's say) |
| 11 (new) | Negotiation, then Victorian Small Business Commission mediation; VCAT and courts preserved | Small Business Commission Act 2017 (Vic) |
| 12 | Jurisdiction, notices, content licence, availability, severability, entire agreement, assignment | Standard protections; severability matters under the unfair terms regime |

## What the product and operations now need
These are promises in the terms that the app doesn't support yet, or that someone must handle manually:
- **ATO reporting (2.3):** if an accountant confirms the regime applies, the app must collect what the ATO needs (legal name, ABN, address, and so on) and produce twice-yearly reports.
- **Insurance (6.4):** no way yet to record or request evidence of insurance. Handle manually on request until then.
- **Marketplace Customer fee recovery (6.3) and suspension notice (10.2):** handled manually by the platform admin; there is no in-app process.
- **Breach notification (8.3):** needs an incident-response contact and process.
- **"From" prices (3.4):** services already support a "from" flag (`price_from`). Removing listings is an admin action.
- **Acceptance records:** record which version of the terms each salon accepted, and when.

## Checks
`pnpm lint`, `pnpm typecheck` and `pnpm build` pass. The e2e legal pages test passes at 1440, 820 and 390.

## Still for the lawyer
Confirm all of the above, fill the placeholders (legal name, ABN, contact email, governing state), and confirm GST registration (4.2, 4.6). Then set `LEGAL_REVIEW_COMPLETE` in `apps/pet/src/features/legal/details.ts`.
