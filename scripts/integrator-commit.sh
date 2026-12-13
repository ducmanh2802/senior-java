#!/usr/bin/env bash
# Commit exactly the given files on top of HEAD without touching the shared index, so autopilot (which resets and
# stages in .git/index at any time) can never mix its files into an integrator commit or vice versa.
#   scripts/integrator-commit.sh "message" file1 file2 ... [path=source ...]
# "path=source" commits the content of <source> at <path> without touching the working tree: use it when the
# worktree copy also holds someone else's uncommitted edit, or for js/css files (agent-cli.sh's guard reverts an
# uncommitted js/css edit made while an agent runs; copy the file into the worktree right after the commit).
# Steps: private index from HEAD → add files → rebuild index-light.js + related-index.js from that tree →
# validate the tree → commit-tree → update-ref only if HEAD did not move (retries a few times) → push content+main.
set -u
cd "$(dirname "$0")/.." || exit 1
msg=$1; shift
[ $# -gt 0 ] || { echo "usage: $0 msg files..."; exit 2; }
paths=(); for f in "$@"; do paths+=("${f%%=*}"); done
for attempt in 1 2 3 4 5; do
  head=$(git rev-parse HEAD)
  idx=$(mktemp); tmp=$(mktemp -d)
  export GIT_INDEX_FILE=$idx
  git read-tree "$head" || exit 1
  for f in "$@"; do
    case $f in
      # keep the mode HEAD has (100755 for scripts/*.sh run directly); a new file gets 100644
      *=*) mode=$(git ls-files -s -- "${f%%=*}" | cut -d' ' -f1); mode=${mode:-100644}
           git update-index --add --cacheinfo "$mode,$(git hash-object -w -- "${f#*=}"),${f%%=*}" || exit 1 ;;
      *) if [ -e "$f" ]; then git add -f -- "$f" || exit 1; else git rm -q --cached --ignore-unmatch -- "$f"; fi ;;
    esac
  done
  git checkout-index -a --prefix="$tmp/"
  (cd "$tmp" && node scripts/build-light-index.js >/dev/null 2>&1; [ -f scripts/build-related-index.js ] && node scripts/build-related-index.js >/dev/null 2>&1)
  for f in js/data/index-light.js js/data/related-index.js js/data/added-dates.js; do
    [ -f "$tmp/$f" ] && git update-index --add --cacheinfo "100644,$(git hash-object -w "$tmp/$f"),$f"
  done
  out=$(cd "$tmp" && node scripts/validate.js 2>&1); rc=$?
  rm -rf "$tmp"
  if [ $rc -ne 0 ]; then echo "$out" | tail -8; echo "integrator-commit: validate FAILED — nothing committed"; rm -f "$idx"; exit 1; fi
  tree=$(git write-tree); unset GIT_INDEX_FILE; rm -f "$idx"
  [ "$tree" = "$(git rev-parse "$head^{tree}")" ] && { echo "integrator-commit: nothing to commit"; exit 0; }
  commit=$(printf '%s\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n' "$msg" | git commit-tree "$tree" -p "$head")
  if git update-ref refs/heads/content "$commit" "$head" 2>/dev/null; then
    # keep the shared index/worktree view consistent for the committed paths only (other files untouched)
    git reset -q -- "${paths[@]}" js/data/index-light.js js/data/related-index.js js/data/added-dates.js 2>/dev/null
    git push -q origin "$commit":content "$commit":main && echo "integrator-commit: $(git log -1 --format='%h %s' "$commit")" || exit 1
    # autopilot's next stamp pins this push (origin/main): warm jsDelivr for it, as autopilot does after its own pushes
    (nohup scripts/warm-cdn.sh "$commit" >> logs-runner.txt 2>&1 &)
    exit 0
  fi
  echo "integrator-commit: HEAD moved, retry $attempt"; sleep 3
done
echo "integrator-commit: gave up"; exit 1
