# ADR 0011: Self-service business closure

- Status: accepted
- Date: 2026-12-03
- Decision owner: product owner (chose "let them close the business themselves, keeping its financial records")

## Context

A salon's only owner couldn't delete their account (ADR 0009). Before this ADR, they had to email us to close the business. `businesses.status` already had a `closed` value, and every customer-facing database function already required `status = 'active'`, but nothing set it.

## Decision

Owners close the business themselves, from Settings.

1. **Who.** Owners only (permission `business.close`). The owner confirms by typing the business name. The database re-checks both.
2. **What ends** happens in one transaction (`close_business`):
   - The listing comes down, and new requests stop.
   - Unpaid drafts lapse.
   - Upcoming requests and their appointments are cancelled. Paid ones are refunded in full through the existing refund trigger.
   - Each affected customer gets one `business_closed` notification and email. The request is cancelled before its appointment, so the generic "salon cancelled" message doesn't fire as well.
   - Appointments the salon booked itself are cancelled too. The app can't contact those customers, so the confirmation page lists them, with contact details, for the owner to call first.
   - The waitlist is cancelled.
   - Non-owner staff are suspended.
   - New chat messages are blocked by a trigger.
3. **What stays.** Past appointments, customers, payments, statements and tax invoices stay. Owners keep their membership and read them at `/me/records/<slug>`. Australian businesses generally need to keep tax records for five years. In-progress or past appointments aren't touched, and nothing is completed automatically.
4. **Final in the app.** No in-app reopening. `status` isn't client-writable. Reopening is a support task, and is rare enough not to build.
5. **Account deletion.** `sole_owner_businesses` already ignores closed businesses, so a closed business's owner can delete their account. The records page and the account page tell them to save what they need first.

## Consequences

- A business can leave Lyra Pet without our involvement. Customers are refunded and told automatically.
- Owners of a closed business are still active members, so Row Level Security still lets them write to its tables through the API. The app offers no way to do so: `requireBusiness` 404s, and customer entry points refuse. We accepted this rather than adding a status check to every write policy.
- A closed business's records are kept indefinitely for now. Deleting them after the retention period, once the owners have no account, is a future job that needs a decision on retention.
- Follow-ups:
  - Self-service ownership transfer, which comes with staff invitations.
  - A downloadable export of all a closed business's records.
