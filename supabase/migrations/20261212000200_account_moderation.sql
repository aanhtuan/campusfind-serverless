begin;

alter table public.profiles add column limited_until timestamptz;

create table public.account_moderation_events (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.profiles(id) on delete restrict,
  item_id uuid not null references public.items(id) on delete restrict,
  moderator_id uuid not null references public.profiles(id) on delete restrict,
  action text not null check (action in ('WARN','LIMIT','LIFT')),
  reason text not null check (length(btrim(reason)) between 1 and 300),
  ends_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  check ((action='LIMIT')=(ends_at is not null))
);
create index account_moderation_history on public.account_moderation_events(account_id, created_at desc, id);
create index account_moderation_source on public.account_moderation_events(item_id);
alter table public.account_moderation_events enable row level security;
revoke all on public.account_moderation_events from public, anon, authenticated, service_role;
grant select on public.account_moderation_events to authenticated;
create policy account_moderation_admin_read on public.account_moderation_events for select to authenticated
  using ((select campusfind_private.is_admin()));
create policy items_admin_account_source_read on public.items for select to authenticated
  using ((select campusfind_private.is_admin()) and exists (
    select 1 from public.account_moderation_events e where e.item_id=items.id
  ));

-- Scope admin actions to a post reachable through content moderation. A past
-- action keeps its source reviewable after a post has left the public board.
create function campusfind_private.moderation_source_account(p_item uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select i.reporter_id from public.items i
  where i.id=p_item and (
    i.status in ('OPEN','IN_PROGRESS') or i.moderation_hidden_at is not null
    or exists (select 1 from public.item_violation_reports v where v.item_id=i.id)
    or exists (select 1 from public.account_moderation_events e where e.item_id=i.id)
  );
$$;

create function campusfind_private.review_account(p_item uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if not campusfind_private.is_admin() then raise exception 'Admin required' using errcode='42501'; end if;
  select jsonb_build_object('id',p.id,'display_name',p.display_name,'limited_until',p.limited_until,'item_title',i.title)
  into result from public.profiles p join public.items i on i.id=p_item
  where p.id=campusfind_private.moderation_source_account(p_item) and p.role='USER';
  return result;
end;
$$;

create function campusfind_private.moderated_accounts()
returns table (account_id uuid, item_id uuid, display_name text, limited_until timestamptz, updated_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not campusfind_private.is_admin() then raise exception 'Admin required' using errcode='42501'; end if;
  return query select distinct on (e.account_id) e.account_id,e.item_id,p.display_name,p.limited_until,e.created_at
    from public.account_moderation_events e join public.profiles p on p.id=e.account_id
    where p.role='USER'
    order by e.account_id,e.created_at desc,e.id;
end;
$$;

create function campusfind_private.moderate_account(p_item uuid,p_action text,p_days int,p_reason text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare target public.profiles%rowtype; next_limit timestamptz; stamp timestamptz;
begin
  if not campusfind_private.is_admin() then raise exception 'Admin required' using errcode='42501'; end if;
  if p_action is null or p_action not in ('WARN','LIMIT','LIFT')
    or p_reason is null or length(btrim(p_reason)) not between 1 and 300
    or (p_action='LIMIT' and (p_days is null or p_days not in (1,7,30)))
    or (p_action<>'LIMIT' and p_days is not null) then
    raise exception 'Invalid account moderation action' using errcode='22023';
  end if;
  select * into target from public.profiles where id=campusfind_private.moderation_source_account(p_item) for update;
  if not found or target.role<>'USER' then raise exception 'Account cannot be moderated' using errcode='42501'; end if;
  stamp := clock_timestamp();
  if p_action='LIMIT' then
    if coalesce(target.limited_until>stamp,false) then return false; end if;
    next_limit := stamp + interval '24 hours' * p_days;
    update public.profiles set limited_until=next_limit where id=target.id;
  elsif p_action='LIFT' then
    if not coalesce(target.limited_until>stamp,false) then return false; end if;
    update public.profiles set limited_until=null where id=target.id;
  end if;
  insert into public.account_moderation_events(account_id,item_id,moderator_id,action,reason,ends_at)
    values(target.id,p_item,auth.uid(),p_action,btrim(p_reason),next_limit);
  return true;
end;
$$;

create function campusfind_private.my_moderation_status()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'limited_until', case when p.limited_until>statement_timestamp() then p.limited_until end,
    'limit_reason', case when p.limited_until>statement_timestamp() then (
      select e.reason from public.account_moderation_events e where e.account_id=p.id and e.action='LIMIT' and e.ends_at=p.limited_until
      order by e.created_at desc,e.id limit 1) end,
    'warning', (select jsonb_build_object('reason',e.reason,'created_at',e.created_at)
      from public.account_moderation_events e where e.account_id=p.id and e.action='WARN'
      order by e.created_at desc,e.id limit 1)
  )
  from public.profiles p where p.id=auth.uid();
$$;

-- Enforce at the write boundary so direct API requests and existing sessions
-- cannot bypass a restriction. Existing posts, claims and handovers can still
-- be read and updated through their existing checks.
create function campusfind_private.guard_account_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid := (to_jsonb(new)->>tg_argv[0])::uuid;
begin
  if exists(select 1 from public.profiles p where p.id=actor and p.limited_until>clock_timestamp()) then
    raise exception 'Account temporarily restricted' using errcode='42501';
  end if;
  return new;
end;
$$;
create trigger items_account_guard before insert on public.items
  for each row execute function campusfind_private.guard_account_activity('reporter_id');
create trigger claims_account_guard before insert on public.claims
  for each row execute function campusfind_private.guard_account_activity('claimant_id');
create trigger violations_account_guard before insert on public.item_violation_reports
  for each row execute function campusfind_private.guard_account_activity('submitted_by');

create function public.campusfind_review_account(p_item uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select campusfind_private.review_account(p_item);
$$;
create function public.campusfind_moderated_accounts()
returns table (account_id uuid, item_id uuid, display_name text, limited_until timestamptz, updated_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select * from campusfind_private.moderated_accounts();
$$;
create function public.campusfind_moderate_account(p_item uuid,p_action text,p_days int,p_reason text)
returns boolean language sql security invoker set search_path = '' as $$
  select campusfind_private.moderate_account(p_item,p_action,p_days,p_reason);
$$;
create function public.campusfind_my_moderation_status()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select campusfind_private.my_moderation_status();
$$;
revoke all on function campusfind_private.moderation_source_account(uuid), campusfind_private.guard_account_activity()
  from public, anon, authenticated, service_role;
revoke all on function campusfind_private.review_account(uuid), campusfind_private.moderated_accounts(),
  campusfind_private.moderate_account(uuid,text,int,text), campusfind_private.my_moderation_status(),
  public.campusfind_review_account(uuid), public.campusfind_moderated_accounts(),
  public.campusfind_moderate_account(uuid,text,int,text), public.campusfind_my_moderation_status()
  from public, anon, authenticated, service_role;
grant execute on function campusfind_private.review_account(uuid), campusfind_private.moderated_accounts(),
  campusfind_private.moderate_account(uuid,text,int,text), campusfind_private.my_moderation_status(),
  public.campusfind_review_account(uuid), public.campusfind_moderated_accounts(),
  public.campusfind_moderate_account(uuid,text,int,text), public.campusfind_my_moderation_status()
  to authenticated;
commit;
