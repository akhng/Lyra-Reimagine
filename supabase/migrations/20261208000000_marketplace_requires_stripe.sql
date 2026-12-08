-- Marketplace bookings require Stripe, and a minimum service fee (ADR 0017).
--
-- 1. A salon appears on the marketplace (listings, its listing page) and
--    accepts customer requests only while it can take card payments through
--    Stripe (payments_enabled). Salons without Stripe keep using Lyra Pet for
--    their own appointments, free. A salon that turns payments off drops out of
--    the marketplace; requests it already has are unaffected.
-- 2. Every customer request is therefore paid at booking: the "pay at the
--    salon" branch of submit_booking_request is removed.
-- 3. Once a salon's free first 3 months end (ADR 0007), the fee is 5% with a
--    minimum of $1.50, never more than half the amount paid (so a very cheap
--    booking can't be swallowed by the fee). features/payments/fees.ts mirrors
--    this; record_checkout computes the stored fee here, from the request.

-- The service fee in cents for an amount at a rate (basis points). 0 at a 0 rate (free period).
create or replace function public.service_fee_cents(p_amount integer, p_bps integer)
returns integer language sql immutable set search_path = '' as $$
  select case when coalesce(p_bps, 0) <= 0 or coalesce(p_amount, 0) <= 0 then 0
    else least(greatest(round(p_amount * p_bps / 10000.0)::int, 150), p_amount / 2) end;
$$;
revoke all on function public.service_fee_cents(integer, integer) from public, anon;
grant execute on function public.service_fee_cents(integer, integer) to authenticated, service_role;

-- Same as before, with the minimum fee.
create or replace function public.record_checkout(p_request uuid, p_session text, p_fee_bps integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r record; acct text; pid uuid;
begin
  select * into r from public.booking_requests where id = p_request and requester_id = auth.uid() for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if r.status <> 'draft' or coalesce(r.estimate_cents, 0) <= 0 then raise exception 'not_payable' using errcode = '22023'; end if;
  if p_fee_bps is distinct from public.service_fee_bps(r.business_id) then raise exception 'invalid_fee' using errcode = '22023'; end if;
  select stripe_account_id into acct from public.payment_accounts where business_id = r.business_id and charges_enabled;
  if acct is null then raise exception 'payments_off' using errcode = '22023'; end if;
  update public.payments set status = 'expired' where request_id = p_request and status = 'pending';
  insert into public.payments (business_id, request_id, customer_id, amount_cents, fee_cents, stripe_account_id, stripe_checkout_session_id)
  values (r.business_id, r.id, r.customer_id, r.estimate_cents, public.service_fee_cents(r.estimate_cents, p_fee_bps), acct, p_session)
  returning id into pid;
  return pid;
end;
$$;
revoke all on function public.record_checkout(uuid, text, integer) from public, anon;
grant execute on function public.record_checkout(uuid, text, integer) to authenticated;

-- Same as before, but only salons that take payments through Stripe are listed.
create or replace function public.marketplace_listings()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', b.slug, 'name', b.name, 'headline', mp.headline, 'suburb', coalesce(mp.suburb, l.suburb), 'locationSuburb', l.suburb, 'postcode', l.postcode, 'state', public.au_state_code(l.state), 'mascot', mp.mascot,
    'accepting', mp.accepting_requests,
    'fromCents', (select min(s.base_price_cents) from public.services s where s.business_id = b.id and s.active and s.bookable_online),
    'services', (select count(*) from public.services s where s.business_id = b.id and s.active and s.bookable_online)
  ) order by b.name), '[]'::jsonb)
  from public.marketplace_profiles mp
  join public.businesses b on b.id = mp.business_id and b.status = 'active'
  left join lateral (select suburb, postcode, state from public.locations where business_id = b.id and archived_at is null order by created_at limit 1) l on true
  where mp.listed and public.payments_enabled(b.id);
$$;

