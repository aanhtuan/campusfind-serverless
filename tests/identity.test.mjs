import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { actorText, loadActorLabels } = require('../src/features/identity/actors.ts');
const first='10000000-0000-4000-8000-000000000001', second='10000000-0000-4000-8000-000000000002';
const row={scope_type:'claim',scope_id:first,reporter_id:first,reporter_display_name:'Same Name',respondent_id:second,respondent_display_name:'Same Name',claim_id:first};
test('duplicate names remain distinguishable and You belongs to verified viewer only',()=>{
  assert.notEqual(actorText(first,row,first),actorText(second,row,first));
  assert.equal(actorText(first,row,first),'Same Name (Bạn)');
  assert.doesNotMatch(actorText(second,row,first),/Bạn/);
  assert.equal(actorText(second,row,first),'Same Name');
});
test('empty names use a readable label and still mark the current viewer',()=>{
  assert.equal(actorText(first,{...row,reporter_display_name:'  '},first),'Thành viên (Bạn)');
  assert.doesNotMatch(actorText(second,{...row,respondent_display_name:null}),/Same Name/);
});
test('actor lookup batches, deduplicates, bounds scope IDs and sends no arbitrary account lookup',async()=>{
  let received;
  const client={rpc:async(name,args)=>{received={name,args};return {data:[row]};}};
  const result=await loadActorLabels(client,[first,first],Array.from({length:50},(_,i)=>String(i)));
  assert.equal(received.name,'actor_labels');
  assert.deepEqual(received.args.p_item_ids,[first]);
  assert.equal(received.args.p_claim_ids.length,40);
  assert.deepEqual([...result.keys()],['claim:'+first]);
});
test('empty scopes never call transport; unavailable projection leaves IDs usable',async()=>{
  const client={rpc:()=>{throw new Error('must not call');}};
  assert.equal((await loadActorLabels(client)).size,0);
  assert.equal((await loadActorLabels({rpc:async()=>({error:{code:'PGRST202'}})},[first])).size,0);
  assert.equal(actorText(first,undefined,first),'Thành viên (Bạn)');
});

require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename);
const { renderToStaticMarkup } = require('react-dom/server');
const { createElement } = require('react');
const { ClaimActors, ReportActors } = require('../src/features/identity/actor-summary.tsx');
const fixture = {id:first,claimant_id:second,status:'PENDING',owner_proof_submitted_at:null,ownership_verified_at:null,items:{reporter_id:first,type:'FOUND',status:'OPEN'},actors:{...row,reporter_display_name:'Reporter A',respondent_display_name:'Responder B'}};
const render = claim => renderToStaticMarkup(createElement(ClaimActors,{claim,viewerId:first}));
test('FOUND and verified LOST assign each handover role once without showing account codes',()=>{
  const found = {...fixture,status:'APPROVED',items:{...fixture.items,status:'IN_PROGRESS'}};
  const lost = {...found,items:{...found.items,type:'LOST'},ownership_verified_at:'now'};
  const html = render(found);
  assert.match(html,/Người giao đồ<\/dt>\s*<dd[^>]*>Reporter A \(Bạn\)/);
  assert.match(html,/Người nhận đồ<\/dt>\s*<dd[^>]*>Responder B/);
  assert.doesNotMatch(html,/TK#|Người đăng tin|Người gửi yêu cầu/);
  assert.match(render(lost),/Người giao đồ<\/dt>\s*<dd[^>]*>Responder B/);
  assert.match(render(lost),/Người nhận đồ<\/dt>\s*<dd[^>]*>Reporter A \(Bạn\)/);
});
test('pending and rejected claims do not assign delivery roles or imply a successful handover',()=>{
  assert.match(render(fixture),/Bạn cần xem và trả lời yêu cầu/);
  assert.doesNotMatch(render(fixture),/Người giao đồ|Người nhận đồ|đã xác nhận trao nhận/);
  const rejected=render({...fixture,status:'REJECTED',items:{...fixture.items,status:'RESOLVED'}});
  assert.match(rejected,/Yêu cầu không được chấp thuận/);
  assert.doesNotMatch(rejected,/đã xác nhận trao nhận|Người giao đồ/);
  const complete=render({...fixture,status:'APPROVED',items:{...fixture.items,status:'RESOLVED'}});
  assert.match(complete,/Hai bên đã xác nhận trao nhận/);
});

test('unavailable labels do not falsely state no approved match; resolved LOST no longer says expected recipient',()=>{
  const unknown=renderToStaticMarkup(createElement(ReportActors,{item:{...fixture.items,id:first},viewerId:first}));
  assert.doesNotMatch(unknown,/Chưa duyệt/);
  const done=renderToStaticMarkup(createElement(ReportActors,{item:{...fixture.items,id:first,type:'LOST',status:'RESOLVED'},labels:row,viewerId:first}));
  assert.match(done,/đã nhận lại đồ/);
  assert.doesNotMatch(done,/dự kiến/);
});

const {claimNextStep, returnConfirmations}=require('../src/features/identity/progress.ts');
test('unverified LOST tells the viewer which party acts next',()=>{
  const lost={...fixture,status:'APPROVED',items:{...fixture.items,type:'LOST'}};
  assert.match(claimNextStep(lost,first),/Bạn cần gửi bằng chứng/);
  assert.match(claimNextStep(lost,second),/Đang chờ người báo mất gửi bằng chứng/);
  const submitted={...lost,owner_proof_submitted_at:'now'};
  assert.match(claimNextStep(submitted,first),/Đang chờ người giữ đồ kiểm tra/);
  assert.match(claimNextStep(submitted,second),/Bạn cần kiểm tra bằng chứng/);
});
test('handover confirmations distinguish delivery from receipt when custody roles reverse',()=>{
  const handover={reporter_confirmed_at:'now',claimant_confirmed_at:null};
  assert.deepEqual(returnConfirmations(fixture,handover),{delivered:true,received:false});
  const lost={...fixture,items:{...fixture.items,type:'LOST'}};
  assert.deepEqual(returnConfirmations(lost,handover),{delivered:false,received:true});
});

const {workflowStatusLabel}=require('../src/features/workflow/labels.ts');
test('completed accepted match has completion label while rejected competitors keep their own outcome',()=>{
  assert.equal(workflowStatusLabel({...fixture,status:'APPROVED',items:{...fixture.items,status:'RESOLVED'}}),'Đã hoàn tất trao trả');
  assert.equal(workflowStatusLabel({...fixture,status:'REJECTED',items:{...fixture.items,status:'RESOLVED'}}),'Đã từ chối');
});
