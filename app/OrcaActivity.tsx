"use client";

import { useEffect, useState } from "react";
import T from "./T";
import { snapshotState, validateSnapshot } from "../orca-stats/contract.mjs";

type Snapshot = {
  sampledAt: number;
  total: number;
  byTool: Record<string, number>;
  byLocation: { local: number; remote: number };
  remoteCoverage: "complete" | "partial" | "unavailable";
};

const endpoint = process.env.NEXT_PUBLIC_ORCA_STATS_URL;
const refreshMs = 30_000;

export default function OrcaActivity() {
  if (!endpoint) return null;
  return <Activity endpoint={endpoint} />;
}

function Activity({ endpoint }: { endpoint: string }) {
  const [value, setValue] = useState<Snapshot | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    let disposed = false;
    let pending: AbortController | null = null;
    async function refresh() {
      if (pending || document.hidden) return;
      pending = new AbortController();
      const timeout = window.setTimeout(() => pending?.abort(), 5_000);
      try {
        const result = await fetch(endpoint, {
          signal: pending.signal, cache: "no-store", credentials: "omit",
          redirect: "error", referrerPolicy: "no-referrer",
        });
        const json: unknown = result.ok ? await result.json() : null;
        if (!disposed && validateSnapshot(json)) setValue(json as Snapshot);
      } catch {
        // A transient fetch failure does not refresh the last good sample.
      } finally {
        if (!disposed) setNow(Date.now());
        pending = null;
        window.clearTimeout(timeout);
      }
    }
    function tick() {
      setNow(Date.now());
      void refresh();
    }
    void refresh();
    const interval = window.setInterval(tick, refreshMs);
    document.addEventListener("visibilitychange", tick);
    return () => {
      disposed = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
      pending?.abort();
    };
  }, [endpoint]);

  const state = snapshotState(value, now);
  const live = state === "live" ? value : null;
  const tools = live ? Object.entries(live.byTool).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])) : [];
  return (
    <section className="orca-activity" aria-label="Orca agent activity">
      <div className="orca-activity-heading">
        <span className={"orca-activity-dot" + (live ? " live" : "")} aria-hidden="true" />
        <h2><T en="Agents Orca reports as working" zh="Orca 报告正在运行的 Agent" /></h2>
        {live && <strong>{live.total}</strong>}
      </div>
      {live ? (
        <>
          {!!tools.length && <ul className="orca-activity-tools">
            {tools.map(([tool, count]) => <li className="tag" key={tool}>{tool} <b>{count}</b></li>)}
          </ul>}
          <p className="orca-activity-meta">
            <T en="Local" zh="本机" /> {live.byLocation.local}
            <span aria-hidden="true"> · </span>
            {live.remoteCoverage === "unavailable" ? (
              <T en="Remote not observed" zh="远程未观测" />
            ) : (
              <><T en="Remote" zh="远程" /> {live.byLocation.remote}{live.remoteCoverage === "partial" && <> (<T en="partial coverage" zh="部分覆盖" />)</>}</>
            )}
          </p>
        </>
      ) : (
        <p className="orca-activity-meta">
          {state === "stale" ? <T en="Last update expired" zh="最近一次更新已过期" /> :
            <T en="Live count unavailable" zh="暂时无法获取实时统计" />}
        </p>
      )}
    </section>
  );
}
