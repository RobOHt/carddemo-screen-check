#!/usr/bin/env bash
# Runs every check in four parts against four instances side by side, merges the parts into
# check/out, and copies the run into the explorer (site/public/data).
#
#   scripts/run-all.sh [image]        default image carddemo-screen-check:local
#
# Each part gets its own instance (its own data), so resets in one part never touch another.
set -euo pipefail
cd "$(dirname "$0")/.."
image="${1:-carddemo-screen-check:local}"
parts=(
  "COSGN00C,COMEN01C,COADM01C,COACTVWC,COACTUPC"
  "COCRDLIC,COCRDSLC,COCRDUPC,COBIL00C"
  "COTRN00C,COTRN01C,COTRN02C,CORPT00C"
  "COUSR00C,COUSR01C,COUSR02C,COUSR03C"
)
pids=()
for i in "${!parts[@]}"; do
  port=$((18100 + i))
  name="carddemo-check-$i"
  docker rm -f "$name" >/dev/null 2>&1 || true
  docker run -d --name "$name" -p "127.0.0.1:${port}:8080" -e JAVA_OPTS=-Xmx320m "$image" \
    --carddemo.xray.allow-reset=true --carddemo.clock.fixed-instant=2026-12-17T15:00:00Z >/dev/null
done
for i in "${!parts[@]}"; do
  port=$((18100 + i))
  until curl -fs "http://127.0.0.1:${port}/__xray/api/info" >/dev/null 2>&1; do sleep 2; done
done
rm -rf check/out check/out-part-*
for i in "${!parts[@]}"; do
  port=$((18100 + i))
  (cd check && npx tsx src/run.ts --base "http://127.0.0.1:${port}" --only "${parts[$i]}" --out "out-part-$i" --shot-format jpeg > "out-part-$i.log" 2>&1) &
  pids+=($!)
done
status=0
for pid in "${pids[@]}"; do wait "$pid" || status=1; done
for i in "${!parts[@]}"; do docker rm -f "carddemo-check-$i" >/dev/null 2>&1 || true; done
node scripts/merge-results.mjs check/out check/out-part-0 check/out-part-1 check/out-part-2 check/out-part-3
node scripts/collect-results.mjs check/out
exit $status
