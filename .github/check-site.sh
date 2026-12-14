#!/usr/bin/env bash
# Checks that apps.farbhaus.pt serves every file of this commit unchanged, and asks
# GitHub Pages to redeploy if it doesn't: Pages has served some files empty after a
# deploy before (2026-12-13), which also breaks the update feeds under <app>/.
#
#   .github/check-site.sh           wait for the deploy, check, redeploy up to twice
#   .github/check-site.sh --check   only check, once (needs no token)
#   .github/check-site.sh --redeploy  redeploy once first, then as above
set -uo pipefail

SITE=https://apps.farbhaus.pt
REPO=${GITHUB_REPOSITORY:-farbhaus/releases}
SHA=$(git rev-parse HEAD)
cd "$(git rev-parse --show-toplevel)"

# Files Pages serves: everything tracked except what's only for the repo.
files() { git ls-files | grep -vE '^(\.nojekyll|\.github/|CNAME$|README\.md$)'; }

# Prints the files the site doesn't serve as they are here; succeeds if there are none.
check() {
  local bad=0 f want got
  while read -r f; do
    want=$(sha256sum <"$f" | cut -d' ' -f1)
    # The query string gets past the CDN's cache to what Pages actually holds.
    got=$(curl -fsS --retry 2 "$SITE/$f?check=$SHA" 2>/dev/null | sha256sum | cut -d' ' -f1)
    [ "$want" = "$got" ] || { echo "  wrong: /$f"; bad=1; }
  done < <(files)
  return $bad
}

# A deploy can take a minute to reach every server, so look a few times.
check_settled() {
  local i
  for i in 1 2 3 4; do
    check && return 0
    [ $i = 4 ] || { echo "  looking again in 30s"; sleep 30; }
  done
  return 1
}

build() { gh api "repos/$REPO/pages/builds/latest" --jq "$1"; }

# Waits until Pages has built this commit (newer than $1, if given).
wait_for_build() {
  local after=${1:-} t status
  for t in $(seq 60); do
    status=$(build '.status+" "+.commit+" "+.created_at' 2>/dev/null) || status=""
    read -r st commit created <<<"$status"
    if [ "${commit:-}" = "$SHA" ] && [ "${created:-}" != "$after" ]; then
      case $st in
        built) return 0 ;;
        errored) echo "Pages could not build $SHA: $(build '.error.message')"; return 1 ;;
      esac
    fi
    sleep 10
  done
  echo "Pages did not finish building $SHA within 10 minutes"; return 1
}

if [ "${1:-}" = --check ]; then
  echo "Checking $SITE against $SHA"; check && echo "All $(files | wc -l) files served unchanged."
  exit
fi

echo "Waiting for Pages to deploy $SHA"
wait_for_build || exit 1
first=0; [ "${1:-}" = --redeploy ] && first=1
for attempt in $(seq $first 2); do
  if [ $attempt -gt 0 ]; then
    before=$(build .created_at)
    echo "Asking Pages to redeploy ($attempt of 2)"
    gh api -X POST "repos/$REPO/pages/builds" >/dev/null || exit 1
    wait_for_build "$before" || exit 1
  fi
  echo "Checking $SITE"
  if check_settled; then echo "All $(files | wc -l) files served unchanged."; exit 0; fi
done
echo "The site still doesn't match $SHA after two redeploys: see https://github.com/$REPO/actions"
exit 1
