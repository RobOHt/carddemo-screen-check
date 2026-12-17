#!/usr/bin/env bash
# Checks that the class copied from the release into upstream-tests/ is byte for byte the published
# file at the pinned commit.
set -euo pipefail
cd "$(dirname "$0")/.."
sha=d4c99a6dc6efaafd069ba49ae9dd89489d043b14
path=aws-carddemo-batch/src/main/java/carddemo/interest/TransactionIds.java
copy=upstream-tests/src/main/java/carddemo/interest/TransactionIds.java
published="$(mktemp)"
curl -fsSL "https://raw.githubusercontent.com/mechanical-orchard/aws-carddemo-imogen/${sha}/${path}" -o "$published"
if cmp -s "$published" "$copy"; then
  echo "identical to ${path} at ${sha:0:10}"
else
  echo "the copy differs from ${path} at ${sha:0:10}" >&2
  exit 1
fi
