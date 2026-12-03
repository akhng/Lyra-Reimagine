-- Business closure (ADR 0011). An owner can close their business in the app. Closing ends what
-- is still to come and keeps what has happened: customers' upcoming bookings through Lyra Pet are
-- cancelled, refunded and the customers told; the listing comes down; staff lose access; and the
-- business's records (payments, statements, appointments, customers) stay, readable by its owners,
-- because a business must keep its tax records for five years. Closing can't be undone in the app.
--
-- Everything customer-facing already requires businesses.status = 'active' (the marketplace,
-- listing, booking, online booking links, new conversations), and the staff app only opens active
-- businesses, so the status change does most of the work.

alter table public.businesses add column closed_at timestamptz;
alter table public.businesses add column closed_by uuid references auth.users on delete set null;
create index businesses_closed_by_idx on public.businesses (closed_by);

-- Appointments still to come that the salon booked itself (not through a Lyra Pet request): the
-- app can't tell those customers, so the owner sees them before closing. Internal.
create or replace function public.closing_unlinked_appointments(p_business uuid)
returns table (id uuid, starts_at timestamptz, customer_id uuid, pet_id uuid) language sql stable security definer set search_path = '' as $$
  select a.id, a.starts_at, a.customer_id, a.pet_id from public.appointments a
  where a.business_id = p_business and a.status in ('booked', 'confirmed') and a.starts_at > now()
    and not exists (select 1 from public.booking_requests r where r.appointment_id = a.id)
  order by a.starts_at;
$$;
revoke all on function public.closing_unlinked_appointments(uuid) from public, anon, authenticated, service_role;

-- Booking requests that closing ends: not yet decided, or booked for a time still to come. Internal.
create or replace function public.closing_requests(p_business uuid)
returns table (id uuid) language sql stable security definer set search_path = '' as $$
  select r.id from public.booking_requests r left join public.appointments a on a.id = r.appointment_id
  where r.business_id = p_business
    and (r.status in ('submitted', 'awaiting_review', 'open')
         or (r.status in ('accepted', 'confirmed') and (a.id is null or (a.starts_at > now() and a.status in ('booked', 'confirmed')))));
$$;
revoke all on function public.closing_requests(uuid) from public, anon, authenticated, service_role;

-- What closing would do, for the confirmation page. Owners only.
create or replace function public.business_closure_summary(p_business uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_business_role(p_business, array['owner']::public.business_role[]) then raise exception 'not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object(
    'requests', (select count(*) from public.closing_requests(p_business)),
    'refunds', (select count(*) from public.payments p where p.status = 'paid' and p.request_id in (select id from public.closing_requests(p_business))),
    'refundCents', (select coalesce(sum(p.amount_cents), 0) from public.payments p where p.status = 'paid' and p.request_id in (select id from public.closing_requests(p_business))),
    'staff', (select count(*) from public.business_members m where m.business_id = p_business and m.status <> 'suspended' and m.role <> 'owner'),
    'toClose', (select count(*) from public.appointments a where a.business_id = p_business and a.status in ('booked', 'confirmed', 'checked_in', 'in_progress') and a.service_ends_at <= now()),
    'unlinked', (select coalesce(jsonb_agg(jsonb_build_object(
                   'startsAt', u.starts_at,
                   'customer', concat_ws(' ', c.first_name, c.last_name),
                   'pet', p.name,
                   'phone', cc.mobile,
                   'email', cc.email
                 ) order by u.starts_at), '[]')
                 from public.closing_unlinked_appointments(p_business) u
                 join public.customers c on c.id = u.customer_id
                 join public.pets p on p.id = u.pet_id
                 left join public.customer_contacts cc on cc.customer_id = c.id)
  );
end;
$$;
revoke all on function public.business_closure_summary(uuid) from public, anon;
grant execute on function public.business_closure_summary(uuid) to authenticated;

