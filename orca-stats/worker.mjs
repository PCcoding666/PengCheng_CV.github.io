import {STALE_MS,validateSnapshot} from './contract.mjs';
const MAX_BODY=2048;
const PUBLIC={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const plain=(code)=>new Response(null,{status:code,headers:PUBLIC});
async function authorized(value, expected) {
  if (typeof expected!=='string'||!expected||typeof value!=='string'||value.length>512) return false;
  const enc=new TextEncoder();
  const hash=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(x)));
  const [a,b]=await Promise.all([hash(value),hash('Bearer '+expected)]);
  let diff=0;
  for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
  return diff===0;
}
async function readSmall(request){
  const reader=request.body?.getReader();
  if (!reader) return null;
  let used=0;
  const pieces=[];
  for (;;) {
    const {value,done}=await reader.read();
    if(done)break;
    used+=value.byteLength;
    if(used>MAX_BODY){await reader.cancel();return null;}
    pieces.push(value);
  }
  const buffer=new Uint8Array(used);
  let offset=0;
  for(const p of pieces){buffer.set(p,offset);offset+=p.length;}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer));
}
export async function handle(request,store,secret,now=Date.now()) {
  if(new URL(request.url).pathname!=='/stats')return plain(404);
  if(request.method==='GET'){
    const value=await store.read();
    return validateSnapshot(value)?Response.json(value,{headers:PUBLIC}):plain(404);
  }
  if(request.method!=='PUT')return plain(405);
  if(!await authorized(request.headers.get('authorization'),secret))return plain(401);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')??''))return plain(415);
  if(Number(request.headers.get('content-length'))>MAX_BODY)return plain(413);
  let value;
  try{value=await readSmall(request);}catch{return plain(400);}
  if(!validateSnapshot(value)||now-value.sampledAt>STALE_MS||value.sampledAt>now+10_000)return plain(400);
  return plain(await store.write(value)?204:409);
}
export class OrcaLatest {
  constructor(ctx,env){
    this.storage=ctx.storage;
    this.env=env;
  }
  fetch(request){
    return handle(request,{
      read:()=>this.storage.get('latest'),
      write:v=>this.storage.transaction(async txn=>{
        const current=await txn.get('latest');
        if(current && current.sampledAt>=v.sampledAt)return false;
        await txn.put('latest',v);
        return true;
      })
    },this.env.ORCA_STATS_WRITE_KEY);
  }
}
export default {
  fetch(request,env){
    return env.LATEST.get(env.LATEST.idFromName('website')).fetch(request);
  }
};
