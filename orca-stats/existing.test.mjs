import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {storeLatest} from './store-existing.mjs';

const snapshot=(sampledAt,n)=>({version:1,sampledAt,total:n,
  byTool:n?{Codex:n}:{},byLocation:{local:n,remote:0},remoteCoverage:'unavailable'});
test('writes only the valid snapshot, retains the newest and does not publish temp data',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'orca-existing-test-'));
  try {
    const now=Date.now(), v=snapshot(now,1);
    assert.equal(await storeLatest(dir,JSON.stringify(v),now),true);
    assert.equal(await storeLatest(dir,JSON.stringify(snapshot(now-1,0)),now),false);
    await assert.rejects(storeLatest(dir,JSON.stringify({...v,prompt:'private'}),now));
    await assert.rejects(storeLatest(dir,JSON.stringify(snapshot(now+20000,1)),now));
    assert.deepEqual(await readdir(dir),['orca.json']);
    assert.deepEqual(JSON.parse(await readFile(join(dir,'orca.json'),'utf8')),v);
  } finally {await rm(dir,{force:true,recursive:true});}
});
