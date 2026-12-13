#!/usr/bin/env bash
# Apply readability batches that have a finished verdict (called by scripts/autopilot.sh every round; safe to run by hand).
#   bash scripts/readability/auto-apply.sh
# A batch is ready when logs/readability/out/<b>.verdict.json exists, there is no <b>.applied marker, the verdict task
# (T…-read-verdict-<b>, if any) is Status: DONE, and check.js accepts the verdict. All ready batches (max $MAX) go in ONE
# commit (every push deploys on Vercel): apply.js --target head → integrator-commit.sh (path=source, validates, pushes
# content+main) → apply.js --target worktree (writes the .applied markers).
# Never blocks: a bad verdict sends its task back to TODO (twice), then gets a .verdict.bad marker; any failure is logged.
cd "$(dirname "$0")/../.." || exit 1
OUT=logs/readability/out; MAX=${MAX:-8}
log() { echo "[$(date +%T)] read-apply: $*"; }
ready=()
for v in "$OUT"/*.verdict.json; do
  [ -e "$v" ] || break
  b=$(basename "$v" .verdict.json)
  [ -f "$OUT/$b.applied" ] && continue
  [ -f "$OUT/$b.json" ] || continue
  [ -f "$OUT/$b.verdict.bad" ] && [ "$OUT/$b.verdict.bad" -nt "$v" ] && continue          # failed before, verdict unchanged since
  [ $(( $(date +%s) - $(date -r "$v" +%s) )) -lt 60 ] && continue                          # still being written
  t=$(grep -l "^Owns:.*\`$OUT/$b.verdict.json\`" tasks/T*.md 2>/dev/null | head -1)
  if [ -n "$t" ]; then
    grep -q '^Status: DONE' "$t" || continue                                               # reviewer not finished
    id=$(basename "$t" | cut -d- -f1); [ -d "logs/claim/$id" ] && continue
  fi
  if out=$(node scripts/readability/check.js "$v" 2>&1); then
    ready+=("$b")
  else
    log "verdict $b fails check.js: $(echo "$out" | head -3 | tr '\n' ' ')"
    if [ -n "$t" ] && [ "$(grep -c '^check.js failed' "$t")" -lt 2 ]; then
      sed -i 's/^Status: DONE$/Status: TODO/' "$t"
      { echo "check.js failed $(date +%F\ %T) — sửa file verdict theo các lỗi sau rồi chạy lại check.js:"; echo "$out" | head -15 | sed 's/^/    /'; } >> "$t"
    else
      echo "$out" | head -15 > "$OUT/$b.verdict.bad"
    fi
  fi
  [ "${#ready[@]}" -ge "$MAX" ] && break
done
[ "${#ready[@]}" -eq 0 ] && exit 0

# Apply + commit one set of batches. Returns 1 (message in $ERR) on failure and writes no marker.
apply_group() {
  local list=$1 o a=() f t; t=$(mktemp -d)
  ERR=$(node scripts/readability/apply.js --batches "$list" --target head --outdir "$t" 2>&1) || { ERR="apply head: $ERR"; rm -rf "$t"; return 1; }
  for f in "$t"/*.js; do [ -e "$f" ] && a+=("js/data/$(basename "$f")=$f"); done
  if [ "${#a[@]}" -gt 0 ]; then
    o=$(bash scripts/integrator-commit.sh "Readability: apply verdict batches $list (auto)" "${a[@]}" 2>&1) || { ERR="integrator-commit: $o"; rm -rf "$t"; return 1; }
    log "$(echo "$o" | tail -1)"
  else
    log "no js/data change for $list (all rejected or already applied)"
  fi
  rm -rf "$t"
  # worktree copy last: literal-level edits keep other agents' uncommitted work in the same files; writes <b>.applied
  node scripts/readability/apply.js --batches "$list" --target worktree > /dev/null 2>&1 || log "worktree apply of $list reported an error (will retry next round)"
  return 0
}
mark_bad() { echo "$2" | head -15 > "$OUT/$1.verdict.bad"; }
batches=$(IFS=,; echo "${ready[*]}")
if ! apply_group "$batches"; then
  log "FAILED ($batches): $(echo "$ERR" | tail -3 | tr '\n' ' ')"
  # one bad batch must not poison the others: retry each batch of the group alone; only those that still fail get .verdict.bad
  if [ "${#ready[@]}" -gt 1 ]; then
    for b in "${ready[@]}"; do
      apply_group "$b" || { log "FAILED alone ($b): $(echo "$ERR" | tail -3 | tr '\n' ' ')"; mark_bad "$b" "$ERR"; }
    done
  else
    mark_bad "${ready[0]}" "$ERR"
  fi
fi
for b in "${ready[@]}"; do [ -f "$OUT/$b.applied" ] && log "applied $b"; done
exit 0
