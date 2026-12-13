begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_temp;
select no_plan();

insert into auth.users(id,email) values
 ('b1000000-0000-4000-8000-000000000001','account-target@example.invalid'),
 ('b1000000-0000-4000-8000-000000000002','account-member@example.invalid'),
 ('b1000000-0000-4000-8000-000000000003','account-admin@example.invalid');
update profiles set role='ADMIN' where id='b1000000-0000-4000-8000-000000000003';
insert into items(id,reporter_id,type,title,category,location,event_date) values
 ('b2000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001','FOUND','Moderation source','Other','Library',current_date),
 ('b2000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000002','FOUND','Existing handover','Other','Library',current_date),
 ('b2000000-0000-4000-8000-000000000003','b1000000-0000-4000-8000-000000000002','FOUND','New claim target','Other','Library',current_date),
 ('b2000000-0000-4000-8000-000000000004','b1000000-0000-4000-8000-000000000002','LOST','New response target','Other','Library',current_date),
 ('b2000000-0000-4000-8000-000000000005','b1000000-0000-4000-8000-000000000003','FOUND','Admin source','Other','Library',current_date);
insert into claims(id,item_id,claimant_id,proof_text) values
 ('b3000000-0000-4000-8000-000000000001','b2000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000001','Private evidence for the existing handover');
update claims set status='APPROVED', owner_confirmed_at=now() where id='b3000000-0000-4000-8000-000000000001';
update items set status='IN_PROGRESS' where id='b2000000-0000-4000-8000-000000000002';

select ok(not has_function_privilege('anon','public.campusfind_my_moderation_status()','execute'),'Anonymous cannot read member status');
select ok(not has_column_privilege('authenticated','public.profiles','limited_until','update'),'Client cannot change a restriction directly');
select ok(not has_table_privilege('authenticated','public.account_moderation_events','insert'),'Client cannot write audit history directly');
set local role authenticated; set local request.jwt.claim.sub='b1000000-0000-4000-8000-000000000002';
select throws_ok($$select campusfind_moderate_account('b2000000-0000-4000-8000-000000000001','WARN',null,'unauthorized')$$,'42501','Admin required','Regular member cannot moderate accounts');
select throws_ok($$select * from campusfind_moderated_accounts()$$,'42501','Admin required','Member cannot browse reviewed accounts');
select throws_ok($$select campusfind_review_account('b2000000-0000-4000-8000-000000000001')$$,'42501','Admin required','Member cannot inspect another moderation profile');

set local request.jwt.claim.sub='b1000000-0000-4000-8000-000000000003';
select is(campusfind_review_account('b2000000-0000-4000-8000-000000000005'),null::jsonb,'Admin accounts do not appear as targets');
select throws_ok($$select campusfind_moderate_account('b2000000-0000-4000-8000-000000000005','WARN',null,'admin')$$,'42501','Account cannot be moderated','Cannot target an admin');
select throws_ok($$select campusfind_moderate_account('b2000000-0000-4000-8000-000000000001','LIMIT',0,'invalid')$$,'22023','Invalid account moderation action','Rejects unsupported lengths');
select ok(campusfind_moderate_account('b2000000-0000-4000-8000-000000000001','WARN',null,'Caution about repeated spam'),'Admin sends a warning');
select ok(not (campusfind_review_account('b2000000-0000-4000-8000-000000000001') ? 'email'),'Review only exposes operational profile details');
set local request.jwt.claim.sub='b1000000-0000-4000-8000-000000000001';
select is(campusfind_my_moderation_status()->'warning'->>'reason','Caution about repeated spam','Member can see own warning');
select is(campusfind_my_moderation_status()->>'limited_until',null::text,'Warning alone does not restrict activity');
select lives_ok($$insert into items(type,title,category,location,event_date) values ('FOUND','Warning does not block','Other','A',current_date)$$,'Warned member can still post');

