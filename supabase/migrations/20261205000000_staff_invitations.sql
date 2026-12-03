-- Staff invitations and team management (ADR 0012). Owners and managers invite people by email
-- and choose their role; the invitee joins by signing in (or signing up) with that address. Owners
-- and managers change roles and remove people. Only owners create or change owners, and a business
-- always keeps at least one active owner.
--
-- The invite link carries a random token; only its SHA-256 hash is stored, so neither a database
-- read nor a leaked backup can be turned into a working link. A new invite to the same address
-- replaces the old one (that is how "resend" works, with a fresh link).

create table public.business_invitations (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses on delete cascade,
  email         extensions.citext not null check (char_length(email::text) between 3 and 254),
  role          public.business_role not null,
  display_name  text check (display_name is null or char_length(display_name) between 1 and 80),
  token_hash    text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by    uuid references auth.users on delete set null,
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null default now() + interval '7 days',
  accepted_at   timestamptz,
  accepted_by   uuid references auth.users on delete set null,
  revoked_at    timestamptz
);
create index business_invitations_business_idx on public.business_invitations (business_id, created_at desc);
create unique index business_invitations_pending_uidx on public.business_invitations (business_id, email) where accepted_at is null and revoked_at is null;
create index business_invitations_invited_by_idx on public.business_invitations (invited_by);
create index business_invitations_accepted_by_idx on public.business_invitations (accepted_by);
alter table public.business_invitations enable row level security;
-- Owners and managers see their business's invitations (never the token hash: column grants below).
create policy business_invitations_select_admin on public.business_invitations for select to authenticated
  using (public.has_business_role(business_id, array['owner', 'manager']::public.business_role[]));
revoke all on public.business_invitations from anon, authenticated;
grant select (id, business_id, email, role, display_name, invited_by, created_at, expires_at, accepted_at, revoked_at) on public.business_invitations to authenticated;

-- Invites someone (or re-invites, replacing a pending invite to the same address). Owners and
-- managers; only owners invite owners. The app makes the token and passes its hash.
create or replace function public.create_invitation(p_business uuid, p_email text, p_role public.business_role, p_display_name text, p_token_hash text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); mail text := lower(btrim(coalesce(p_email, ''))); inv uuid;
begin
  if not public.has_business_role(p_business, array['owner', 'manager']::public.business_role[]) then raise exception 'not_found' using errcode = 'P0002'; end if;
  if not exists (select 1 from public.businesses where id = p_business and status = 'active') then raise exception 'not_found' using errcode = 'P0002'; end if;
  if p_role = 'owner' and not public.has_business_role(p_business, array['owner']::public.business_role[]) then raise exception 'owner_only' using errcode = '42501'; end if;
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(mail) > 254 then raise exception 'invalid_email' using errcode = '22023'; end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid_token' using errcode = '22023'; end if;
  if exists (select 1 from public.business_members m join auth.users u on u.id = m.user_id
             where m.business_id = p_business and m.status = 'active' and lower(u.email) = mail) then
    raise exception 'already_member' using errcode = '22023';
  end if;
  -- Fair use: 30 invitations a day per business.
  if (select count(*) from public.business_invitations where business_id = p_business and created_at > now() - interval '1 day') >= 30 then
    raise exception 'rate_limited' using errcode = '22023';
  end if;
  update public.business_invitations set revoked_at = now() where business_id = p_business and email = mail and accepted_at is null and revoked_at is null;
  insert into public.business_invitations (business_id, email, role, display_name, token_hash, invited_by)
  values (p_business, mail, p_role, nullif(btrim(left(p_display_name, 80)), ''), p_token_hash, uid) returning id into inv;
  insert into public.audit_log (business_id, actor_id, action, entity, entity_id) values (p_business, uid, 'team.invited', 'invitation', inv::text);
  return inv;
end;
$$;
revoke all on function public.create_invitation(uuid, text, public.business_role, text, text) from public, anon;
grant execute on function public.create_invitation(uuid, text, public.business_role, text, text) to authenticated;

