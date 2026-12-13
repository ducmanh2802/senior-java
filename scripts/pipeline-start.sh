#!/usr/bin/env bash
# Start (or resume) the task pipeline, e.g. after a reboot. Safe to run twice: it only starts what is missing.
#   bash scripts/pipeline-start.sh            # autopilot + 4 kilo + 1 qoder over every open TODO task
#   KILO=2 QODER=0 bash scripts/pipeline-start.sh
cd "$(dirname "$0")/.." || exit 1
KILO=${KILO:-4}; QODER=${QODER:-1}

# every check below reads ps. Under Cygwin fork pressure ps prints (almost) nothing: everything would look dead and be
# started a second time, which adds to the pressure (2026-12-07 fork storm). This shell itself must be listed.
if ! ps -ef 2>/dev/null | awk -v p="$$" '$2 == p' | grep -q .; then
  echo "ps does not list this shell (fork pressure?): not starting anything, try again later"; exit 1
fi

# workers that died left claims behind: free them first (doctor treats every claim as stale when no worker runs)
if ! ps -ef | grep -q '[w]orker.sh'; then node scripts/pipeline-doctor.js --fix --quiet; fi

# autopilot alive = the PID in logs/autopilot.pid runs autopilot.sh. Review subshells left running by a killed autopilot
# (scripts/pipeline-watchdog.sh keeps them) show the same command line, so grep alone would see a live autopilot.
# No PID file = an autopilot started before 2026-12-07: fall back to grep.
autopilot_alive() {
  local p; p=$(cat logs/autopilot.pid 2>/dev/null)
  if [ -n "$p" ]; then ps -ef | awk -v p="$p" '$2 == p' | grep -q 'autopilot.sh'; return; fi
  ps -ef | grep -q '[a]utopilot.sh'
}
if ! autopilot_alive; then
  REVIEWER=${REVIEWER:-kilo} EVERY=${EVERY:-120} PARALLEL=${PARALLEL:-4} nohup scripts/autopilot.sh >> logs-runner.txt 2>&1 &
  echo "started autopilot"
fi

# agents share this worktree: keep the stash list free of stale entries (see scripts/stash-guard.sh)
if ! ps -ef | grep -q '[s]tash-guard.sh'; then
  nohup bash scripts/stash-guard.sh --loop >> logs/stash-guard.log 2>&1 &
  echo $! > logs/stash-guard.pid
  echo "started stash-guard"
fi

# restarts autopilot when its heartbeat (logs/autopilot.beat) is older than 60 min (see scripts/pipeline-watchdog.sh)
if ! ps -ef | grep -q '[p]ipeline-watchdog.sh'; then
  nohup bash scripts/pipeline-watchdog.sh --loop >> logs/pipeline-watchdog.log 2>&1 &
  echo $! > logs/pipeline-watchdog.pid
  echo "started pipeline-watchdog"
fi

# keeps the queue filled from tasks/backlog + mk-backlog.js (refill.sh --loop exits by itself when logs/refill.pid runs)
if ! ps -ef | grep -q '[r]efill.sh --loop'; then
  nohup bash scripts/refill.sh --loop >> logs/refill.log 2>&1 &
  echo "started refill"
fi

if ps -ef | grep -q '[w]orker.sh'; then
  echo "workers already running: $(ps -ef | grep -c '[w]orker.sh') processes (not starting more)"
else
  ONLY=$(grep -l '^Status: TODO' tasks/T*.md | xargs -n1 basename | cut -d- -f1 | grep -v 'R$' | sort -V | tr '\n' ' ')
  [ -z "$ONLY" ] && { echo "no TODO tasks"; exit 0; }
  for i in $(seq 1 "$KILO"); do ONLY="$ONLY" BACKOFF=900 nohup scripts/worker.sh kilo >> logs-runner.txt 2>&1 & sleep 2; done
  for i in $(seq 1 "$QODER"); do ONLY="$ONLY" BACKOFF=900 nohup scripts/worker.sh qoder >> logs-runner.txt 2>&1 & sleep 2; done
  echo "started $KILO kilo + $QODER qoder workers on $(echo $ONLY | wc -w) TODO tasks"
fi
node scripts/pipeline-doctor.js
