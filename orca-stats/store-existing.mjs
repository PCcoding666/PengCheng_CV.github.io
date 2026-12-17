import {createHash,randomUUID} from 'node:crypto';
import {readFile,rename,unlink,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {snapshotState,validateSnapshot} from './contract.mjs';

const MAX=2048;
export async function storeLatest(directory, raw, now=Date.now()) {
  if(typeof raw!=='string'||Buffer.byteLength(raw)>MAX)throw new Error('Invalid size');
  const data=JSON.parse(raw);
  if(snapshotState(data,now)!=='live')throw new Error('Invalid snapshot');
  const to=join(directory,'orca.json');
  const old=await readFile(to,'utf8').catch(error=>{
    if(error.code==='ENOENT')return null;
    throw error;
  });
  if(old!==null) {
    const previous=JSON.parse(old);
    if(validateSnapshot(previous)&&previous.sampledAt>=data.sampledAt)return false;
  }
  const tmp=join(directory,'.'+randomUUID());
  const body=JSON.stringify(data)+'\n';
  try {
    await writeFile(tmp,body,{flag:'wx',mode:0o644});
    await rename(tmp,to);
  } finally {
    await unlink(tmp).catch(error=>{if(error.code!=='ENOENT')throw error;});
  }
  return true;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const data=[];
    let n=0;
    for await(const part of process.stdin){
      n+=part.length;
      if(n>MAX)throw new Error('Invalid size');
      data.push(part);
    }
    const raw=Buffer.concat(data).toString('utf8');
    if(!await storeLatest('/var/lib/orca-public-stats',raw))throw new Error('Out of order');
    console.log('Snapshot accepted',createHash('sha256').update(JSON.stringify(JSON.parse(raw))+'\n').digest('hex'));
  } catch {
    console.error('Orca snapshot was not accepted.');
    process.exitCode=1;
  }
}