set local request.jwt.claim.sub='b1000000-0000-4000-8000-000000000003';
select ok(campusfind_moderate_account('b2000000-0000-4000-8000-000000000001','LIMIT',7,'Repeated spam'),'Admin sets a seven day restriction');
select ok(not campusfind_moderate_account('b2000000-0000-4000-8000-000000000001','LIMIT',1,'stale request'),'Active restriction cannot be overwritten by stale form');
select is((select count(*)::int from campusfind_moderated_accounts() where account_id='b1000000-0000-4000-8000-000000000001'),1,'One row per moderated member across history');
select is((select count(*)::int from account_moderation_events where account_id='b1000000-0000-4000-8000-000000000001'),2,'Both admin decisions are audited');
select is((select count(*)::int from claims where id='b3000000-0000-4000-8000-000000000001'),0,'Account moderation does not grant access to claim evidence');

set local request.jwt.claim.sub='b1000000-0000-4000-8000-000000000001';
select is(campusfind_my_moderation_status()->>'limit_reason','Repeated spam','Restricted member sees the reason');
select ok((campusfind_my_moderation_status()->>'limited_until')::timestamptz > now()+interval '6 days','Restricted member sees expiry');
select is((select count(*)::int from account_moderation_events),0,'Member cannot read admin event rows');
select throws_ok($$insert into items(type,title,category,location,event_date) values ('FOUND','Blocked post','Other','A',current_date)$$,'42501','Account temporarily restricted','New post denied at write boundary');
select throws_ok($$select campusfind_workflow('submit_claim','{"item_id":"b2000000-0000-4000-8000-000000000003","request_id":"b3000000-0000-4000-8000-000000000002","proof_text":"New claimant evidence should be blocked"}')$$,'42501','Account temporarily restricted','New FOUND claim denied');
select throws_ok($$select campusfind_workflow('submit_found_response','{"item_id":"b2000000-0000-4000-8000-000000000004","request_id":"b3000000-0000-4000-8000-000000000003","proof_text":"New finder evidence should be blocked"}')$$,'42501','Account temporarily restricted','New LOST response denied');
select throws_ok($$select campusfind_submit_violation('b2000000-0000-4000-8000-000000000003','SPAM','blocked')$$,'42501','Account temporarily restricted','New violation report denied');
select lives_ok($$select campusfind_workflow('propose_handover',jsonb_build_object('claim_id','b3000000-0000-4000-8000-000000000001','revision',0,'location','Campus security office','meeting_at',now()+interval '1 day'))$$,'Restricted member can continue an existing handover');

set local request.jwt.claim.sub='b1000000-0000-4000-8000-000000000002';
select is(campusfind_my_moderation_status()->>'limit_reason',null::text,'Another member sees no private moderation reason');
set local request.jwt.claim.sub='b1000000-0000-4000-8000-000000000003';
select ok(campusfind_moderate_account('b2000000-0000-4000-8000-000000000001','LIFT',null,'Reviewed and lifted'),'Admin can end restriction early');
set local request.jwt.claim.sub='b1000000-0000-4000-8000-000000000001';
select lives_ok($$select campusfind_submit_violation('b2000000-0000-4000-8000-000000000003','SPAM','allowed again')$$,'Activities resume after lift');
select is((select role from profiles where id='b1000000-0000-4000-8000-000000000001'),'USER','Moderation never changes role');
reset role;
update profiles set limited_until=now()-interval '1 hour' where id='b1000000-0000-4000-8000-000000000001';
update items set status='CLOSED' where id='b2000000-0000-4000-8000-000000000001';
set local role authenticated; set local request.jwt.claim.sub='b1000000-0000-4000-8000-000000000001';
select is(campusfind_my_moderation_status()->>'limited_until',null::text,'Past restriction is not displayed as active');
select lives_ok($$insert into items(type,title,category,location,event_date) values ('FOUND','Post after expiry','Other','A',current_date)$$,'Expiry restores new activity without a scheduled task');
set local request.jwt.claim.sub='b1000000-0000-4000-8000-000000000003';
select is((select count(*)::int from items where id='b2000000-0000-4000-8000-000000000001'),1,'Admin may inspect the archived source of an account action');
select is((select count(*)::int from account_moderation_events where account_id='b1000000-0000-4000-8000-000000000001' and action='LIFT'),1,'Early lift is audited');
reset role;
select * from finish();
rollback;