create or replace function public.marketplace_listing(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b record; mp record;
begin
  select id, name, slug, timezone, phone into b from public.businesses where slug = lower(btrim(p_slug)) and status = 'active';
  if not found then return null; end if;
  select * into mp from public.marketplace_profiles where business_id = b.id and listed;
  if not found then return null; end if;
  if not public.payments_enabled(b.id) then return null; end if;
  return jsonb_build_object(
    'slug', b.slug, 'name', b.name, 'timezone', b.timezone, 'phone', b.phone, 'headline', mp.headline, 'about', mp.about, 'mascot', mp.mascot,
    'accepting', mp.accepting_requests,
    -- The salon's state: its first location's, as on the listings.
    'state', (select public.au_state_code(l.state) from public.locations l where l.business_id = b.id and l.archived_at is null order by l.created_at limit 1),
    'locations', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name, 'suburb', coalesce(mp.suburb, l.suburb), 'locationSuburb', l.suburb, 'postcode', l.postcode, 'state', public.au_state_code(l.state)) order by l.created_at), '[]') from public.locations l where l.business_id = b.id and l.archived_at is null and not l.is_mobile),
    'hours', (select coalesce(jsonb_agg(jsonb_build_object('weekday', h.weekday, 'opens', to_char(h.opens, 'HH24:MI'), 'closes', to_char(h.closes, 'HH24:MI')) order by h.weekday, h.opens), '[]') from public.location_hours h join public.locations l on l.id = h.location_id where l.business_id = b.id and l.archived_at is null),
    'services', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'description', s.description, 'category', s.category, 'minutes', s.duration_minutes, 'priceCents', s.base_price_cents, 'priceFrom', s.price_from,
                   'sizePrices', (select coalesce(jsonb_object_agg(r.match_value, r.price_cents), '{}') from public.service_price_rules r where r.service_id = s.id and r.kind = 'size')) order by s.position, s.name), '[]')
                 from public.services s where s.business_id = b.id and s.active and s.bookable_online),
    'policy', (select jsonb_build_object('cancellationHours', p.cancellation_hours, 'text', p.policy_text) from public.booking_policies p where p.business_id = b.id)
  );
end;
$$;
revoke all on function public.marketplace_listings(), public.marketplace_listing(text) from public;
grant execute on function public.marketplace_listings(), public.marketplace_listing(text) to anon, authenticated;

