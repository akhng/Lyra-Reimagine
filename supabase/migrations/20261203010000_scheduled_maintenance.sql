-- Scheduled maintenance (ADR 0008): overdue requests used to expire only when salon staff or the
-- requester opened certain pages, so a paid request a salon ignored was never expired or refunded.
-- The tidying moves into one internal function; tidy_booking_requests keeps its permissions, and a
-- service-role-only tidy_all_booking_requests runs it for every business from the scheduled job.

-- Internal: expire due requests of one business. p_requester null = all of the business's
-- requests, otherwise only that customer's. Granted to no client role.
create or replace function public.tidy_requests_internal(p_business uuid, p_requester uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare r record; n integer := 0;
begin
  for r in
    select br.*, coalesce(l.timezone, b.timezone) as tz from public.booking_requests br join public.businesses b on b.id = br.business_id join public.locations l on l.id = br.location_id
    where br.business_id = p_business and br.status in ('awaiting_review', 'open') and (p_requester is null or br.requester_id = p_requester)
    for update of br skip locked
  loop
    if not exists (select 1 from public.request_candidate_starts(r.id) s where s > now()) then
      update public.booking_requests set status = 'expired', accept_deadline = null where id = r.id;
      perform public.log_request_event(r.id, r.business_id, r.status, 'expired', 'The requested time has passed');
      perform public.notify(r.requester_id, r.business_id, 'customer', 'request_expired', public.request_payload(r.id), r.id::text);
      n := n + 1;
    elsif r.status = 'open' and r.accept_deadline is not null and r.accept_deadline < now() then
      update public.booking_requests set status = 'awaiting_review', accept_deadline = null where id = r.id;
      perform public.log_request_event(r.id, r.business_id, 'open', 'awaiting_review', 'No groomer accepted in time');
      perform public.notify_front_desk(r.business_id, 'request_unclaimed', public.request_payload(r.id), r.id::text || ':' || extract(epoch from r.accept_deadline)::bigint);
      n := n + 1;
    end if;
  end loop;
  -- Unpaid drafts are let go after two hours.
  update public.booking_requests set status = 'expired'
  where business_id = p_business and status = 'draft' and created_at < now() - interval '2 hours' and (p_requester is null or requester_id = p_requester);
  return n;
end;
$$;
revoke all on function public.tidy_requests_internal(uuid, uuid) from public, anon, authenticated, service_role;

-- Unchanged behaviour: members tidy all of their business's requests; anyone else only their own.
create or replace function public.tidy_booking_requests(p_business uuid)
returns integer language plpgsql security definer set search_path = '' as $$
begin
  if public.is_business_member(p_business) then
    return public.tidy_requests_internal(p_business, null);
  elsif auth.uid() is not null then
    return public.tidy_requests_internal(p_business, auth.uid());
  end if;
  return 0;
end;
$$;

-- Server only (service role, the scheduled job): tidy every business that has requests waiting.
create or replace function public.tidy_all_booking_requests()
returns integer language plpgsql security definer set search_path = '' as $$
declare b uuid; n integer := 0;
begin
  for b in
    select distinct business_id from public.booking_requests where status in ('awaiting_review', 'open', 'draft')
  loop
    n := n + public.tidy_requests_internal(b, null);
  end loop;
  return n;
end;
$$;
revoke all on function public.tidy_all_booking_requests() from public, anon, authenticated;
grant execute on function public.tidy_all_booking_requests() to service_role;
