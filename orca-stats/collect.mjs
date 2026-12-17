import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {existsSync} from 'node:fs';
import {aggregate} from './contract.mjs';
const exec=promisify(execFile);
const bundled='/Applications/Orca.app/Contents/Resources/app.asar.unpacked/out/cli/index.js';
const command=process.env.ORCA_CLI || (existsSync(bundled)?process.execPath:'orca');
const base=!process.env.ORCA_CLI&&command===process.execPath?[bundled]:[];
async function orca(...args){
  const {stdout}=await exec(command,[...base,...args,'--json'],{timeout:5000,maxBuffer:8*1024*1024});
  const parsed=JSON.parse(stdout);
  if(parsed.ok!==true)throw new Error('Orca not reachable');
  return parsed.result;
}
try {
  const [{hosts},primary]=await Promise.all([orca('host','list'),orca('agent','list')]);
  const local=hosts.find(h=>h.kind==='local')?.id;
  const remoteHosts=hosts.filter(h=>h.kind!=='local'&&typeof h.id==='string');
  const initialScope=new Set(primary.hostScope?.hostIds??[]);
  // Never connect or wake a host merely to collect stats.
  const candidates=remoteHosts.filter(h=>h.kind==='ssh'&&h.connected===true&&
    typeof h.selector==='string'&&h.selector.startsWith('ssh:')&&!initialScope.has(h.id));
  const remote=await Promise.all(candidates.map(h=>orca('agent','list','--host',h.selector).catch(()=>null)));
  const data=aggregate([primary,...remote],{local,remotes:remoteHosts.map(h=>h.id)});
  if(!data)throw new Error('Incomplete Orca source');
  const endpoint=process.env.ORCA_STATS_URL;
  if(!endpoint)console.log(JSON.stringify(data));
  else {
    const url=new URL(endpoint);
    if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/stats'||url.search||url.hash||!process.env.ORCA_STATS_WRITE_KEY)throw new Error('Invalid publisher configuration');
    const result=await fetch(url,{
      method:'PUT', redirect:'error',signal:AbortSignal.timeout(8000),
      headers:{'content-type':'application/json',authorization:'Bearer '+process.env.ORCA_STATS_WRITE_KEY},
      body:JSON.stringify(data)
    });
    if(result.status!==204)throw new Error('Snapshot rejected');
    console.log('Orca snapshot accepted');
  }
} catch {
  // Never let CLI error payloads, credentials or account metadata into logs.
  console.error('Unable to obtain or publish a verified Orca snapshot.');
  process.exitCode=1;
}
