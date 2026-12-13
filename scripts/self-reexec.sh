# Sourced by the long-running loops (autopilot.sh, refill.sh --loop, worker.sh, pipeline-watchdog.sh --loop).
# A bash loop keeps running the code it started with: a script fixed and committed later has no effect until someone
# restarts the loop by hand. self_reexec_check, called between two rounds (never in the middle of a task), replaces the
# process with a fresh copy of the same script (exec: same PID, so logs/<name>.pid and the watchdog stay valid) when
#   - the script itself changed on disk (content checksum, so an atomic git show > x.new && mv rewrite counts), or
#   - it has run longer than SELF_MAX_AGE seconds (default 86400 = 1 day).
# A new version with a syntax error (bash -n) is not exec'd: the loop keeps the old code and logs it once.
#   usage:  . scripts/self-reexec.sh "$@"    (at the top, before any shift of the arguments)
#           while true; do self_reexec_check; …; done
SELF_SCRIPT=$0
SELF_ARGS=("$@")
SELF_START=$(date +%s)
_self_sig() { cksum < "$SELF_SCRIPT" 2>/dev/null; }
SELF_SIG=$(_self_sig)

self_reexec_check() {
  [ "${SELF_REEXEC:-1}" = 0 ] && return 0
  local sig age why=""
  sig=$(_self_sig); age=$(( $(date +%s) - SELF_START ))
  [ -n "$sig" ] && [ "$sig" != "$SELF_SIG" ] && why="code changed"
  [ -z "$why" ] && [ "$age" -ge "${SELF_MAX_AGE:-86400}" ] && why="running ${age}s"
  [ -z "$why" ] && return 0
  if ! bash -n "$SELF_SCRIPT" 2>/dev/null; then
    echo "[$(date '+%F %T')] $(basename "$SELF_SCRIPT"): $why but new version has a syntax error: keep old code"
    SELF_SIG=$sig; SELF_START=$(date +%s); return 0
  fi
  echo "[$(date '+%F %T')] $(basename "$SELF_SCRIPT"): $why: restart with current code (exec, same PID)"
  exec bash "$SELF_SCRIPT" "${SELF_ARGS[@]}"
}
