# ADR 0012: Self-service staff invitations and team management

- Status: accepted
- Date: 2026-12-04
- Decision owner: product owner (agreed with the recommendation for self-service invitations)

## Context

The schema had roles and an `invited` member status from the start, but no way to add staff. Every groomer or receptionist would have had to be added by us in the database. Groomers need their own logins for the shift board, their calendar and finished-appointment reminders. Sharing the owner's login would give everyone owner access.

## Decision

1. **Owners and managers invite by email, choosing the role.** Managers can't invite owners. An invitation:
   - is a row in `business_invitations` with the SHA-256 hash of a random 32-byte token;
   - expires after 7 days;
   - replaces any pending invitation to the same address;
   - can be cancelled;
   - is limited to 30 a day per business.
2. **The link is never stored.** It goes out by email directly (`sendDirectEmail`), not through `email_outbox`, which keeps rows for retries. The inviter sees the link once, to share if the email doesn't arrive. A lost link is replaced by inviting again.
3. **Only the invited address can join.** The invitee signs in or signs up with that email (the link survives email confirmation through `next`). `accept_invitation` checks the verified email. A wrong account is told which address the invitation is for, partly masked, and can sign out without losing the link.
4. **Team rules live in the database** (`check_member_change`):
   - owners and managers only;
   - never yourself;
   - only owners touch owners or make owners.

   Since owners can't remove or demote themselves, a business always keeps an owner. This also gives ownership transfer: invite a second owner.
5. **Removal suspends** the membership. Past appointments keep the groomer, and re-inviting reinstates the same membership with the new role.

## Consequences

- Salons run their own teams. We no longer edit memberships by hand.
- An owner can hand over the business by inviting a new owner, who can then remove the original owner. Neither can remove themselves.
- An invite email can fail, for example if the provider isn't configured. The copy-link fallback covers that, and nothing is retried in the background.
- The `invited` member status stays unused: an invitation is its own row until accepted.
- Production Supabase's redirect allow list must cover `https://<domain>/**`, as local does, so the confirmation link can return to `/invite/<token>`.

## Update (2026-12-05): a groomer's menu

A salon owner testing the Android app saw a newly joined groomer with almost the owner's menu and took it for owner access. The permissions were right (read-only pages, no customer contact details, nothing saved), but the menu didn't show it. The staff menu now follows the role (`features/business/menu.ts`):

- Groomers see Dashboard, Calendar, Messages, Shift board, Pets and Grooming records, with no Settings button. Their dashboard shows Today, Available groomers (opening the shift board) and Achievements.
- Owners and managers see everything. Front desk sees everything except Manage Payments, as before.
- The hidden pages still open read-only from a direct link. Permissions stay in `roles.ts` and RLS; the menu is presentation only.
