const TOOLS = new Map(Object.entries({
  codex:'Codex', claude:'Claude Code', 'claude-code':'Claude Code', qoder:'Qoder',
  pi:'Pi', hermes:'Hermes', opencode:'OpenCode', agy:'Antigravity', antigravity:'Antigravity',
  gemini:'Gemini CLI', grok:'Grok Build', cursor:'Cursor', muse:'Muse Code',
  dsh:'DeepSeek Harness', 'deepseek-harness':'DeepSeek Harness', copilot:'Copilot',
}));
const LABELS = new Set([...TOOLS.values(),'Other']);
export const STALE_MS = 120_000;
const natural = n => Number.isSafeInteger(n) && n >= 0 && n <= 10000;
const timestamp = n => Number.isSafeInteger(n) && n > 0;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const exact = (x, keys) => object(x) && Object.keys(x).length === keys.length &&
  keys.every(k=>Object.hasOwn(x,k));
export function aggregate(results, hosts, sampledAt=Date.now()) {
  if (!hosts.local || !timestamp(sampledAt)) return null;
  const covered = new Set(), sessions = new Map();
  const known = new Set([hosts.local,...hosts.remotes]);
  for (const result of results) {
    if (!result || result.truncated !== false || !Array.isArray(result.hostScope?.hostIds) || !Array.isArray(result.agents)) continue;
    const scope = new Set(result.hostScope.hostIds);
    for (const id of scope) if (known.has(id)) covered.add(id);
    for (const a of result.agents) {
      if (!a || !known.has(a.hostId) || !scope.has(a.hostId) || typeof a.orcaSessionId !== 'string' || !a.orcaSessionId) continue;
      const key = JSON.stringify([a.hostId,a.orcaSessionId]);
      const last = sessions.get(key);
      const order = x => typeof x.updatedAt === 'number' ? x.updatedAt : Date.parse(x.updatedAt)||0;
      if (!last || order(a)>order(last) || (order(a)===order(last) && a.state!=='working')) sessions.set(key,a);
    }
  }
  if (!covered.has(hosts.local)) return null;
  const byTool = {}, byLocation = {local:0,remote:0};
  for (const a of sessions.values()) {
    if (a.state !== 'working') continue;
    const label = TOOLS.get(a.agent) ?? 'Other';
    byTool[label] = (byTool[label] ?? 0)+1;
    byLocation[a.hostId===hosts.local?'local':'remote']++;
  }
  const remotes = [...new Set(hosts.remotes)].filter(id=>id!==hosts.local);
  const n = remotes.filter(id=>covered.has(id)).length;
  const remoteCoverage = n===0?'unavailable':n===remotes.length?'complete':'partial';
  const value = {version:1,sampledAt,total:byLocation.local+byLocation.remote,byTool,byLocation,remoteCoverage};
  return validateSnapshot(value)?value:null;
}
export function validateSnapshot(x) {
  if (!exact(x,['version','sampledAt','total','byTool','byLocation','remoteCoverage']) ||
      x.version !== 1 || !timestamp(x.sampledAt) || !natural(x.total) ||
      !object(x.byTool) || !exact(x.byLocation,['local','remote']) ||
      !['unavailable','partial','complete'].includes(x.remoteCoverage)) return false;
  const tools = Object.entries(x.byTool);
  const {local,remote} = x.byLocation;
  return tools.every(([k,v])=>LABELS.has(k)&&natural(v)&&v>0) &&
    tools.reduce((s,[,v])=>s+v,0)===x.total && natural(local) && natural(remote) &&
    local+remote===x.total && (x.remoteCoverage!=='unavailable'||remote===0);
}
export function snapshotState(x, now=Date.now()) {
  if (!validateSnapshot(x) || x.sampledAt > now + 10_000) return 'unavailable';
  return now-x.sampledAt>STALE_MS?'stale':'live';
}
