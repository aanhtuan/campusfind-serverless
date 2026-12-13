begin;

-- For FOUND, the holder's approval and the claimant's explicit confirmation
-- are separate decisions. For LOST, the owner submits proof and the holder verifies it.
alter table public.claims add column owner_confirmed_at timestamptz;

alter function campusfind_private.run_workflow(text,jsonb) rename to run_workflow_verified_match;
revoke all on function campusfind_private.run_workflow_verified_match(text,jsonb)
  from public, anon, authenticated, service_role;

create function campusfind_private.run_workflow(p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  item public.items%rowtype;
  claim public.claims%rowtype;
  target uuid;
begin
  if p_action in ('confirm_claim_owner','propose_handover','accept_handover',
      'request_change','confirm_return','share_contact') then
    if actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
    target := (p_data->>'claim_id')::uuid;
    select i.* into item from public.items i join public.claims c on c.item_id=i.id
      where c.id=target for update of i;
    select * into claim from public.claims where id=target for update;
    if not found or (actor<>item.reporter_id and actor<>claim.claimant_id) then
      raise exception 'Claim unavailable' using errcode='42501';
    end if;
    if p_action='confirm_claim_owner' then
      if p_data is distinct from jsonb_build_object('claim_id',p_data->'claim_id')
        or item.type<>'FOUND' or claim.status<>'APPROVED' or item.status<>'IN_PROGRESS'
        or actor<>claim.claimant_id then
        raise exception 'Only the recipient can confirm the approved claim' using errcode='42501';
      end if;
      if claim.owner_confirmed_at is null then
        update public.claims set owner_confirmed_at=now() where id=claim.id;
      end if;
      return jsonb_build_object('id',claim.id);
    end if;
    if item.type='FOUND' and claim.owner_confirmed_at is null then
      raise exception 'Both parties must confirm the match before coordination' using errcode='42501';
    end if;
  end if;
  return campusfind_private.run_workflow_verified_match(p_action,p_data);
end;
$$;
revoke all on function campusfind_private.run_workflow(text,jsonb) from public, anon, authenticated, service_role;
grant execute on function campusfind_private.run_workflow(text,jsonb) to authenticated;
create or replace function public.campusfind_workflow(p_action text,p_data jsonb)
returns jsonb language sql security invoker set search_path = '' as $$
  select campusfind_private.run_workflow(p_action,p_data);
$$;

-- Preserve access to completed history. Existing active conversations unlock
-- once their recipient confirms, without altering their messages or schedule.
create function campusfind_private.can_read_claim_coordination(p_claim uuid)
returns boolean language sql stable security invoker set search_path = '' as $$
  select campusfind_private.claim_participant(p_claim) and exists (
    select 1 from public.claims c join public.items i on i.id=c.item_id
    where c.id=p_claim and c.status='APPROVED' and (
      (i.type='LOST' and c.ownership_verified_at is not null)
      or (i.type='FOUND' and (c.owner_confirmed_at is not null or i.status in ('RESOLVED','CLOSED')))
    )
  )
$$;
revoke all on function campusfind_private.can_read_claim_coordination(uuid) from public, anon, authenticated, service_role;
grant execute on function campusfind_private.can_read_claim_coordination(uuid) to authenticated;
alter policy claim_messages_participant_read on public.claim_messages
  using (campusfind_private.can_read_claim_coordination(claim_id));
alter policy handovers_participants on public.handovers
  using (campusfind_private.can_read_claim_coordination(claim_id));

alter function campusfind_private.send_claim_message(uuid,uuid,text) rename to send_verified_claim_message;
revoke all on function campusfind_private.send_verified_claim_message(uuid,uuid,text)
  from public, anon, authenticated, service_role;

create function campusfind_private.send_claim_message(p_claim uuid,p_request uuid,p_body text)
returns bigint language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.claims c join public.items i on i.id=c.item_id
    where c.id=p_claim and c.status='APPROVED'
      and auth.uid() in (c.claimant_id, i.reporter_id)
      and (i.type='LOST' or c.owner_confirmed_at is not null)
  ) then raise exception 'Conversation unavailable' using errcode='42501'; end if;
  return campusfind_private.send_verified_claim_message(p_claim,p_request,p_body);
end;
$$;
revoke all on function campusfind_private.send_claim_message(uuid,uuid,text) from public, anon, authenticated, service_role;
grant execute on function campusfind_private.send_claim_message(uuid,uuid,text) to authenticated;
create or replace function public.campusfind_send_claim_message(p_claim uuid,p_request uuid,p_body text)
returns bigint language sql security invoker set search_path = '' as $$
  select campusfind_private.send_claim_message(p_claim,p_request,p_body);
$$;

alter table public.claim_messages add column appointment_revision integer
  check (appointment_revision is null or (kind='PROPOSED' and appointment_revision>0));

-- Keep each proposal as its own card. Only the current revision can be answered.
create or replace function campusfind_private.log_claim_appointment()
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
    insert into public.claim_messages(claim_id,kind,meeting_at,location,appointment_revision)
      values(new.claim_id,event_kind,
        case when event_kind='PROPOSED' then new.meeting_at end,
        case when event_kind='PROPOSED' then new.location end,
        case when event_kind='PROPOSED' then new.revision end);
  end if;
  return new;
end;
$$;

notify pgrst, 'reload schema';
commit;
