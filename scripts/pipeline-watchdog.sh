#!/usr/bin/env bash
# Restart a hung autopilot (2026-12-07: autopilot stopped for ~5 h without a log line after Cygwin fork errors, and
# nothing was committed or pushed until a human noticed). Not scripts/watchdog.sh: that one restarts stalled opencode agents.
# autopilot.sh writes logs/autopilot.beat (epoch s) every round, before every verify and before a push, and its own PID
# to logs/autopilot.pid. A beat older than WATCH_MIN minutes while that process is alive = hung:
#   1. stop the autopilot main process and its FOREGROUND children (git, node verify, sleep…) by PID, never by name.
#      Review subshells (children running agent-cli.sh) are left to finish: they remove their own review lock.
#   2. remove .git/index.lock left by a killed git (only when no git process runs and the lock is older than 10 min)
#   3. start a new autopilot (only autopilot: workers are pipeline-start.sh's business)
# An autopilot that died (PID gone) is restarted too.
# Fork storm safety (2026-12-07: under Cygwin fork pressure "ps -ef" printed nothing, this watchdog saw a dead autopilot
# and ran pipeline-start.sh again and again, each run adding an autopilot and 5 workers until every process died):
#   - liveness uses bash builtins only (kill -0, /proc/<pid>/cmdline, read): no fork, no ps
#   - acts only when the same verdict holds on 2 checks in a row, at most once per RESTART_MIN minutes
#   - never acts when ps does not even list this watchdog
#   bash scripts/pipeline-watchdog.sh          # one check
#   bash scripts/pipeline-watchdog.sh --loop   # every $EVERY s (default 300); started by scripts/pipeline-start.sh
cd "$(dirname "$0")/.." || exit 1
. scripts/self-reexec.sh "$@"   # re-exec between rounds when this file changes or after 1 day
WATCH_MIN=${WATCH_MIN:-60}; EVERY=${EVERY:-300}; RESTART_MIN=${RESTART_MIN:-30}
log() { echo "[$(date '+%F %T')] pipeline-watchdog: $*"; }

# "PID PPID command…" for every process (Git Bash / Cygwin ps -ef: UID PID PPID TTY STIME COMMAND)
procs() { ps -ef | awk 'NR > 1 { c = ""; for (i = 6; i <= NF; i++) c = c " " $i; print $2, $3, c }'; }
subtree() {   # $1 and all its descendants, one PID per line
  local all; all=$(procs)
  echo "$all" | awk -v root="$1" '{ par[$1] = $2 } END {
    keep[root] = 1; print root
    do { added = 0; for (p in par) if (!(p in keep) && (par[p] in keep)) { keep[p] = 1; print p; added = 1 } } while (added) }'
}
is_review() {   # $1's subtree runs agent-cli.sh (a review started in the background by autopilot)
  local all pids; all=$(procs); pids=" $(subtree "$1" | tr '\n' ' ')"
  echo "$all" | awk -v pids="$pids" 'index(pids, " " $1 " ")' | grep -q 'agent-cli.sh'
}
alive() {   # PID $1 is alive and runs autopilot.sh: bash builtins only (see the header)
  local a=()
  kill -0 "$1" 2>/dev/null || return 1
  mapfile -d '' a < "/proc/$1/cmdline" 2>/dev/null || return 1
  [[ " ${a[*]} " == *autopilot.sh* ]]
}

SUSPECT=0
once() {
  local ap="" beat=0 last=0 now age what victims c lock_age all l r
  read -r ap 2>/dev/null < logs/autopilot.pid
  [ -n "$ap" ] || return 0   # no PID file: no autopilot of this version was ever started here, nothing to judge
  printf -v now '%(%s)T' -1
  if alive "$ap"; then
    read -r beat 2>/dev/null < logs/autopilot.beat
    age=$(( (now - ${beat:-0}) / 60 ))
    [ "$age" -lt "$WATCH_MIN" ] && { SUSPECT=0; return 0; }
    what="$ap silent for $age min (limit $WATCH_MIN)"
  else
    what="$ap not running"
  fi
  SUSPECT=$((SUSPECT + 1))
  [ "$SUSPECT" -ge 2 ] || { log "autopilot $what: checking again in ${EVERY}s"; return 0; }
  read -r last 2>/dev/null < logs/pipeline-watchdog.last
  if [ $(( (now - ${last:-0}) / 60 )) -lt "$RESTART_MIN" ]; then
    log "autopilot $what: restarted less than $RESTART_MIN min ago, waiting"; return 0
  fi
  all=$(procs)
  if ! echo "$all" | awk -v p="$$" '$1 == p' | grep -q .; then
    log "autopilot $what: ps does not list this watchdog (fork pressure?), doing nothing"; return 0
  fi
  echo "$now" > logs/pipeline-watchdog.last; SUSPECT=0
  log "autopilot $what: restarting it"

  if alive "$ap"; then
    echo "$all" | awk -v p="$ap" '$1 == p || $2 == p' | sed 's/^/    /'
    victims="$ap"
    for c in $(echo "$all" | awk -v p="$ap" '$2 == p { print $1 }'); do
      if is_review "$c"; then log "  keeping review subshell $c"; else victims="$victims $(subtree "$c" | tr '\n' ' ')"; fi
    done
    log "  kill $victims"
    kill $victims 2>/dev/null; sleep 5; kill -9 $victims 2>/dev/null
    sleep 10
    all=$(procs)
  fi

  # a review lock whose review no longer runs blocks that task forever (review_running greps the locks): on
  # 2026-12-07 the kept review subshells died with the autopilot anyway and left 4 locks behind
  for l in logs/review-*.lock; do
    [ -f "$l" ] || continue
    read -r r < "$l"; r="${r}R"
    echo "$all" | grep -q "agent-cli.sh $r " || { rm -f "$l"; log "  removed review lock $l ($r is not running)"; }
  done

  if [ -f .git/index.lock ]; then
    lock_age=$(( ( now - $(date -r .git/index.lock +%s) ) / 60 ))
    if echo "$all" | grep -qE '(^|[ /])git(\.exe)?( |$)'; then log "  .git/index.lock kept: a git process is running"
    elif [ "$lock_age" -ge 10 ]; then rm -f .git/index.lock && log "  removed stale .git/index.lock ($lock_age min old)"
    else log "  .git/index.lock kept: only $lock_age min old"
    fi
  fi
  REVIEWER=${REVIEWER:-kilo} EVERY=120 PARALLEL=${PARALLEL:-4} nohup scripts/autopilot.sh >> logs-runner.txt 2>&1 &
  log "  started autopilot (PID $!)"
}

