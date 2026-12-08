#!/usr/bin/env bash
# Daily digest (news + jobs) made by a FREE local agent: fallback for the Claude cloud routine when Claude is out of quota.
# The editorial prompt is docs/DIGEST-ROUTINE.md (same file the cloud routine reads), so both stay in sync.
#
#   bash scripts/digest-local.sh               make today's digest now
#   bash scripts/digest-local.sh --if-missing  only when origin/claude/digest lacks today's digests/ or jobs/ file (for a daily scheduler)
#   bash scripts/digest-local.sh --dry         make and validate the files but do not commit/push (test a model)
#
# Env: DIGEST_MODELS  opencode models tried in turn until the files are valid
#      DIGEST_TIMEOUT seconds per attempt (default 5400)
#      DIGEST_WT      dedicated worktree (default ../Senior-digest); the shared worktree is never touched
# Flow: worktree detached at origin/claude/digest -> latest scripts/docs/data from origin/content -> agent writes
# digests/DATE.json + jobs/DATE.json (no git) -> each file re-checked with publish-digest.js --dry -> commit + push
# HEAD:claude/digest (the GitHub Action publishes). Log: logs/digest-local.log.
set -u
cd "$(dirname "$0")/.." || exit 1
ROOT=$PWD
LOG=$ROOT/logs/digest-local.log
LOCK=$ROOT/logs/digest-local.lock
WT=${DIGEST_WT:-$ROOT/../Senior-digest}
MODELS=${DIGEST_MODELS:-openrouter/nvidia/nemotron-3-ultra-550b-a55b:free openrouter/openrouter/free opencode/deepseek-v4.1-flash-free}
mkdir -p "$ROOT/logs"

main() {
  local today; today=$(TZ=Asia/Ho_Chi_Minh date +%F)
  local ifmissing=0 dry=0 a
  for a in "$@"; do case $a in --if-missing) ifmissing=1;; --dry) dry=1;; esac; done
  echo "=== $(date '+%F %T') digest-local $today ${1:-}"
  git -C "$ROOT" fetch -q origin claude/digest content || { echo "fetch failed"; return 1; }

  local need=() f
  for f in "digests/$today.json" "jobs/$today.json"; do
    git -C "$ROOT" cat-file -e "origin/claude/digest:$f" 2>/dev/null || need+=("$f")
  done
  if [ $ifmissing = 1 ] && [ ${#need[@]} -eq 0 ]; then echo "already published, nothing to do"; return 0; fi
  [ ${#need[@]} -eq 0 ] && need=("digests/$today.json" "jobs/$today.json")   # manual run: redo both

  # dedicated detached worktree: no local branch, so it never clashes with another checkout of claude/digest
  if ! git -C "$WT" rev-parse --git-dir >/dev/null 2>&1; then
    git -C "$ROOT" worktree add -q --detach "$WT" origin/claude/digest || { echo "worktree add failed"; return 1; }
  fi
  cd "$WT" || return 1
  git checkout -q -f --detach origin/claude/digest || return 1
  git clean -qfd -- digests jobs logs 2>/dev/null
  git checkout -q origin/content -- scripts docs js api AGENTS.md && git reset -q   # read/run only, never committed

  local parts="" m ok
  for f in "${need[@]}"; do case $f in digests/*) parts="$parts (A)";; jobs/*) parts="$parts (B)+(C)";; esac; done
  for m in $MODELS; do
    local prompt="Đọc và làm đúng docs/DIGEST-ROUTINE.md cho ngày $today, chỉ các phần:$parts (file cần tạo: ${need[*]}). Bạn đang chạy qua scripts/digest-local.sh: KHÔNG chạy lệnh git nào, dừng ở bước 10 sau khi publish-digest.js --dry báo hợp lệ cho từng file, rồi in báo cáo bước 12."
    echo "--- model $m"
    timeout "${DIGEST_TIMEOUT:-5400}" opencode run -m "$m" --title "digest-$today" "$prompt"
    echo "--- agent exit $?"
    ok=1
    for f in "${need[@]}"; do
      if [ -f "$f" ] && node scripts/publish-digest.js "$f" --dry; then :; else ok=0; fi
    done
    [ $ok = 1 ] && break
    echo "not all files valid with $m, trying next model"
  done

  local add=()
  for f in "${need[@]}"; do [ -f "$f" ] && node scripts/publish-digest.js "$f" --dry >/dev/null 2>&1 && add+=("$f"); done
  [ ${#add[@]} -eq 0 ] && { echo "no valid digest file produced"; return 1; }
  [ $dry = 1 ] && { echo "--dry: valid files left in $WT: ${add[*]} (not committed)"; return 0; }
  git add -- "${add[@]}" && git commit -q -m "Digest $today (local free agent)" || { echo "commit failed"; return 1; }
  if ! git push -q origin HEAD:claude/digest; then
    # the cloud routine may have pushed meanwhile: replay on top; a conflict means it already made the same file
    git fetch -q origin claude/digest && git rebase -q origin/claude/digest && git push -q origin HEAD:claude/digest \
      || { git rebase --abort 2>/dev/null; echo "push failed (claude/digest changed, see above)"; return 1; }
  fi
  echo "pushed: ${add[*]}"
}

# one run at a time; a lock older than 3 h is from a dead run
if ! mkdir "$LOCK" 2>/dev/null; then
  if [ -n "$(find "$LOCK" -maxdepth 0 -mmin +180 2>/dev/null)" ]; then rm -rf "$LOCK"; mkdir "$LOCK" || exit 1
  else echo "digest-local already running ($LOCK)"; exit 0; fi
fi
trap 'rm -rf "$LOCK"' EXIT
main "$@" 2>&1 | tee -a "$LOG"
exit "${PIPESTATUS[0]}"