-- Same as before, except a salon must take payments through Stripe, and every request waits for payment.
create or replace function public.submit_booking_request(p_slug text, p_owner_pet uuid, p_service_ids uuid[], p_preferred_start timestamptz, p_windows jsonb, p_notes text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid(); mail text; full_name text;
  b record; mp record; op record; loc uuid; cust uuid; pet uuid; req uuid;
  svc record; total_min int := 0; total_block int := 0; total_cents int := 0; any_from boolean := false; pos int := 0;
  w jsonb; n_svc int;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select u.email, coalesce(nullif(trim(pr.full_name), ''), split_part(u.email, '@', 1)) into mail, full_name
  from auth.users u left join public.profiles pr on pr.id = u.id where u.id = uid and u.email_confirmed_at is not null;
  if mail is null then raise exception 'email_unverified' using errcode = '28000'; end if;
  select id, timezone into b from public.businesses where slug = lower(btrim(p_slug)) and status = 'active';
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  select * into mp from public.marketplace_profiles where business_id = b.id and listed;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if not mp.accepting_requests then raise exception 'not_accepting' using errcode = '22023'; end if;
  -- Marketplace bookings are paid through the app (ADR 0017): a salon without Stripe card payments takes none.
  if not public.payments_enabled(b.id) then raise exception 'not_accepting' using errcode = '22023'; end if;
  select * into op from public.owner_pets where id = p_owner_pet and user_id = uid;
  if not found then raise exception 'invalid_pet' using errcode = '22023'; end if;
  if p_notes is not null and char_length(p_notes) > 1000 then raise exception 'invalid_notes' using errcode = '22023'; end if;
  if p_preferred_start is null and (p_windows is null or jsonb_typeof(p_windows) <> 'array' or jsonb_array_length(p_windows) = 0) then raise exception 'invalid_time' using errcode = '22023'; end if;
  if p_preferred_start is not null and (p_preferred_start < now() + interval '1 hour' or p_preferred_start > now() + interval '90 days') then raise exception 'invalid_time' using errcode = '22023'; end if;
  if p_windows is not null and jsonb_typeof(p_windows) = 'array' then
    if jsonb_array_length(p_windows) > 3 then raise exception 'invalid_time' using errcode = '22023'; end if;
    for w in select * from jsonb_array_elements(p_windows) loop
      if not (w ? 'date' and w ? 'part') or (w->>'part') not in ('morning', 'afternoon', 'any') or (w->>'date') !~ '^\d{4}-\d{2}-\d{2}$'
         or (w->>'date')::date < (now() at time zone b.timezone)::date or (w->>'date')::date > (now() at time zone b.timezone)::date + 90 then
        raise exception 'invalid_time' using errcode = '22023';
      end if;
    end loop;
  end if;
  n_svc := coalesce(array_length(p_service_ids, 1), 0);
  if n_svc = 0 or n_svc > 6 or (select count(*) from public.services where id = any(p_service_ids) and business_id = b.id and active and bookable_online) <> (select count(distinct x) from unnest(p_service_ids) x) then
    raise exception 'invalid_services' using errcode = '22023';
  end if;
  -- Fair use: at most 3 open requests per business and 10 new requests a day per person.
  if (select count(*) from public.booking_requests where requester_id = uid and business_id = b.id and status in ('submitted', 'awaiting_review', 'open', 'accepted')) >= 3
     or (select count(*) from public.booking_requests where requester_id = uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'rate_limited' using errcode = '22023';
  end if;
  select id into loc from public.locations where business_id = b.id and archived_at is null and not is_mobile order by created_at limit 1;
  if loc is null then raise exception 'not_accepting' using errcode = '22023'; end if;

  -- Customer: already linked, else an unlinked record with this verified email, else a new one.
  select id into cust from public.customers where business_id = b.id and account_user_id = uid;
  if cust is null then
    select c.id into cust from public.customers c join public.customer_contacts cc on cc.customer_id = c.id
    where c.business_id = b.id and c.account_user_id is null and c.archived_at is null and lower(cc.email::text) = lower(mail) order by c.created_at limit 1;
    if cust is not null then update public.customers set account_user_id = uid where id = cust; end if;
  end if;
  if cust is null then
    insert into public.customers (business_id, first_name, last_name, preferred_contact, account_user_id, created_by)
    values (b.id, split_part(full_name, ' ', 1), nullif(substr(full_name, char_length(split_part(full_name, ' ', 1)) + 2), ''), 'email', uid, uid) returning id into cust;
    insert into public.customer_contacts (customer_id, business_id, email) values (cust, b.id, mail);
  end if;
  -- Business pet linked to the owner's profile.
  select id into pet from public.pets where business_id = b.id and owner_pet_id = op.id;
  if pet is null then
    select id into pet from public.pets where business_id = b.id and customer_id = cust and owner_pet_id is null and lower(name) = lower(op.name) and archived_at is null limit 1;
    if pet is not null then update public.pets set owner_pet_id = op.id, owner_notes = public.owner_notes_text(op.grooming_preferences, op.care_notes) where id = pet; end if;
  end if;
  if pet is null then
    insert into public.pets (business_id, customer_id, name, species, breed, size, date_of_birth, estimated_age_years, weight_kg, coat_type, owner_pet_id, owner_notes)
    values (b.id, cust, op.name, op.species, op.breed, op.size, op.date_of_birth, op.estimated_age_years, op.weight_kg, op.coat_type, op.id, public.owner_notes_text(op.grooming_preferences, op.care_notes)) returning id into pet;
  end if;
  if (select customer_id from public.pets where id = pet) <> cust then raise exception 'invalid_pet' using errcode = '22023'; end if;

  insert into public.booking_requests (business_id, requester_id, customer_id, pet_id, location_id, status, preferred_start, windows, notes, estimate_minutes, block_minutes)
  values (b.id, uid, cust, pet, loc, 'submitted', p_preferred_start, coalesce(p_windows, '[]'::jsonb), nullif(btrim(p_notes), ''), 5, 5) returning id into req;
  for svc in select s.* from unnest(p_service_ids) with ordinality u(id, ord) join public.services s on s.id = u.id order by u.ord loop
    insert into public.booking_request_services (business_id, request_id, service_id, name, duration_minutes, price_cents, position)
    values (b.id, req, svc.id, svc.name, svc.duration_minutes, public.service_price_for(svc.id, op.breed, op.size::text), pos);
    pos := pos + 1;
    total_min := total_min + svc.duration_minutes;
    total_block := total_block + svc.duration_minutes;
    total_cents := total_cents + public.service_price_for(svc.id, op.breed, op.size::text);
    any_from := any_from or svc.price_from;
  end loop;
  total_block := total_block + (select coalesce(max(buffer_minutes), 0) from public.services where id = any(p_service_ids));
  update public.booking_requests set estimate_minutes = total_min, block_minutes = total_block, estimate_cents = total_cents, estimate_from = any_from where id = req;
  -- Paid in full at booking: the request waits as a draft until the customer pays, then goes to the salon.
  update public.booking_requests set status = 'draft' where id = req;
  perform public.log_request_event(req, b.id, null, 'draft', 'Waiting for payment');
  return req;
end;
$$;
