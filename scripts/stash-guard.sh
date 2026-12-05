#!/usr/bin/env bash
# Agents share one worktree. "git stash; …; git stash pop" with nothing to stash pops an OLD entry left behind by
# someone else and overwrites files (2026-12-04 15:45: review T3350R reverted 55 files and the workers idled ~10 h).
# Keep the stash list free of stale entries: every entry older than $MAX_AGE s is saved under
# refs/stash-backup/<sha> and dropped. A fresh entry (an agent between its stash and its pop) is left alone.
#   bash scripts/stash-guard.sh          # one pass
#   bash scripts/stash-guard.sh --loop   # every $EVERY s (default 60)
cd "$(dirname "$0")/.." || exit 1
MAX_AGE=${MAX_AGE:-900}; EVERY=${EVERY:-60}
once() {
  local now n i sha ts
  now=$(date +%s)
  n=$(git stash list 2>/dev/null | wc -l)
  # highest index first, so dropping one entry does not renumber the entries still to check
  for (( i = n - 1; i >= 0; i-- )); do
    sha=$(git rev-parse -q --verify "stash@{$i}" 2>/dev/null) || continue
    ts=$(git log -1 --format=%ct "$sha")
    [ $(( now - ts )) -gt "$MAX_AGE" ] || continue
    git update-ref "refs/stash-backup/$sha" "$sha" || continue
    # an agent may have pushed a new entry meanwhile (indexes shift): drop only if stash@{i} is still this sha
    [ "$(git rev-parse -q --verify "stash@{$i}" 2>/dev/null)" = "$sha" ] || continue
    git stash drop -q "stash@{$i}" \
      && echo "[$(date +%T)] stash-guard: dropped stale stash@{$i} $sha (backup: refs/stash-backup/$sha)"
  done
}
if [ "${1:-}" = --loop ]; then while true; do once; sleep "$EVERY"; done; else once; fi
