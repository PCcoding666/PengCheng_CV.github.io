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
