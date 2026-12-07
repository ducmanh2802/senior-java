#!/usr/bin/env bash
# Restart a hung autopilot (2026-12-07: autopilot stopped for ~5 h without a log line after Cygwin fork errors, and
# nothing was committed or pushed until a human noticed). Not scripts/watchdog.sh: that one restarts stalled opencode agents.
# autopilot.sh writes logs/autopilot.beat (epoch s) every round, before every verify and before a push, and its own PID
# to logs/autopilot.pid. A beat older than WATCH_MIN minutes while that process is alive = hung:
#   1. stop the autopilot main process and its FOREGROUND children (git, node verify, sleep…) by PID, never by name.
#      Review subshells (children running agent-cli.sh) are left to finish: they remove their own review lock.
#   2. remove .git/index.lock left by a killed git (only when no git process runs and the lock is older than 10 min)
#   3. bash scripts/pipeline-start.sh (starts only what is missing)
# An autopilot that died (PID gone) is restarted too.
#   bash scripts/pipeline-watchdog.sh          # one check
#   bash scripts/pipeline-watchdog.sh --loop   # every $EVERY s (default 300); started by scripts/pipeline-start.sh
cd "$(dirname "$0")/.." || exit 1
WATCH_MIN=${WATCH_MIN:-60}; EVERY=${EVERY:-300}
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
autopilot_pid() {   # the main autopilot process from logs/autopilot.pid, or nothing
  local p; p=$(cat logs/autopilot.pid 2>/dev/null)
  [ -n "$p" ] && procs | awk -v p="$p" '$1 == p' | grep -q 'autopilot.sh' && echo "$p"
}

once() {
  local ap beat age victims c lock_age
  ap=$(autopilot_pid)
  if [ -z "$ap" ]; then
    # no PID file (autopilot started before 2026-12-07) but one runs: nothing to judge until it is restarted
    [ ! -f logs/autopilot.pid ] && ps -ef | grep -q '[a]utopilot.sh' && return 0
    log "autopilot is not running: starting the pipeline"
    bash scripts/pipeline-start.sh
    return 0
  fi
  beat=$(cat logs/autopilot.beat 2>/dev/null || echo 0)
  age=$(( ( $(date +%s) - beat ) / 60 ))
  [ "$age" -lt "$WATCH_MIN" ] && return 0

  log "autopilot $ap silent for $age min (limit $WATCH_MIN): restarting"
  procs | awk -v p="$ap" '$1 == p || $2 == p' | sed 's/^/    /'
  victims="$ap"
  for c in $(procs | awk -v p="$ap" '$2 == p { print $1 }'); do
    if is_review "$c"; then log "  keeping review subshell $c"; else victims="$victims $(subtree "$c" | tr '\n' ' ')"; fi
  done
  log "  kill $victims"
  kill $victims 2>/dev/null; sleep 5; kill -9 $victims 2>/dev/null
  # logs/autopilot.pid stays: its dead PID tells pipeline-start.sh to start a new autopilot (without the file it greps,
  # and the review subshells kept above match "autopilot.sh")

  # a review lock whose review no longer runs blocks that task forever (review_running greps the locks): on
  # 2026-12-07 the kept review subshells died with the autopilot anyway and left 4 locks behind
  sleep 10
  for l in logs/review-*.lock; do
    [ -f "$l" ] || continue
    r="$(cat "$l")R"
    procs | grep -q "agent-cli.sh $r " || { rm -f "$l"; log "  removed review lock $l ($r is not running)"; }
  done

  if [ -f .git/index.lock ]; then
    lock_age=$(( ( $(date +%s) - $(date -r .git/index.lock +%s) ) / 60 ))
    if procs | grep -qE '(^|[ /])git(\.exe)?( |$)'; then log "  .git/index.lock kept: a git process is running"
    elif [ "$lock_age" -ge 10 ]; then rm -f .git/index.lock && log "  removed stale .git/index.lock ($lock_age min old)"
    else log "  .git/index.lock kept: only $lock_age min old"
    fi
  fi
  bash scripts/pipeline-start.sh
}

if [ "${1:-}" = --loop ]; then
  log "started (check every ${EVERY}s, limit ${WATCH_MIN} min)"
  while true; do once; sleep "$EVERY"; done
else once; fi
