begin;

alter table public.items add column moderation_hidden_at timestamptz;
create index items_moderation_hidden_idx on public.items(moderation_hidden_at desc, id) where moderation_hidden_at is not null;

create table public.item_violation_reports (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete restrict,
  submitted_by uuid not null references public.profiles(id) on delete restrict,
  reason text not null check (reason in ('SPAM', 'INAPPROPRIATE', 'PERSONAL_DATA', 'OTHER')),
  note text check (length(note) between 1 and 500),
  status text not null default 'PENDING' check (status in ('PENDING', 'DISMISSED', 'ACTIONED')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references public.profiles(id) on delete restrict,
  check ((status = 'PENDING' and decided_at is null and decided_by is null)
      or (status <> 'PENDING' and decided_at is not null and decided_by is not null))
);
create unique index item_violation_one_pending on public.item_violation_reports(item_id, submitted_by) where status = 'PENDING';
create index item_violation_queue on public.item_violation_reports(status, created_at desc, id);
create index item_violation_item_history on public.item_violation_reports(item_id, created_at desc, id);

create table public.item_moderation_events (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete restrict,
  moderator_id uuid not null references public.profiles(id) on delete restrict,
  action text not null check (action in ('HIDE', 'RESTORE')),
  note text not null check (length(btrim(note)) between 1 and 300),
  created_at timestamptz not null default now()
);
create index item_moderation_event_history on public.item_moderation_events(item_id, created_at desc, id);

alter table public.item_violation_reports enable row level security;
alter table public.item_moderation_events enable row level security;
revoke all on public.item_violation_reports, public.item_moderation_events from public, anon, authenticated, service_role;
grant select on public.item_violation_reports, public.item_moderation_events to authenticated;
create policy violation_admin_read on public.item_violation_reports for select to authenticated using ((select campusfind_private.is_admin()));
create policy moderation_events_admin_read on public.item_moderation_events for select to authenticated using ((select campusfind_private.is_admin()));

alter policy items_public_read on public.items using (moderation_hidden_at is null and status in ('OPEN','IN_PROGRESS'));
alter policy items_member_read on public.items using (
  (moderation_hidden_at is null and status in ('OPEN','IN_PROGRESS'))
  or reporter_id=(select auth.uid()) or campusfind_private.item_claimant(id)
  or ((select campusfind_private.is_admin()) and (
    moderation_hidden_at is not null or exists (select 1 from public.item_violation_reports v where v.item_id=items.id)
  ))
);

-- New claim and LOST response inserts share this lock with visibility changes.
-- Existing claims and handovers keep their status and participant access.
create function campusfind_private.guard_hidden_item_claim()
returns trigger language plpgsql security definer set search_path = '' as $$
declare hidden_at timestamptz;
begin
  select i.moderation_hidden_at into hidden_at from public.items i where i.id=new.item_id for update;
  if hidden_at is not null then
    raise exception 'Item is hidden by moderation' using errcode='42501';
  end if;
  return new;
end;
$$;
create trigger claims_moderation_guard before insert on public.claims
for each row execute function campusfind_private.guard_hidden_item_claim();
revoke all on function campusfind_private.guard_hidden_item_claim() from public, anon, authenticated, service_role;

create function campusfind_private.submit_violation(p_item uuid,p_reason text,p_note text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); item public.items%rowtype;
begin
  if actor is null or not exists (select 1 from public.profiles p where p.id=actor) then
    raise exception 'Verified member required' using errcode='42501';
  end if;
  if p_reason is null or p_reason not in ('SPAM','INAPPROPRIATE','PERSONAL_DATA','OTHER') or length(btrim(p_note))>500 then
    raise exception 'Invalid violation report' using errcode='22023';
  end if;
  select * into item from public.items where id=p_item for update;
  if not found or item.moderation_hidden_at is not null or item.status not in ('OPEN','IN_PROGRESS') or item.reporter_id=actor then
    raise exception 'Item cannot be reported' using errcode='42501';
  end if;
  insert into public.item_violation_reports(item_id,submitted_by,reason,note)
    values(p_item,actor,p_reason,nullif(btrim(p_note),''))
    on conflict (item_id,submitted_by) where status='PENDING' do nothing;
  return found;
end;
$$;

create function campusfind_private.dismiss_violation(p_report uuid,p_item uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not campusfind_private.is_admin() then raise exception 'Admin required' using errcode='42501'; end if;
  perform 1 from public.items where id=p_item for update;
  update public.item_violation_reports set status='DISMISSED',decided_by=auth.uid(),decided_at=now()
    where id=p_report and item_id=p_item and status='PENDING';
  return found;
end;
$$;

create function campusfind_private.moderate_item(p_item uuid,p_hidden boolean,p_note text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare item public.items%rowtype; cutoff timestamptz := now();
begin
  if not campusfind_private.is_admin() then raise exception 'Admin required' using errcode='42501'; end if;
  if p_hidden is null or p_note is null or length(btrim(p_note)) not between 1 and 300 then
    raise exception 'Enter a moderation reason' using errcode='22023';
  end if;
  select * into item from public.items where id=p_item for update;
  if not found or p_hidden=(item.moderation_hidden_at is not null)
    or (p_hidden and item.status not in ('OPEN','IN_PROGRESS')) then return false; end if;
  update public.items set moderation_hidden_at=case when p_hidden then cutoff else null end where id=p_item;
  insert into public.item_moderation_events(item_id,moderator_id,action,note)
    values(p_item,auth.uid(),case when p_hidden then 'HIDE' else 'RESTORE' end,btrim(p_note));
  if p_hidden then
    update public.item_violation_reports set status='ACTIONED',decided_by=auth.uid(),decided_at=cutoff
      where item_id=p_item and status='PENDING';
  end if;
  return true;
end;
$$;

create function public.campusfind_submit_violation(p_item uuid,p_reason text,p_note text)
returns boolean language sql security invoker set search_path = '' as $$
  select campusfind_private.submit_violation(p_item,p_reason,p_note);
$$;
create function public.campusfind_dismiss_violation(p_report uuid,p_item uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select campusfind_private.dismiss_violation(p_report,p_item);
$$;
create function public.campusfind_moderate_item(p_item uuid,p_hidden boolean,p_note text)
returns boolean language sql security invoker set search_path = '' as $$
  select campusfind_private.moderate_item(p_item,p_hidden,p_note);
$$;
revoke all on function
  campusfind_private.submit_violation(uuid,text,text), campusfind_private.dismiss_violation(uuid,uuid),
  campusfind_private.moderate_item(uuid,boolean,text), public.campusfind_submit_violation(uuid,text,text),
  public.campusfind_dismiss_violation(uuid,uuid), public.campusfind_moderate_item(uuid,boolean,text)
  from public, anon, authenticated, service_role;
grant execute on function
  campusfind_private.submit_violation(uuid,text,text), campusfind_private.dismiss_violation(uuid,uuid),
  campusfind_private.moderate_item(uuid,boolean,text), public.campusfind_submit_violation(uuid,text,text),
  public.campusfind_dismiss_violation(uuid,uuid), public.campusfind_moderate_item(uuid,boolean,text)
  to authenticated;

create or replace function campusfind_private.actor_labels(p_item_ids uuid[], p_claim_ids uuid[])
returns table (
  scope_type text, scope_id uuid, reporter_id uuid, reporter_display_name text,
  respondent_id uuid, respondent_display_name text, claim_id uuid
) language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := auth.uid();
begin
  if actor is null or not exists (select 1 from public.profiles p where p.id=actor) then
    raise exception 'Verified member required' using errcode='42501';
  end if;
  if coalesce(cardinality(p_item_ids),0)>40 or coalesce(cardinality(p_claim_ids),0)>40 then
    raise exception 'At most 40 reports and 40 claims' using errcode='22023';
  end if;
  return query
    select 'item'::text, i.id, i.reporter_id, p.display_name,
      c.claimant_id, q.display_name, c.id
    from public.items i join public.profiles p on p.id=i.reporter_id
    left join public.claims c on c.item_id=i.id and c.status='APPROVED'
      and (i.reporter_id=actor or c.claimant_id=actor)
    left join public.profiles q on q.id=c.claimant_id
    where i.id=any(p_item_ids) and (
      (i.moderation_hidden_at is null and i.status in ('OPEN','IN_PROGRESS')) or i.reporter_id=actor or exists (
        select 1 from public.claims mine where mine.item_id=i.id and mine.claimant_id=actor))
    union all
    select 'claim'::text, c.id, i.reporter_id, p.display_name,
      c.claimant_id, q.display_name, c.id
    from public.claims c join public.items i on i.id=c.item_id
    join public.profiles p on p.id=i.reporter_id
    join public.profiles q on q.id=c.claimant_id
    where c.id=any(p_claim_ids) and (i.reporter_id=actor or c.claimant_id=actor);
end;
$$;

commit;
