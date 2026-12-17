#!/usr/bin/env bash
# Builds the explorer with the recorded run in site/public/data and publishes it to the gh-pages
# branch, which GitHub Pages serves at https://roboht.github.io/carddemo-screen-check/.
set -euo pipefail
cd "$(dirname "$0")/.."

(cd site && npm run build)
touch site/dist/.nojekyll

remote="$(git remote get-url origin)"
sha="$(git rev-parse --short HEAD)"
tmp="$(mktemp -d)"
cp -r site/dist/. "$tmp/"
git -C "$tmp" init -q -b gh-pages
git -C "$tmp" add -A
git -C "$tmp" commit -q -m "Deploy ${sha}"
git -C "$tmp" push -q -f "$remote" gh-pages
echo "Published ${sha} to gh-pages"
