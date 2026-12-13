#!/usr/bin/env bash
# Long-running worker: keeps taking TODO tasks and running them on one agent CLI, waiting out
# rate limits instead of stopping. Pair it with scripts/autopilot.sh (review → verify → commit).
#   scripts/worker.sh codex >> logs-runner.txt 2>&1 &
#   scripts/worker.sh kilo  >> logs-runner.txt 2>&1 &
# A task is taken when its file says "Status: TODO", no other worker holds logs/claim/<id>, and no
# unfinished task with an "After:" dependency blocks it. If a run ends with the task still TODO
# (limit hit, crash), the claim is released and the worker sleeps $BACKOFF seconds before retrying.
cd "$(dirname "$0")/.."
. scripts/self-reexec.sh "$@"   # re-exec between tasks when this file changes or after 1 day
runner="${1:-codex}"; BACKOFF=${BACKOFF:-1800}; ONLY="${ONLY:-}"   # ONLY="T90 T91" to restrict
mkdir -p logs/claim
log() { echo "[$(date +%T)] worker-$runner: $*"; }

next_task() {
  local f id dep
  local all; all=$(grep -l '^Status: TODO$' tasks/T*.md)
  [ -z "$all" ] && return 1                              # no files: grep -L/-l would read stdin and hang
  # ids listed in logs/priority (one per line, in order) go first (2026-12-12: tasks are otherwise taken in file-name
  # order, so new tasks waited behind dozens of older ones); a listed task that is DONE or blocked is simply skipped
  local pri="" p
  for p in $(tr -d '\r' < logs/priority 2>/dev/null); do pri="$pri $(echo "$all" | grep "^tasks/$p-" | head -1)"; done
  # translation (i18n) tasks go last: user "phần dịch để xuống cuối"
  for f in $pri $(grep -L 'js/i18n/' $all 2>/dev/null) $(grep -l 'js/i18n/' $all 2>/dev/null); do
    id=$(basename "$f" | cut -d- -f1)
    case "$id" in *R) continue ;; esac                       # review tasks belong to autopilot
    [ -n "$ONLY" ] && ! echo " $ONLY $(tr "
" " " < logs/only-extra 2>/dev/null) " | grep -q " $id " && continue   # logs/only-extra: ids added without restarting workers
    [ -n "${SKIP:-}" ] && echo "$f" | grep -qE "$SKIP" && continue
    # AGENT_ONLY=claude: only tasks whose "Agent:" line names that agent (others: skip tasks reserved for claude)
    if [ -n "${AGENT_ONLY:-}" ]; then grep -qi "^Agent: *${AGENT_ONLY}" "$f" || continue; elif grep -qi "^Agent: *claude" "$f"; then continue; fi   # e.g. SKIP=-en- keeps content workers off translations
    dep=$(grep -m1 '^After:' "$f" | awk '{print $2}')
    [ -n "$dep" ] && ! grep -q '^Status: DONE' tasks/"$dep"-*.md 2>/dev/null && continue
    # a chained task (same file as its dep) waits until autopilot has COMMITTED the dep (its task file is clean in git)
    [ -n "$dep" ] && [ -n "$(git status --porcelain -- tasks/"$dep"-*.md 2>/dev/null)" ] && continue
    # a claim older than 2 h belongs to a worker that was restarted mid-task: release it
    [ -d "logs/claim/$id" ] && [ $(( $(date +%s) - $(date -r "logs/claim/$id" +%s) )) -gt 7200 ] && rmdir "logs/claim/$id"
    mkdir "logs/claim/$id" 2>/dev/null || continue           # atomic claim
    echo "$id"; return 0
  done
  return 1
}

sleep $(( RANDOM % 20 ))   # workers started together would race for the same stale claim
log "started (backoff ${BACKOFF}s${ONLY:+, only: $ONLY})"
while true; do
  self_reexec_check
  if id=$(next_task); then
    if [ -n "${MODEL_POOL:-}" ]; then            # pick a random live model matching the pool regex for every task
      m=$(scripts/live-models.sh "$MODEL_POOL" | shuf -n1)
      if [ -z "$m" ]; then rmdir "logs/claim/$id"; log "no live model for '$MODEL_POOL' — retry in ${BACKOFF}s"; sleep "$BACKOFF"; continue; fi
      export OPENCODE_MODEL="$m"
    fi
    scripts/agent-cli.sh "$id" "$runner"
    if grep -q '^Status: TODO$' tasks/"$id"-*.md; then
      rmdir "logs/claim/$id"; log "$id still TODO (limit or crash) — retry in ${BACKOFF}s"; sleep "$BACKOFF"
    else
      rmdir "logs/claim/$id"; log "$id finished"
    fi
  else
    sleep 600                                                 # nothing to do: look again later
  fi
done
