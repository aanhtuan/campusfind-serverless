begin;

create table public.claim_messages (
  id bigint generated always as identity primary key,
  claim_id uuid not null references public.claims(id) on delete cascade,
  sender_id uuid references public.profiles(id),
  request_id uuid,
  kind text not null check (kind in (
    'MESSAGE','PROPOSED','ACCEPTED','CHANGE_REQUESTED','CONFIRMED','ISSUE_OPENED','ISSUE_RESOLVED'
  )),
  body text,
  meeting_at timestamptz,
  location text,
  created_at timestamptz not null default clock_timestamp(),
  check (
    (kind='MESSAGE' and sender_id is not null and request_id is not null
      and body is not null and char_length(body) between 1 and 1000
      and body ~ '[^[:space:]]')
    or (kind<>'MESSAGE' and sender_id is null and request_id is null and body is null)
  ),
  check (
    (kind='PROPOSED' and meeting_at is not null and location is not null)
    or (kind<>'PROPOSED' and meeting_at is null and location is null)
  ),
  unique (claim_id, sender_id, request_id)
);
create index claim_messages_history on public.claim_messages (claim_id,id desc);
create index claim_messages_sender_recent on public.claim_messages (claim_id,sender_id,created_at desc)
  where kind='MESSAGE';
alter table public.claim_messages enable row level security;
revoke all on public.claim_messages from public, anon, authenticated, service_role;
grant select on public.claim_messages to authenticated;

-- Eligibility is tied to the verified match, without any administrator bypass.
create policy claim_messages_participant_read on public.claim_messages for select to authenticated
  using (campusfind_private.claim_participant(claim_id) and exists (
    select 1 from public.claims c join public.items i on i.id=c.item_id
    where c.id=claim_messages.claim_id and c.status='APPROVED'
      and (i.type='FOUND' or c.ownership_verified_at is not null)
  ));

create function campusfind_private.send_claim_message(p_claim uuid,p_request uuid,p_body text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  item public.items%rowtype;
  claim public.claims%rowtype;
  existing public.claim_messages%rowtype;
  message_id bigint;
  message text := regexp_replace(p_body, '^[[:space:]]+|[[:space:]]+$', '', 'g');
begin
  if actor is null or not campusfind_private.claim_participant(p_claim) then
    raise exception 'Conversation unavailable' using errcode='42501';
  end if;
  if p_request is null or message is null or char_length(message) not between 1 and 1000 then
    raise exception 'Invalid message' using errcode='22023';
  end if;
  -- Serialize with the existing workflow: lock the item before the claim.
  select i.* into item from public.items i
    join public.claims c on c.item_id=i.id where c.id=p_claim for update of i;
  select * into claim from public.claims where id=p_claim for update;
  if not found or claim.status<>'APPROVED' or (item.type='LOST' and claim.ownership_verified_at is null)
    or (actor<>item.reporter_id and actor<>claim.claimant_id) then
    raise exception 'Conversation unavailable' using errcode='42501';
  end if;
  select * into existing from public.claim_messages
    where claim_id=p_claim and sender_id=actor and request_id=p_request;
  if found then
    if existing.body=message then return existing.id; end if;
    raise exception 'Request conflict' using errcode='22023';
  end if;
  if item.status<>'IN_PROGRESS' or exists (
    select 1 from public.profiles where id=actor and limited_until>clock_timestamp()
  ) then
    raise exception 'Conversation is read only for this account' using errcode='42501';
  end if;
  if (select count(*) from public.claim_messages where claim_id=p_claim and sender_id=actor
    and kind='MESSAGE' and created_at>clock_timestamp()-interval '1 minute') >= 20 then
    raise exception 'Too many messages' using errcode='54000';
  end if;
  insert into public.claim_messages(claim_id,sender_id,request_id,kind,body)
    values(p_claim,actor,p_request,'MESSAGE',message) returning id into message_id;
  return message_id;
end;
$$;

create function public.campusfind_send_claim_message(p_claim uuid,p_request uuid,p_body text)
returns bigint language sql security invoker set search_path = '' as $$
  select campusfind_private.send_claim_message(p_claim,p_request,p_body);
$$;
revoke all on function campusfind_private.send_claim_message(uuid,uuid,text),
  public.campusfind_send_claim_message(uuid,uuid,text) from public, anon, authenticated, service_role;
grant execute on function campusfind_private.send_claim_message(uuid,uuid,text),
  public.campusfind_send_claim_message(uuid,uuid,text) to authenticated;

-- Record actual workflow changes in the same transaction as the appointment.
-- User messages cannot author system events.
create function campusfind_private.log_claim_appointment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare event_kind text;
begin
  if tg_op='INSERT' then event_kind := 'PROPOSED';
  elsif new.revision<>old.revision and not new.change_requested then event_kind := 'PROPOSED';
  elsif new.change_requested and not old.change_requested then event_kind := 'CHANGE_REQUESTED';
  elsif new.accepted_at is not null and old.accepted_at is null then event_kind := 'ACCEPTED';
  elsif (new.reporter_confirmed_at is not null and old.reporter_confirmed_at is null)
    or (new.claimant_confirmed_at is not null and old.claimant_confirmed_at is null) then
    event_kind := 'CONFIRMED';
  end if;
  if event_kind is not null then
    insert into public.claim_messages(claim_id,kind,meeting_at,location)
      values(new.claim_id,event_kind,
        case when event_kind='PROPOSED' then new.meeting_at end,
        case when event_kind='PROPOSED' then new.location end);
  end if;
  return new;
end;
$$;
create trigger handover_conversation_event after insert or update on public.handovers
  for each row execute function campusfind_private.log_claim_appointment();

create function campusfind_private.log_claim_chat_issue()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op='INSERT' then
    insert into public.claim_messages(claim_id,kind) values(new.claim_id,'ISSUE_OPENED');
  elsif new.status='RESOLVED' and old.status<>'RESOLVED' then
    insert into public.claim_messages(claim_id,kind) values(new.claim_id,'ISSUE_RESOLVED');
  end if;
  return new;
end;
$$;
create trigger issue_conversation_event after insert or update on public.workflow_issues
  for each row execute function campusfind_private.log_claim_chat_issue();
revoke all on function campusfind_private.log_claim_appointment(),
  campusfind_private.log_claim_chat_issue() from public, anon, authenticated, service_role;

commit;
