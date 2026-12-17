# Orca activity on the homepage
The site stays static. Its card is absent unless NEXT_PUBLIC_ORCA_STATS_URL is set at build time. Use the HTTPS URL of this Worker with path /stats. A live snapshot is valid for two minutes, and GET exposes only aggregate counts. The Worker persists one latest record, not a log.

## Check locally
- node --test orca-stats/status.test.mjs
- node orca-stats/collect.mjs (run on the Mac with Orca open; prints sanitized counts by default)
- NEXT_PUBLIC_ORCA_STATS_URL=https://example.invalid/stats npm run build (integration compile, not a live endpoint)

## Deployment
- Deploy this directory to your Cloudflare Workers account with Wrangler; it provisions one SQLite Durable Object for the latest snapshot. Use a strong independent writer key stored as the Worker secret ORCA_STATS_WRITE_KEY; never put that in a Vercel public variable.
- On the Mac, pass the same key in the collector environment (secure local secret storage) and set ORCA_STATS_URL to the HTTPS Worker endpoint ending in /stats. Start with a single run and verify the public GET matches the Mac's sanitized snapshot. Once verified, run the collector every 30 seconds as the logged-in Mac user. Do not install or enable a second copy.
- Confirm remote coverage and verify that starting and completing an Orca turn causes the count to change, and pausing the publisher makes the site report stale. Only then set NEXT_PUBLIC_ORCA_STATS_URL for the Vercel project and publish the homepage branch.

Offline and uncovered hosts are not zero. The collector uses only already connected SSH targets and never wakes a machine to count it. Only the Orca working state is counted. No standalone agent outside Orca is monitored.

## Reuse the existing PA / ECS gateway (no Worker required)
This path publishes over existing SSH access, not an HTTP write endpoint. On the approved machine, install only contract.mjs and store-existing.mjs in /opt/orca-public-stats (readable by the publishing shell user; not writable by Caddy). Give that user write access to /var/lib/orca-public-stats, and give Caddy read/traverse access. Do not put any other records in the spool. Keep the SSH identity in existing SSH configuration. No secrets or SSH configuration belong in this repository.

Run ORCA_STATS_SSH_HOST=your-approved-alias ./orca-stats/publish-existing.sh on the Mac. The remote checks schema and freshness and atomically replaces the previous sanitized snapshot. Confirm this works before adding a timer.

Add existing.caddy.example only inside the existing PA host (not the student host) and ensure its private-route guards still take precedence over the default proxy. Validate a candidate using the actual installed Caddy version and production import layout before any change. If the production Caddy has no graceful-reload support, schedule the required restart with the owner: PA and the student site share that gateway. Verify the PA and student health checks and pinned student certificate before and after; restore the original configuration immediately if either regresses. Only then set the static website's build variable to the PA hostname with /agent-stats.json. Check public GET, forbidden methods, correct CORS and a real Orca start → finish cycle before enabling the recurring publisher.

The visible count describes sessions Orca reports as working, not an independent check of process liveness. The two-minute expiry measures the age of the last snapshot, not the age of a session's last state change. Before relabeling as verified process-level activity, independently validate a disposable terminal closing mid-turn and normal turn completion; don't drop legitimate long-running turns by age alone.
