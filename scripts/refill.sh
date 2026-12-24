#!/usr/bin/env bash
# Auto-refill: when fewer than $MIN open worker tasks remain, move the next $BATCH task files from tasks/backlog/
# into tasks/ and list their ids in logs/only-extra (running workers pick them up without a restart).
#   bash scripts/refill.sh            # one check
#   bash scripts/refill.sh --loop     # check every $EVERY s (started by scripts/pipeline-start.sh)
# Nothing movable → runs SKIP_BUSY=1 node scripts/mk-backlog.js itself (AUTOGEN=0 turns that off).
cd "$(dirname "$0")/.." || exit 1
. scripts/self-reexec.sh "$@"   # re-exec between rounds when this file changes or after 1 day
MIN=${MIN:-6}; BATCH=${BATCH:-8}; EVERY=${EVERY:-300}
log() { echo "[$(date +%T)] refill: $*"; }

# backlog tasks whose After: dependency is already DONE/CANCELLED in HEAD (at most $BATCH, oldest first)
movable() {
  local files="" c dep depf gate=0
  # backpressure: > 10 readability batches unapplied → proposal tasks (T…-read-*, not read-verdict) stay in the backlog
  node scripts/mk-backlog.js --read-gate >/dev/null 2>&1 || gate=1
  for c in $(ls tasks/backlog/T*.md 2>/dev/null | sort -V); do
    [ "$gate" = 1 ] && case "$c" in *-read-verdict-*) ;; *-read-*) continue ;; esac
    dep=$(grep -m1 -o '^After: T[0-9]*' "$c" | cut -d' ' -f2)
    if [ -n "$dep" ]; then
      depf=$(git ls-tree --name-only HEAD tasks/ | grep -m1 "^tasks/$dep-")
      [ -n "$depf" ] && git show "HEAD:$depf" | grep -qE '^Status: (DONE|CANCELLED)' || continue
    fi
    files="$files $c"
    [ "$(echo $files | wc -w)" -ge "$BATCH" ] && break
  done
  echo $files
}

# task files a kilo worker could start now: not reserved for Claude, After: dependency DONE and committed (worker.sh rules)
takeable() {
  local f dep
  for f in "$@"; do
    grep -qi '^Agent: *claude' "$f" && continue
    dep=$(grep -m1 '^After:' "$f" | awk '{print $2}')
    if [ -n "$dep" ]; then
      grep -q '^Status: DONE' tasks/"$dep"-*.md 2>/dev/null || continue
      [ -n "$(git status --porcelain -- tasks/"$dep"-*.md 2>/dev/null)" ] && continue
    fi
    echo "$f"
  done
}

once() {
  local open
  # readability pass: a verdict task for every DONE proposal batch (written straight into tasks/, a few at a time);
  # autopilot applies batches whose verdict is DONE (scripts/readability/auto-apply.sh). Never blocks the loop.
  local vout; vout=$(node scripts/mk-backlog.js --verdicts 2>&1 | tail -1)
  case "$vout" in *wrote*) log "$vout"; echo "${vout#*wrote }" | grep -o 'T[0-9]*' >> logs/only-extra ;; esac
  # incremental question audit: keeps AUDIT_OPEN (3) audit tasks open, 10 never-audited ids each (mk-backlog.js --audit)
  local aout; aout=$(node scripts/mk-backlog.js --audit 2>&1 | tail -1)
  case "$aout" in *wrote*) log "$aout"; echo "${aout#*wrote }" | grep -o 'T[0-9]*' >> logs/only-extra ;; esac
  # open = TODO worker tasks (review tasks *R belong to autopilot; translations run last and do not count) (standing audit tasks -audit-q- do not count either: they would keep the backlog from ever draining)
  # only tasks the workers actually take (listed in logs/only-extra): old legacy TODO files must not hide an empty queue
  # and only tasks a kilo worker could start now (2026-12-24: Claude-claimed tasks and After:-blocked chains counted as
  # "open", so refill stayed quiet while the workers had nothing to take) — same rules as worker.sh
  open=$(takeable $(grep -l '^Status: TODO$' tasks/T*.md 2>/dev/null | grep -v -e 'R-review' -e '-audit-q-' | xargs -r grep -L 'js/i18n/') \
    | xargs -rn1 basename | cut -d- -f1 | grep -xF -f logs/only-extra 2>/dev/null | wc -l)
  [ "$open" -ge "$MIN" ] && return 0
  # only tasks whose After: dependency is already DONE in HEAD — moving a chained successor early makes autopilot
  # see it as an open owner of the same file and the predecessor's DONE work then never gets committed
  local files
  files=$(movable)
  if [ -z "$files" ] && [ "${AUTOGEN:-1}" = 1 ]; then
    # nothing movable: generate tasks for data files nobody owns right now (SKIP_BUSY), so they can start at once.
    # Self-limiting: a file with an open or backlog task is skipped, so the backlog never piles up on one file.
    log "queue low ($open open), nothing movable → $(SKIP_BUSY=1 BATCH=$BATCH node scripts/mk-backlog.js 2>&1 | tail -1)"
    files=$(movable)
  fi
  if [ -z "$files" ]; then
    [ -f logs/refill-empty ] || { log "queue low ($open open) and no movable backlog task ($(ls tasks/backlog/T*.md 2>/dev/null | wc -l) waiting on deps) — Claude must generate more"; touch logs/refill-empty; }
    return 0
  fi
  rm -f logs/refill-empty
  local f id moved=""
  for f in $files; do
    id=$(basename "$f" | cut -d- -f1)
    mv "$f" tasks/ && echo "$id" >> logs/only-extra && moved="$moved $id"
  done
  log "queue low ($open open) → moved$moved ($(ls tasks/backlog/T*.md 2>/dev/null | wc -l) left in backlog)"
}

if [ "${1:-}" = --loop ]; then
  # one loop at a time (2026-12-12: two refill loops ran side by side): the PID in logs/refill.pid wins while it is alive
  p=$(cat logs/refill.pid 2>/dev/null)
  if [ -n "$p" ] && [ "$p" != "$$" ] && ps -ef | awk -v p="$p" '$2 == p' | grep -q 'refill.sh'; then
    log "another refill loop runs (PID $p): exit"; exit 0
  fi
  echo $$ > logs/refill.pid
  log "loop started (MIN=$MIN BATCH=$BATCH every ${EVERY}s)"
  while true; do self_reexec_check; once; sleep "$EVERY"; done
else
  once
fi
