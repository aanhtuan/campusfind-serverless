begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_temp;
select no_plan();

insert into auth.users(id,email) values
 ('a1000000-0000-4000-8000-000000000001','moderation-owner@example.invalid'),
 ('a1000000-0000-4000-8000-000000000002','moderation-participant@example.invalid'),
 ('a1000000-0000-4000-8000-000000000003','moderation-outsider@example.invalid'),
 ('a1000000-0000-4000-8000-000000000004','moderation-admin@example.invalid');
update profiles set role='ADMIN' where id='a1000000-0000-4000-8000-000000000004';
insert into items(id,reporter_id,type,title,category,location,event_date) values
 ('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','FOUND','Moderation fixture','Other','Library',current_date),
 ('a2000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000001','FOUND','Dismissal fixture','Other','Library',current_date);
insert into claims(id,item_id,claimant_id,proof_text) values
 ('a3000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000002','Existing private claim evidence for moderation');
insert into item_images(item_id,storage_path) values
 ('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001/a2000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000001.jpg');
insert into storage.objects(bucket_id,name,owner_id) values
 ('item-images','a1000000-0000-4000-8000-000000000001/a2000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000001.jpg','a1000000-0000-4000-8000-000000000001');
select ok(not has_function_privilege('anon','public.campusfind_submit_violation(uuid,text,text)','execute'),'Anonymous cannot report');
select ok(not has_table_privilege('authenticated','public.item_violation_reports','insert'),'No direct client writes to reports');
select ok(not has_column_privilege('authenticated','public.items','moderation_hidden_at','update'),'Direct hidden-state writes denied');

set local role authenticated; set local request.jwt.claim.sub='a1000000-0000-4000-8000-000000000001';
select throws_ok($$select campusfind_submit_violation('a2000000-0000-4000-8000-000000000001','SPAM','self')$$,'42501','Item cannot be reported','Cannot report own post');
set local request.jwt.claim.sub='a1000000-0000-4000-8000-000000000003';
select throws_ok($$select campusfind_submit_violation('a2000000-0000-4000-8000-000000000001','UNKNOWN','')$$,'22023','Invalid violation report','Validates report reasons');
select throws_ok($$select campusfind_submit_violation('a2000000-0000-4000-8000-000000000001','SPAM',repeat('a',501))$$,'22023','Invalid violation report','Bounds report notes');
select ok(campusfind_submit_violation('a2000000-0000-4000-8000-000000000001','INAPPROPRIATE','private report note'),'Member can report visible post');
select ok(not campusfind_submit_violation('a2000000-0000-4000-8000-000000000001','SPAM','duplicate'),'Duplicate pending report is suppressed');
select ok(campusfind_submit_violation('a2000000-0000-4000-8000-000000000002','OTHER','dismiss this'),'Independent post can be reported');
select is((select count(*)::int from item_violation_reports),0,'Violation notes and identities are admin-only');
select throws_ok($$select campusfind_moderate_item('a2000000-0000-4000-8000-000000000001',true,'unauthorized')$$,'42501','Admin required','Members cannot hide posts');
select throws_ok($$select campusfind_dismiss_violation('a3000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001')$$,'42501','Admin required','Members cannot dismiss reports');
set local request.jwt.claim.sub='a1000000-0000-4000-8000-000000000002';
select ok(campusfind_submit_violation('a2000000-0000-4000-8000-000000000001','PERSONAL_DATA','second member'),'Different member can also report post');

set local request.jwt.claim.sub='a1000000-0000-4000-8000-000000000004';
select is((select count(*)::int from item_violation_reports where item_id='a2000000-0000-4000-8000-000000000001'),2,'Admin sees both independently submitted reports');
select ok(campusfind_dismiss_violation((select id from item_violation_reports where item_id='a2000000-0000-4000-8000-000000000002'),'a2000000-0000-4000-8000-000000000002'),'Admin dismisses false report');
select is((select status from item_violation_reports where item_id='a2000000-0000-4000-8000-000000000002'),'DISMISSED','Dismissal is recorded');
select is((select moderation_hidden_at from items where id='a2000000-0000-4000-8000-000000000002'),null::timestamptz,'Dismissing leaves post visible');
select ok(campusfind_moderate_item('a2000000-0000-4000-8000-000000000001',true,'Content violated community rules'),'Admin can hide a post');
select is((select count(*)::int from item_violation_reports where item_id='a2000000-0000-4000-8000-000000000001' and status='ACTIONED'),2,'Hiding resolves all pending reports on the post');
select is((select count(*)::int from item_moderation_events where item_id='a2000000-0000-4000-8000-000000000001' and action='HIDE'),1,'Hiding creates an audit event');
select is((select count(*)::int from claims where item_id='a2000000-0000-4000-8000-000000000001'),0,'Admin cannot read existing private claim');
select is((select count(*)::int from item_images where item_id='a2000000-0000-4000-8000-000000000001'),1,'Admin can inspect image on the moderated post');

set local role anon; set local request.jwt.claim.sub='';
select is((select count(*)::int from items where id='a2000000-0000-4000-8000-000000000001'),0,'Anonymous cannot read hidden post');
set local role authenticated; set local request.jwt.claim.sub='a1000000-0000-4000-8000-000000000003';
select is((select count(*)::int from items where id='a2000000-0000-4000-8000-000000000001'),0,'Unrelated member cannot read hidden post');
select is((select count(*)::int from actor_labels('{a2000000-0000-4000-8000-000000000001}','{}')),0,'Hidden post identity is not leaked by actor labels');
select is((select count(*)::int from item_images where item_id='a2000000-0000-4000-8000-000000000001'),0,'Hidden photo metadata is not accessible to strangers');
select is((select count(*)::int from storage.objects where name like '%a4000000-0000-4000-8000-000000000001.jpg'),0,'Storage policy also blocks hidden photo');
select is((select count(*)::int from item_moderation_events),0,'Moderation audit is admin-only');
select throws_ok($$select campusfind_workflow('submit_claim','{"item_id":"a2000000-0000-4000-8000-000000000001","proof_text":"New private claim on a hidden post","request_id":"a3000000-0000-4000-8000-000000000002"}')$$,'42501','Item is hidden by moderation','New claim on hidden post is blocked in workflow');
set local request.jwt.claim.sub='a1000000-0000-4000-8000-000000000002';
select is((select status from claims where id='a3000000-0000-4000-8000-000000000001'),'PENDING','Existing participant keeps private claim and status');
select is((select count(*)::int from items where id='a2000000-0000-4000-8000-000000000001'),1,'Existing participant retains item for handover');
set local request.jwt.claim.sub='a1000000-0000-4000-8000-000000000001';
select ok((select moderation_hidden_at is not null from items where id='a2000000-0000-4000-8000-000000000001'),'Owner can see moderation state');
set local request.jwt.claim.sub='a1000000-0000-4000-8000-000000000004';
select ok(campusfind_moderate_item('a2000000-0000-4000-8000-000000000001',false,'Reviewed corrected content'),'Admin can restore a hidden post');
select is((select count(*)::int from item_moderation_events where item_id='a2000000-0000-4000-8000-000000000001'),2,'Restore is also audited');
set local role anon; set local request.jwt.claim.sub='';
select is((select count(*)::int from items where id='a2000000-0000-4000-8000-000000000001'),1,'Restored active post is visible again');
reset role;
select * from finish();
rollback;
