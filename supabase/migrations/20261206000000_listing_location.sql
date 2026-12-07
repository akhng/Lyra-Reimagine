-- Salon postcode and state on marketplace listings (ADR 0016), so pet owners
-- can see how far each salon is. These are the salon's own business address
-- details (no customer data). Locations store a state code (the app writes
-- NSW, VIC…); older or hand-entered values are normalised here, and anything
-- unrecognised is treated as unknown rather than guessed.

create or replace function public.au_state_code(p text)
returns text language sql immutable set search_path = '' as $$
  select case upper(regexp_replace(btrim(coalesce(p, '')), '[^A-Za-z ]', '', 'g'))
    when 'NSW' then 'NSW' when 'NEW SOUTH WALES' then 'NSW'
    when 'VIC' then 'VIC' when 'VICTORIA' then 'VIC'
    when 'QLD' then 'QLD' when 'QUEENSLAND' then 'QLD'
    when 'SA' then 'SA' when 'SOUTH AUSTRALIA' then 'SA'
    when 'WA' then 'WA' when 'WESTERN AUSTRALIA' then 'WA'
    when 'TAS' then 'TAS' when 'TASMANIA' then 'TAS'
    when 'NT' then 'NT' when 'NORTHERN TERRITORY' then 'NT'
    when 'ACT' then 'ACT' when 'AUSTRALIAN CAPITAL TERRITORY' then 'ACT'
    else null end;
$$;
revoke all on function public.au_state_code(text) from public;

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
  where mp.listed;
$$;

create or replace function public.marketplace_listing(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b record; mp record;
begin
  select id, name, slug, timezone, phone into b from public.businesses where slug = lower(btrim(p_slug)) and status = 'active';
  if not found then return null; end if;
  select * into mp from public.marketplace_profiles where business_id = b.id and listed;
  if not found then return null; end if;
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