-- Closes the business. Owners only; p_confirm must be the business name (any case), so a stray
-- call can't close a business. Returns how many requests were cancelled.
create or replace function public.close_business(p_business uuid, p_confirm text)
returns integer language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); b record; r record; n integer := 0; paid boolean;
begin
  if not public.has_business_role(p_business, array['owner']::public.business_role[]) then raise exception 'not_found' using errcode = 'P0002'; end if;
  select * into b from public.businesses where id = p_business for update;
  if b.status <> 'active' then raise exception 'not_active' using errcode = '22023'; end if;
  if lower(btrim(coalesce(p_confirm, ''))) <> lower(btrim(b.name)) then raise exception 'confirm_mismatch' using errcode = '22023'; end if;

  update public.businesses set status = 'closed', closed_at = now(), closed_by = uid where id = p_business;
  update public.marketplace_profiles set listed = false, accepting_requests = false where business_id = p_business;

  -- Unpaid drafts lapse (their pending payments expire with them).
  update public.booking_requests set status = 'expired' where business_id = p_business and status = 'draft';
  -- Requests still to come: request first, so the appointment mirror trigger stays quiet and the
  -- customer gets one message about the closure rather than a generic cancellation.
  for r in select br.* from public.booking_requests br where br.id in (select id from public.closing_requests(p_business)) for update loop
    update public.booking_requests set status = 'cancelled', decided_by = uid, decided_at = now(), accept_deadline = null, decision_reason = 'The salon has closed' where id = r.id;
    if r.appointment_id is not null then
      update public.appointments set status = 'cancelled', cancelled_at = now(), cancelled_by = 'staff', cancellation_reason = 'The salon has closed'
      where id = r.appointment_id and status in ('booked', 'confirmed');
    end if;
    perform public.log_request_event(r.id, r.business_id, r.status, 'cancelled', 'The salon has closed');
    -- The refund trigger has already marked a paid request for refund.
    paid := exists (select 1 from public.payments p where p.request_id = r.id and p.status in ('refund_due', 'refunded'));
    perform public.notify(r.requester_id, r.business_id, 'customer', 'business_closed', public.request_payload(r.id) || jsonb_build_object('refund', paid), r.id::text);
    n := n + 1;
  end loop;
  -- Appointments the salon booked itself: cancelled; the owner was shown who to contact.
  update public.appointments set status = 'cancelled', cancelled_at = now(), cancelled_by = 'staff', cancellation_reason = 'The salon has closed'
  where id in (select id from public.closing_unlinked_appointments(p_business));
  update public.waitlist_entries set status = 'cancelled' where business_id = p_business and status in ('waiting', 'offered');
  -- Staff lose access; owners keep read access to the records.
  update public.business_members set status = 'suspended' where business_id = p_business and role <> 'owner' and status <> 'suspended';
  insert into public.audit_log (business_id, actor_id, action, entity, entity_id) values (p_business, uid, 'business.closed', 'business', p_business::text);
  return n;
end;
$$;
revoke all on function public.close_business(uuid, text) from public, anon;
grant execute on function public.close_business(uuid, text) to authenticated;

-- No new messages in a closed business's conversations (from either side); the history stays.
create or replace function public.chat_business_open()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.businesses where id = new.business_id and status = 'active') then
    raise exception 'business_closed' using errcode = '22023';
  end if;
  return new;
end;
$$;
revoke all on function public.chat_business_open() from public, anon, authenticated, service_role;
create trigger chat_messages_business_open before insert on public.chat_messages for each row execute function public.chat_business_open();

-- Customers whose booking the closure cancelled are emailed as well (same refund note as a decline).
create or replace function public.queue_email_for_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
declare req uuid; extra jsonb := '{}'::jsonb; reason text; refund boolean := false;
begin
  if new.audience <> 'customer' or new.business_id is null or new.kind not in ('request_rejected', 'request_confirmed', 'business_closed') then return new; end if;
  req := nullif(new.data->>'requestId', '')::uuid;
  if req is not null and new.kind = 'request_rejected' then
    select r.decision_reason into reason from public.booking_requests r where r.id = req;
    -- The refund trigger has already run by the time the decline notification is written.
    refund := exists (select 1 from public.payments p where p.request_id = req and p.status in ('refund_due', 'refunded'));
    extra := jsonb_build_object('reason', reason, 'refund', refund);
  elsif req is not null and new.kind = 'request_confirmed' then
    select jsonb_build_object(
      'locationName', l.name,
      'address', nullif(concat_ws(', ', l.address_line, nullif(concat_ws(' ', l.suburb, l.state, l.postcode), '')), ''),
      'phone', coalesce(l.phone, b.phone),
      'estimateCents', r.estimate_cents,
      'estimateFrom', r.estimate_from,
      'paid', exists (select 1 from public.payments p where p.request_id = r.id and p.status = 'paid'),
      'cancellationHours', coalesce((select bp.cancellation_hours from public.booking_policies bp where bp.business_id = r.business_id), 0))
    into extra
    from public.booking_requests r
    join public.businesses b on b.id = r.business_id
    left join public.locations l on l.id = r.location_id
    where r.id = req;
  end if;
  insert into public.email_outbox (business_id, user_id, kind, data, dedupe_key)
  values (new.business_id, new.user_id, new.kind, new.data || coalesce(extra, '{}'::jsonb), new.dedupe_key)
  on conflict (user_id, kind, dedupe_key) do nothing;
  return new;
end;
$$;
