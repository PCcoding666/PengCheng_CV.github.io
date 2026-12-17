#!/usr/bin/env bash
set -euo pipefail
: "${ORCA_STATS_SSH_HOST:?Set ORCA_STATS_SSH_HOST to the approved SSH alias}"
[[ "$ORCA_STATS_SSH_HOST" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || exit 2
ROOT="$(cd "$(dirname "$0")" && pwd)"
snapshot="$(env -u ORCA_STATS_URL -u ORCA_STATS_WRITE_KEY "${ORCA_STATS_NODE:-node}" "$ROOT/collect.mjs")"
printf '%s\n' "$snapshot" | ssh -T -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=8 "$ORCA_STATS_SSH_HOST" \
  'flock -n /var/lib/orca-public-stats/.publish.lock node /opt/orca-public-stats/store-existing.mjs'
