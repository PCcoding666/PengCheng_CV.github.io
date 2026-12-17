import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aggregate,validateSnapshot,snapshotState} from './contract.mjs';
import {handle} from './worker.mjs';
const now = 1797495000000;
const snapshot=()=>aggregate([{agents:[
  {orcaSessionId:'raw-id',hostId:'private-mac',state:'working',agent:'codex',title:'private-project'},
  {orcaSessionId:'raw-id',hostId:'private-mac',state:'working',agent:'codex'},
  {orcaSessionId:'b',hostId:'private-mac',state:'waiting',agent:'claude'},
  {orcaSessionId:'c',hostId:'private-ssh',state:'working',agent:'private-tool-label'},
  {orcaSessionId:'d',hostId:'unobserved',state:'working',agent:'qoder'},
],hostScope:{hostIds:['private-mac','private-ssh']},truncated:false}],{local:'private-mac',remotes:['private-ssh','missing-ssh']},now);
test('counts distinct working sessions from covered hosts; exports only approved labels',()=>{
 const v=snapshot();
 assert.deepEqual(v,{version:1,sampledAt:now,total:2,byTool:{Codex:1,Other:1},byLocation:{local:1,remote:1},remoteCoverage:'partial'});
 assert.doesNotMatch(JSON.stringify(v),/private|raw-id|ssh/);
});
test('unknown, absent or truncated local data cannot produce a zero',()=>{
 const opts={local:'mac',remotes:['remote']};
 assert.equal(aggregate([{agents:[],hostScope:{hostIds:['mac']},truncated:true}],opts,now),null);
 assert.equal(aggregate([{agents:[],hostScope:{hostIds:[]},truncated:false}],opts,now),null);
 assert.equal(aggregate([{agents:[],hostScope:{hostIds:['mac']},truncated:false}],opts,now).remoteCoverage,'unavailable');
});
test('snapshot rejects injected fields, mismatched totals and unsupported categories',()=>{
 const v=snapshot();assert.equal(validateSnapshot(v),true);
 assert.equal(validateSnapshot({...v,taskName:'secret'}),false);
 assert.equal(validateSnapshot({...v,total:7}),false);
 assert.equal(validateSnapshot({...v,byTool:{Codex:1,'my private project':1}}),false);
 assert.equal(validateSnapshot({...v,remoteCoverage:'unavailable'}),false);
});
test('distinguishes stale, unavailable, and measured zero',()=>{
 const v=snapshot();assert.equal(snapshotState(v,now+121000),'stale');
 assert.equal(snapshotState(null,now),'unavailable');
 assert.equal(snapshotState(v,now),'live');
 const zero=aggregate([{agents:[],hostScope:{hostIds:['mac','other']},truncated:false}],{local:'mac',remotes:['other']},now);
 assert.equal(zero.total,0);assert.equal(zero.remoteCoverage,'complete');assert.equal(snapshotState(zero,now),'live');
});
test('public read / authorized bounded write; old writes do not replace the newest',async()=>{
 let current=null;
 const store={read:async()=>current,write:async v=>{if(current&&current.sampledAt>=v.sampledAt)return false;current=v;return true;}};
 const request=(method='GET',payload,token)=>new Request('https://test.example/stats',{method,headers:{...(token?{authorization:'Bearer '+token}:{}),'content-type':'application/json'},...(payload?{body:JSON.stringify(payload)}:{})});
 assert.equal((await handle(request(),store,'test-secret',now)).status,404);
 assert.equal((await handle(request('PUT',snapshot(),'wrong'),store,'test-secret',now)).status,401);
 assert.equal((await handle(request('PUT',{...snapshot(),internal:'raw'},'test-secret'),store,'test-secret',now)).status,400);
 assert.equal((await handle(request('PUT',snapshot(),'test-secret'),store,'test-secret',now)).status,204);
 assert.equal((await handle(request('PUT',{...snapshot(),sampledAt:now-1},'test-secret'),store,'test-secret',now)).status,409);
 const read=await handle(request(),store,'test-secret',now);
 assert.equal(read.headers.get('access-control-allow-origin'),'*');assert.deepEqual(await read.json(),snapshot());
});
test('resampling is fresh but never independently attests process liveness',()=>{
 const hosts={local:'mac',remotes:[]};
 const view=state=>[{truncated:false,hostScope:{hostIds:['mac']},agents:[{orcaSessionId:'a',hostId:'mac',agent:'codex',updatedAt:now-900000,state}]}];
 const running=aggregate(view('working'),hosts,now);
 assert.equal(running.total,1);
 assert.equal(snapshotState(running,now),'live');
 assert.equal(snapshotState(running,now+121000),'stale');
 assert.equal(aggregate(view('done'),hosts,now).total,0);
});
