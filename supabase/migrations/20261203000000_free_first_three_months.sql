-- Introductory offer (ADR 0007, amending ADR 0004): no service fee for a salon's first 3 months,
-- counted from when the business was created on Lyra Pet; 5% (GST included) after that.
-- The database decides the rate, so a caller can't choose a cheaper one.

-- When the fee-free period ends. Calendar months in UTC (31 Nov is clamped to the end of
-- the month, e.g. created 30 November -> free until 28 February). businesses.created_at
-- can't be changed by members (no update grant), so the period can't be extended.
create or replace function public.fee_free_until(p_business uuid)
returns timestamptz language sql stable security definer set search_path = '' as $$
  select (b.created_at at time zone 'UTC' + interval '3 months') at time zone 'UTC'
  from public.businesses b where b.id = p_business;
$$;
-- Server only (service role): it reveals when a business joined. record_checkout uses it as definer.
revoke all on function public.fee_free_until(uuid) from public, anon, authenticated;
grant execute on function public.fee_free_until(uuid) to service_role;

-- The service fee in basis points for a payment taken now: 0 during the free period, then 500.
create or replace function public.service_fee_bps(p_business uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select case when now() < public.fee_free_until(p_business) then 0 else 500 end;
$$;
revoke all on function public.service_fee_bps(uuid) from public, anon, authenticated;
grant execute on function public.service_fee_bps(uuid) to service_role;

-- Same as before, except the fee must be the salon's current rate (was: always 500).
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
  values (r.business_id, r.id, r.customer_id, r.estimate_cents, round(r.estimate_cents * p_fee_bps / 10000.0)::int, acct, p_session)
  returning id into pid;
  return pid;
end;
$$;
revoke all on function public.record_checkout(uuid, text, integer) from public, anon;
grant execute on function public.record_checkout(uuid, text, integer) to authenticated;
