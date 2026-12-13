begin;

-- Group repeated events from the same claim. Each recipient has an independent
-- read position, and opening an older event cannot clear one that just arrived.
create table public.claim_activity (
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  claim_id uuid not null references public.claims(id) on delete cascade,
  kind text not null check (kind in ('REQUEST', 'MESSAGE', 'APPOINTMENT')),
  latest_event_id bigint not null,
  seen_event_id bigint not null default 0,
  unread boolean generated always as (latest_event_id > seen_event_id) stored,
  updated_at timestamptz not null default clock_timestamp(),
  primary key (recipient_id, claim_id, kind),
  check (latest_event_id > 0 and seen_event_id between 0 and latest_event_id)
);
create index claim_activity_recipient_recent on public.claim_activity
  (recipient_id, unread desc, updated_at desc, claim_id, kind);
create index claim_activity_claim_cleanup on public.claim_activity (claim_id);
alter table public.claim_activity enable row level security;
revoke all on public.claim_activity from public, anon, authenticated, service_role;
grant select on public.claim_activity to authenticated;
create policy claim_activity_own on public.claim_activity for select to authenticated using (
  recipient_id = (select auth.uid()) and (
    (kind='REQUEST' and campusfind_private.claim_participant(claim_id))
    or (kind<>'REQUEST' and campusfind_private.can_read_claim_coordination(claim_id))
  )
);

create function campusfind_private.record_request_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.claim_activity(recipient_id,claim_id,kind,latest_event_id)
    select i.reporter_id,new.id,'REQUEST',1 from public.items i where i.id=new.item_id;
  return new;
end;
$$;
create trigger claim_received_activity after insert on public.claims
  for each row execute function campusfind_private.record_request_activity();

create function campusfind_private.record_chat_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := case when new.kind='MESSAGE' then new.sender_id else auth.uid() end;
  activity_kind text := case when new.kind='MESSAGE' then 'MESSAGE' else 'APPOINTMENT' end;
begin
  insert into public.claim_activity(recipient_id,claim_id,kind,latest_event_id)
    select case when actor=i.reporter_id then c.claimant_id else i.reporter_id end,
           c.id,activity_kind,new.id
    from public.claims c join public.items i on i.id=c.item_id
    where c.id=new.claim_id and actor in (i.reporter_id,c.claimant_id)
    on conflict (recipient_id,claim_id,kind) do update
    set latest_event_id=excluded.latest_event_id, updated_at=clock_timestamp()
    where excluded.latest_event_id > claim_activity.latest_event_id;
  return new;
end;
$$;
create trigger claim_chat_received_activity after insert on public.claim_messages
  for each row when (new.kind in ('MESSAGE','PROPOSED','ACCEPTED','CHANGE_REQUESTED'))
  execute function campusfind_private.record_chat_activity();
revoke all on function campusfind_private.record_request_activity(), campusfind_private.record_chat_activity()
  from public, anon, authenticated, service_role;

create function campusfind_private.read_claim_activity(p_claim uuid,p_request boolean,p_chat_through bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.claim_activity a
    set seen_event_id=case when a.kind='REQUEST' then a.latest_event_id
                          else least(a.latest_event_id,p_chat_through) end
    where a.recipient_id=auth.uid() and a.claim_id=p_claim and a.unread and (
      (a.kind='REQUEST' and p_request and campusfind_private.claim_participant(p_claim))
      or (a.kind<>'REQUEST' and p_chat_through>a.seen_event_id
        and campusfind_private.can_read_claim_coordination(p_claim))
    );
  return found;
end;
$$;
create function public.campusfind_read_claim_activity(p_claim uuid,p_request boolean,p_chat_through bigint)
returns boolean language sql security invoker set search_path = '' as $$
  select campusfind_private.read_claim_activity(p_claim,p_request,p_chat_through);
$$;
revoke all on function campusfind_private.read_claim_activity(uuid,boolean,bigint),
  public.campusfind_read_claim_activity(uuid,boolean,bigint) from public, anon, authenticated, service_role;
grant execute on function campusfind_private.read_claim_activity(uuid,boolean,bigint),
  public.campusfind_read_claim_activity(uuid,boolean,bigint) to authenticated;

notify pgrst, 'reload schema';
commit;