# CI watch (2026-12-17): latest CI run on content failed → one fix task for kilo with the failed steps + log tail
# (no Claude tokens). One run id is handled once (logs/ci-handled); no new task while a fix-ci task is still open.
ci_check() {
  command -v gh >/dev/null 2>&1 || return 0
  local r; r=$(timeout 30 gh run list --branch content --workflow CI -L 1 \
    --json databaseId,status,conclusion,headSha -q '.[0]|"\(.databaseId) \(.status) \(.conclusion) \(.headSha[0:8])"' 2>/dev/null) || return 0
  set -- $r
  [ "${2:-}" = completed ] && [ "${3:-}" = failure ] || return 0
  grep -qx "$1" logs/ci-handled 2>/dev/null && return 0
  echo "$1" >> logs/ci-handled
  if ls tasks/T*-fix-ci-*.md 2>/dev/null | xargs -r grep -l '^Status: TODO$' | grep -q .; then
    log "CI run $1 ($4) failed; a fix-ci task is already open"; return 0
  fi
  local steps tail_log id f
  steps=$(timeout 30 gh run view "$1" --json jobs -q '.jobs[].steps[]|select(.conclusion=="failure")|.name' 2>/dev/null)
  tail_log=$(timeout 60 gh run view "$1" --log-failed 2>/dev/null | cut -f3- | sed -E 's/^[0-9T:.-]+Z //' | grep -v '^[[:space:]]*$' | tail -40)
  id=$(( $(ls tasks/T*.md tasks/backlog/T*.md 2>/dev/null | sed -E 's#.*/T([0-9]+).*#\1#' | sort -n | tail -1) + 1 ))
  f=tasks/T$id-fix-ci-$1.md
  {
    echo "# T$id — Sửa CI fail (run $1, commit $4)"; echo
    echo "Status: TODO"; echo "Agent: kilo"
    echo "Owns: \`(sửa dòng này thành các file bạn thay đổi, trước khi ghi DONE)\`"; echo
    echo "## Bước CI fail"; echo "$steps" | sed 's/^/- /'; echo
    echo "## Log (40 dòng cuối)"; echo "~~~text"; echo "$tail_log"; echo "~~~"; echo
    echo "## Việc cần làm"
    echo "1. Chạy lại đúng lệnh của bước fail trên máy (xem .github/workflows/ci.yml), ví dụ node scripts/test-algos.js <id>, node scripts/check-budget.js, node scripts/validate.js."
    echo "2. Tìm nguyên nhân gốc, sửa dữ liệu/test (không nới lỏng ngưỡng, không xoá test, không sửa scripts/ hay .github/)."
    echo "3. Lệnh đó pass 3 lần liên tiếp; node scripts/validate.js → OK."
    echo "4. Nếu lỗi nằm ở scripts/ hoặc .github/ (integrator sở hữu): không sửa, ghi phân tích vào Notes, Status: DONE."; echo
    echo "## Notes"
  } > "$f"
  echo "T$id" >> logs/only-extra
  log "CI run $1 ($4) failed [$(echo $steps | tr '\n' ' ')] → $f"
}

if [ "${1:-}" = --loop ]; then
  # one loop at a time (2026-12-12): the PID in logs/pipeline-watchdog.pid wins while it is alive
  p=$(cat logs/pipeline-watchdog.pid 2>/dev/null)
  if [ -n "$p" ] && [ "$p" != "$$" ] && ps -ef | awk -v p="$p" '$2 == p' | grep -q 'pipeline-watchdog.sh'; then
    log "another watchdog loop runs (PID $p): exit"; exit 0
  fi
  echo $$ > logs/pipeline-watchdog.pid
  log "started (check every ${EVERY}s, limit ${WATCH_MIN} min)"
  while true; do self_reexec_check; once; ci_check; sleep "$EVERY"; done
else once; fi
