-- Account deletion (ADR 0009). Anyone can delete their Lyra Pet account from the app (an App Store
-- and Google Play requirement, and the Australian Privacy Principles' spirit of not keeping what
-- isn't needed). What belongs to the person goes; what a salon needs for its own records stays,
-- no longer linked to them.
--
-- Deleted with the auth user (existing cascades): profile, owner pet profiles, favourites,
-- notifications, queued emails, dashboard layouts, reviews they wrote, and their message
-- conversations with salons. Their photos in owner-media are removed by the app first.
--
-- Kept, unlinked (this migration): booking requests and payments, which salons need for their
-- accounts and tax (and Lyra Pet for its service-fee records), and staff memberships, which past
-- appointments refer to. The salon's own customer record already stays (account_user_id set null).

-- Booking requests outlive the requester's account (was: deleted with it, taking payments too).
alter table public.booking_requests alter column requester_id drop not null;
alter table public.booking_requests drop constraint booking_requests_requester_id_fkey;
alter table public.booking_requests add constraint booking_requests_requester_id_fkey
  foreign key (requester_id) references auth.users on delete set null;

-- Memberships outlive the staff member's account, because appointments refer to the member
-- (was: cascade, which failed for anyone with appointments). A member without a user can't sign in;
-- the trigger below also suspends them, so they drop out of rosters and groomer lists.
alter table public.business_members alter column user_id drop not null;
alter table public.business_members drop constraint business_members_user_id_fkey;
alter table public.business_members add constraint business_members_user_id_fkey
  foreign key (user_id) references auth.users on delete set null;

-- Whether the customer could cancel this request themselves right now, with a full refund: the
-- same rule as cancel_booking_request (before confirmation, or before the cancellation window).
create or replace function public.customer_can_cancel(p_request uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select r.status in ('submitted', 'awaiting_review', 'open', 'accepted', 'confirmed')
       and (r.appointment_id is null or a.starts_at - make_interval(hours => coalesce(p.cancellation_hours, 0)) >= now())
    from public.booking_requests r
    left join public.appointments a on a.id = r.appointment_id
    left join public.booking_policies p on p.business_id = r.business_id
    where r.id = p_request
  ), false);
$$;
revoke all on function public.customer_can_cancel(uuid) from public, anon, authenticated, service_role;

-- The owners a business would lose: businesses (not closed) where this user is the only active owner.
create or replace function public.sole_owner_businesses(p_user uuid)
returns table (id uuid, name text) language sql stable security definer set search_path = '' as $$
  select b.id, b.name from public.businesses b
  join public.business_members m on m.business_id = b.id and m.user_id = p_user and m.role = 'owner' and m.status = 'active'
  where b.status <> 'closed'
    and not exists (select 1 from public.business_members o where o.business_id = b.id and o.role = 'owner' and o.status = 'active' and o.user_id is not null and o.user_id <> p_user)
  order by b.name;
$$;
revoke all on function public.sole_owner_businesses(uuid) from public, anon, authenticated, service_role;

-- What deleting the caller's account would do, for the confirmation page. Only about the caller.
create or replace function public.account_deletion_summary()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  return jsonb_build_object(
    'soleOwnerOf', (select coalesce(jsonb_agg(s.name order by s.name), '[]') from public.sole_owner_businesses(uid) s),
    'staffOf', (select count(*) from public.business_members m where m.user_id = uid and m.status = 'active'),
    'cancels', (select count(*) from public.booking_requests r where r.requester_id = uid and (r.status = 'draft' or public.customer_can_cancel(r.id))),
    'staying', (select coalesce(jsonb_agg(jsonb_build_object('salon', b.name, 'startsAt', a.starts_at, 'timezone', b.timezone) order by a.starts_at), '[]')
                from public.booking_requests r
                join public.appointments a on a.id = r.appointment_id
                join public.businesses b on b.id = r.business_id
                where r.requester_id = uid and r.status in ('accepted', 'confirmed', 'in_progress') and a.ends_at > now() and not public.customer_can_cancel(r.id))
  );
end;
$$;
revoke all on function public.account_deletion_summary() from public, anon;
grant execute on function public.account_deletion_summary() to authenticated;

-- Tidies up as an account is deleted, whoever deletes it (the app, or an administrator in Supabase):
-- requests the customer could still cancel are cancelled (paid ones are refunded by the existing
-- refund trigger), unpaid drafts lapse, and staff memberships are suspended. Bookings inside a
-- salon's cancellation window stay booked, as they would if the customer simply stopped using the app.
create or replace function public.before_account_deleted()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  update public.booking_requests set status = 'expired' where requester_id = old.id and status = 'draft';
  for r in select * from public.booking_requests where requester_id = old.id and status not in ('draft', 'cancelled', 'rejected', 'expired', 'completed') for update loop
    if public.customer_can_cancel(r.id) then
      -- Request first, so the appointment mirror trigger finds it already cancelled and stays quiet.
      update public.booking_requests set status = 'cancelled', decision_reason = 'The customer deleted their account' where id = r.id;
      if r.appointment_id is not null then
        update public.appointments set status = 'cancelled', cancelled_at = now(), cancelled_by = 'customer', cancellation_reason = 'The customer deleted their account'
        where id = r.appointment_id and status not in ('cancelled', 'no_show', 'completed');
      end if;
      perform public.log_request_event(r.id, r.business_id, r.status, 'cancelled', 'The customer deleted their account');
      perform public.notify_front_desk(r.business_id, 'request_cancelled', public.request_payload(r.id), r.id::text);
    end if;
  end loop;
  update public.business_members set status = 'suspended' where user_id = old.id and status <> 'suspended';
  return old;
end;
$$;
revoke all on function public.before_account_deleted() from public, anon, authenticated, service_role;
create trigger on_auth_user_deleting before delete on auth.users for each row execute function public.before_account_deleted();
