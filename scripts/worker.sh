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

# true when a task file of id $1 has a line starting "Status: DONE" (same test as grep -q '^Status: DONE' tasks/$1-*.md)
_dep_done() {
  local df l
  for df in tasks/"$1"-*.md; do
    [ -f "$df" ] || continue
    while IFS= read -r l || [ -n "$l" ]; do [[ $l == "Status: DONE"* ]] && return 0; done < "$df"
  done
  return 1
}

# 2026-12-25: next_task uses bash builtins instead of a subshell + grep/cut/tr/awk per task file. A fork from a
# long-running worker took ~2.5 s on this Windows box (Defender), so the old loop (~300 forks for 11 TODO tasks and
# 42 priority ids) spent 29 min picking a task (23:33 → 00:02). Now: about 6 forks + 2 per task with a DONE "After:" dep.
next_task() {
  local f id dep dep_seen ag_claude ag_only line a now p
  local -a fl
  local all; all=$(grep -l '^Status: TODO$' tasks/T*.md)
  [ -z "$all" ] && return 1                              # no files: grep -L/-l would read stdin and hang
  # ids listed in logs/priority (one per line, in order) go first (2026-12-12: tasks are otherwise taken in file-name
  # order, so new tasks waited behind dozens of older ones); a listed task that is DONE or blocked is simply skipped
  local pri=""
  for p in $(tr -d '\r' < logs/priority 2>/dev/null); do
    for a in $all; do [[ $a == "tasks/$p-"* ]] && { pri="$pri $a"; break; }; done
  done
  # logs/only-extra: ids added without restarting workers (read once per call, not once per task file)
  local extra=""; [ -n "$ONLY" ] && extra=" $ONLY $(tr '\r\n' '  ' < logs/only-extra 2>/dev/null) "
  # logs/focus (user 2026-12-31 "tạm dừng các nội dung khác, tập trung mục này"): while the file exists, take ONLY
  # the ids listed in it (one per line or space-separated), whatever ONLY says; an empty file pauses the worker
  local focus=0; [ -f logs/focus ] && { focus=1; extra=" $(tr '\r\n' '  ' < logs/focus) "; }
  # translation (i18n) tasks go last: user "phần dịch để xuống cuối"
  for f in $pri $(grep -L 'js/i18n/' $all 2>/dev/null) $(grep -l 'js/i18n/' $all 2>/dev/null); do
    id=${f##*/}; id=${id%%-*}
    case "$id" in *R) continue ;; esac                       # review tasks belong to autopilot
    { [ -n "$ONLY" ] || [ "$focus" = 1 ]; } && [[ $extra != *" $id "* ]] && continue
    [ -n "${SKIP:-}" ] && echo "$f" | grep -qE "$SKIP" && continue   # e.g. SKIP=-en- keeps content workers off translations
    # one pass over the task file: every "Agent:" line (like grep -qi '^Agent: *x') and the first "After:" line (like
    # grep -m1 '^After:' | awk '{print $2}')
    ag_claude=0; ag_only=0; dep=""; dep_seen=0
    while IFS= read -r line || [ -n "$line" ]; do
      line=${line%$'\r'}
      case "$line" in
        After:*) [ "$dep_seen" = 0 ] && { dep_seen=1; read -r -a fl <<< "$line"; dep=${fl[1]:-}; } ;;
        [Aa][Gg][Ee][Nn][Tt]:*)
          a=${line:6}; a=${a#"${a%%[! ]*}"}; a=${a,,}
          [[ $a == claude* ]] && ag_claude=1
          [ -n "${AGENT_ONLY:-}" ] && [[ $a == "${AGENT_ONLY,,}"* ]] && ag_only=1 ;;
      esac
    done < "$f"
    # AGENT_ONLY=claude: only tasks whose "Agent:" line names that agent (others: skip tasks reserved for claude)
    if [ -n "${AGENT_ONLY:-}" ]; then [ "$ag_only" = 1 ] || continue; elif [ "$ag_claude" = 1 ]; then continue; fi
    [ -n "$dep" ] && ! _dep_done "$dep" && continue
    # a chained task (same file as its dep) waits until autopilot has COMMITTED the dep (its task file is clean in git)
    [ -n "$dep" ] && [ -n "$(git status --porcelain -- tasks/"$dep"-*.md 2>/dev/null)" ] && continue
    # a claim older than 2 h belongs to a worker that was restarted mid-task: release it
    if [ -d "logs/claim/$id" ]; then
      printf -v now '%(%s)T' -1
      [ $(( now - $(date -r "logs/claim/$id" +%s) )) -gt 7200 ] && rmdir "logs/claim/$id"
    fi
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