-- Cancels a pending invitation. Owners and managers; only owners cancel an owner invitation.
create or replace function public.revoke_invitation(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare i record;
begin
  select * into i from public.business_invitations where id = p_id for update;
  if not found or not public.has_business_role(i.business_id, array['owner', 'manager']::public.business_role[]) then raise exception 'not_found' using errcode = 'P0002'; end if;
  if i.role = 'owner' and not public.has_business_role(i.business_id, array['owner']::public.business_role[]) then raise exception 'owner_only' using errcode = '42501'; end if;
  if i.accepted_at is not null or i.revoked_at is not null then raise exception 'no_longer_pending' using errcode = '22023'; end if;
  update public.business_invitations set revoked_at = now() where id = p_id;
  insert into public.audit_log (business_id, actor_id, action, entity, entity_id) values (i.business_id, auth.uid(), 'team.invitation_revoked', 'invitation', p_id::text);
end;
$$;
revoke all on function public.revoke_invitation(uuid) from public, anon;
grant execute on function public.revoke_invitation(uuid) to authenticated;

-- What an invite link is for, for the page it opens. Anyone holding the link may see it (the
-- token is the secret); null when there's no such invitation.
create or replace function public.invitation_preview(p_token_hash text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'businessName', b.name,
    'role', i.role,
    'email', i.email,
    'inviterName', (select coalesce(nullif(btrim(m.display_name), ''), 'The team') from public.business_members m where m.business_id = i.business_id and m.user_id = i.invited_by),
    'expiresAt', i.expires_at,
    'status', case when i.accepted_at is not null then 'accepted' when i.revoked_at is not null then 'revoked'
                   when b.status <> 'active' then 'closed' when i.expires_at <= now() then 'expired' else 'pending' end
  )
  from public.business_invitations i join public.businesses b on b.id = i.business_id
  where i.token_hash = p_token_hash;
$$;
revoke all on function public.invitation_preview(text) from public;
grant execute on function public.invitation_preview(text) to anon, authenticated;

-- Joins the business: the signed-in person's verified email must be the invited address. A former
-- member (suspended) is reinstated with the new role. Returns the business slug.
create or replace function public.accept_invitation(p_token_hash text)
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); mail text; full_name text; i record; b record; name text;
begin
  if uid is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  select * into i from public.business_invitations where token_hash = p_token_hash for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  select * into b from public.businesses where id = i.business_id;
  if i.accepted_at is not null or i.revoked_at is not null or b.status <> 'active' then raise exception 'no_longer_pending' using errcode = '22023'; end if;
  if i.expires_at <= now() then raise exception 'expired' using errcode = '22023'; end if;
  select lower(u.email), nullif(btrim(p.full_name), '') into mail, full_name
  from auth.users u left join public.profiles p on p.id = u.id where u.id = uid and u.email_confirmed_at is not null;
  if mail is null then raise exception 'email_unverified' using errcode = '28000'; end if;
  if mail <> lower(i.email::text) then raise exception 'wrong_account' using errcode = '42501'; end if;
  name := left(coalesce(i.display_name, full_name, split_part(mail, '@', 1)), 80);
  insert into public.business_members (business_id, user_id, role, status, display_name)
  values (i.business_id, uid, i.role, 'active', name)
  on conflict (business_id, user_id) do update set role = excluded.role, status = 'active';
  update public.business_invitations set accepted_at = now(), accepted_by = uid where id = i.id;
  insert into public.audit_log (business_id, actor_id, action, entity, entity_id) values (i.business_id, uid, 'team.joined', 'invitation', i.id::text);
  perform public.notify(i.invited_by, i.business_id, 'staff', 'invitation_accepted', jsonb_build_object('memberName', name, 'role', i.role, 'businessName', b.name, 'businessSlug', b.slug), i.id::text);
  return b.slug;
end;
$$;
revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;

-- The rules for changing someone else's membership: owners and managers only; never yourself;
-- only owners touch owners or make owners. Internal.
create or replace function public.check_member_change(p_member public.business_members, p_new_role public.business_role)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_business_role(p_member.business_id, array['owner', 'manager']::public.business_role[]) then raise exception 'not_found' using errcode = 'P0002'; end if;
  if p_member.user_id = auth.uid() then raise exception 'not_yourself' using errcode = '22023'; end if;
  if (p_member.role = 'owner' or p_new_role = 'owner') and not public.has_business_role(p_member.business_id, array['owner']::public.business_role[]) then
    raise exception 'owner_only' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.check_member_change(public.business_members, public.business_role) from public, anon, authenticated, service_role;

-- Changes a team member's role.
create or replace function public.set_member_role(p_member uuid, p_role public.business_role)
returns void language plpgsql security definer set search_path = '' as $$
declare m public.business_members;
begin
  select * into m from public.business_members where id = p_member for update;
  if not found or m.status <> 'active' or m.user_id is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  perform public.check_member_change(m, p_role);
  if m.role = p_role then return; end if;
  update public.business_members set role = p_role where id = p_member;
  insert into public.audit_log (business_id, actor_id, action, entity, entity_id) values (m.business_id, auth.uid(), 'team.role_changed', 'member', p_member::text);
end;
$$;
revoke all on function public.set_member_role(uuid, public.business_role) from public, anon;
grant execute on function public.set_member_role(uuid, public.business_role) to authenticated;

-- Removes someone from the team. The membership is suspended, not deleted, so past appointments
-- keep their groomer; they can be invited back later.
create or replace function public.remove_member(p_member uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare m public.business_members;
begin
  select * into m from public.business_members where id = p_member for update;
  if not found or m.status <> 'active' then raise exception 'not_found' using errcode = 'P0002'; end if;
  perform public.check_member_change(m, m.role);
  update public.business_members set status = 'suspended' where id = p_member;
  insert into public.audit_log (business_id, actor_id, action, entity, entity_id) values (m.business_id, auth.uid(), 'team.removed', 'member', p_member::text);
end;
$$;
revoke all on function public.remove_member(uuid) from public, anon;
grant execute on function public.remove_member(uuid) to authenticated;
