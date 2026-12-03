# ADR 0009: Self-service account deletion

- Status: accepted
- Date: 2026-12-03
- Decision owner: product owner (asked for account deletion before the Android and iOS apps)

## Context

Apple (App Review Guideline 5.1.1(v)) and Google Play require apps that let people create accounts to let them delete them from inside the app. Google Play also asks for a web page that explains how to delete an account and what happens to the data. The Privacy Policy used to say "email us".

Two schema problems made deletion unsafe:
- `booking_requests.requester_id` was `on delete cascade`. Deleting a customer would delete their booking requests and, through them, the salon's **payment records**. Salons need those for their accounts and GST, and Lyra Pet needs them for its service-fee tax invoices (generally five years).
- `business_members.user_id` was `on delete cascade`, but appointments refer to the membership without a cascade. So deleting a staff member with appointments failed.

## Decision

1. **Anyone can delete their account at `/me/account`** (linked as "Account" in the customer top bar and "My account" in the staff sidebar). They confirm by typing their sign-in email address.
2. **What goes:** the auth user and everything that belongs only to them (existing cascades):
   - the profile, owner pet profiles, favourites, notifications, queued emails, dashboard layouts and reviews they wrote;
   - their message conversations;
   - their photos in `owner-media`, which the server action removes first (storage RLS limits this to their own folder). If photo removal fails, the account isn't deleted.
3. **What stays, unlinked:**
   - **Booking requests and payments** (`requester_id` is now `on delete set null`).
   - **Staff memberships** (`user_id` is now `on delete set null`, and the membership is suspended), so past appointments keep their groomer and team name.
   - **The salon's own customer record** (`account_user_id` was already `set null`).

   The Privacy Policy and `/delete-account` say so, and that the salon can be asked to delete its records.
4. **Bookings follow the customer's normal cancellation rights.** A `before delete` trigger on `auth.users` runs however the account is deleted (the app, or an administrator in Supabase):
   - Requests the customer could still cancel themselves are cancelled. This is the same rule as `cancel_booking_request`: before confirmation, or before the salon's cancellation window. Paid requests become `refund_due` through the existing refund trigger, and the server sends the refunds straight away (and the scheduled job would anyway).
   - Unpaid drafts lapse.
   - Bookings inside the cancellation window stay booked. The page lists them, so the customer can contact the salon.
5. **A salon's only owner can't delete their account yet.** A business without an owner would leave customer records nobody can manage, and closing a business has record-keeping consequences. The page and server action block it and ask them to contact us. The trigger doesn't block, so an administrator can still delete a user after closing the business.
6. **The service-role client deletes the auth user** (`auth.admin.deleteUser`), with the id from the verified session only. This is a new permitted use, added to `supabase/admin.ts` and CLAUDE.md.
7. **Public how-to page** at `/delete-account`, linked from every legal footer. This is the URL for the Google Play "delete account" field and the App Store review notes.

## Consequences

- Customers deleting their account never removes a salon's financial records.
- Former staff appear as suspended members with their team name.
- Follow-ups (not built):
  - Self-service ownership transfer. Today this is by email. (Business closure is self-service since ADR 0011, and a closed business no longer blocks deletion.)
  - A "download my data" export (APP 12 access requests are handled by email).
- If storage is unavailable, deletion fails safely with a message, rather than leaving photos behind.
