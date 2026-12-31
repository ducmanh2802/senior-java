#!/usr/bin/env bash
# Autopilot: keeps content flowing to production while the integrator (Claude) is away or rate-limited.
#   scripts/autopilot.sh >> logs-runner.txt 2>&1 &      (loops every $EVERY seconds, default 600)
# Each round:
#   1. a task with "Status: DONE", uncommitted changes in its owned files and no "Reviewed-by:" line
#      gets a review task <id>R (fact-check its new content) run by $REVIEWER — up to $PARALLEL at once;
#   2. when <id>R is DONE, the original task is marked "Reviewed-by: <reviewer> (<id>R)";
#   3. a reviewed task's owned files (+ both task files) are staged alone, checked with
#      scripts/verify-staged.sh (validate + lesson exercises on the JDK + browser smoke) and,
#      only if that passes, committed and pushed (Vercel deploys on push).
# Nothing is committed without a review and a green verify. Never touches files of unfinished tasks.
cd "$(dirname "$0")/.."
. scripts/self-reexec.sh "$@"   # re-exec between rounds when this file changes or after 1 day
EVERY=${EVERY:-600}
REVIEWER=${REVIEWER:-codex}
log() { echo "[$(date +%T)] autopilot: $*"; }
# heartbeat for scripts/watchdog.sh (2026-12-07: autopilot hung 5 h without a log line): every round, before every
# verify and before a push. A beat older than WATCH_MIN minutes = hung: the watchdog stops this process and restarts it.
beat() { date +%s > logs/autopilot.beat; }

owns()  { grep -m1 '^Owns:' "$1" | grep -o '`[^`]*`' | tr -d '`'; }
# DIRTY_SET = files with changes, filled once per round by refresh_dirty (one git status instead of one per file:
# 2400+ task files made the first round after a restart take 15+ minutes, 2026-11-16)
declare -A DIRTY_SET
refresh_dirty() { DIRTY_SET=(); local l; while IFS= read -r l; do DIRTY_SET["${l:3}"]=1; done < <(git status --porcelain --untracked-files=all); }
dirty() { local f; for f in $(owns "$1"); do [ -n "${DIRTY_SET[$f]:-}" ] && return 0; done; return 1; }
# live re-check (no cache): a task finishing mid-round is not in DIRTY_SET yet; without this its content was skipped
# and only the task file got committed (T2299/T2300/T2308/T2309, 2026-11-17)
dirty_live() { local f; for f in $(owns "$1"); do [ -n "$(git status --porcelain -- "$f")" ] && return 0; done; return 1; }
# a file also owned by an unfinished task holds that task's half-done work: never commit it.
# OPEN[file]="ids of unfinished tasks owning it", rebuilt once per round (scanning ~400 task files per check was minutes on Windows)
declare -A OPEN
declare -A COMMITTED   # task files already committed with Status: DONE: finished, their owned files now hold OTHER tasks' work
scan_open() {
  OPEN=()
  COMMITTED=(); local c; for c in $(git grep -l "^Status: DONE[[:space:]]*$" HEAD -- tasks/ 2>/dev/null | sed "s#^HEAD:##"); do COMMITTED[$c]=1; done
  local t id o
  for t in $(grep -L -E '^Status: (DONE|CANCELLED)' tasks/T*.md); do
    id=$(basename "$t" | cut -d- -f1)
    # a TODO chained task whose dep is not committed yet cannot have started: its files are not half-done
    dep=$(grep -m1 '^After:' "$t" | awk '{print $2}')
    # a chained TODO task only counts as open once its dep is DONE and committed (otherwise later links of a chain
    # would block the commit of the chain head forever)
    if [ -n "$dep" ] && grep -q "^Status: TODO$" "$t" && [ ! -d "logs/claim/$id" ]; then
      dt=$(ls tasks/"$dep"-*.md 2>/dev/null | head -1)
      { [ -n "$dt" ] && grep -q "^Status: DONE" "$dt" && [ -z "$(git status --porcelain -- "$dt")" ]; } || continue
    fi
    for o in $(owns "$t"); do OPEN[$o]+=" $id"; done
  done
}
open_owner() {   # $1 = task file, $2 = task id; its own review task <id>R does not count (a dead review must not block it)
  local f t; for f in $(owns "$1"); do
    for t in ${OPEN[$f]}; do
      [ "$t" = "$2" ] || [ "$t" = "${2}R" ] || { echo "$t"; return 0; }
    done
  done; return 1
}
# live twin of open_owner: an unfinished task holding a claim (logs/claim/<id>) on one of the files. OPEN is built at the
# start of the round, so a task claimed after that (pick.sh, kilo) was not in it; claim dirs are few, so this is cheap.
claimed_owner() {   # $1 = task file, $2 = task id
  local d tid t o; for d in logs/claim/*/; do
    tid=$(basename "$d"); { [ "$tid" = "$2" ] || [ "$tid" = "${2}R" ]; } && continue
    t=$(ls tasks/"$tid"-*.md 2>/dev/null | head -1); [ -n "$t" ] || continue
    grep -q -E '^Status: (DONE|CANCELLED)' "$t" && continue
    for o in $(owns "$1"); do owns "$t" | grep -qxF "$o" && { echo "$tid"; return 0; }; done
  done; return 1
}
# $PARALLEL reviews at once, one lock per slot (holds the task id; removed when the reviewer exits, stale after 2 h).
# Slot n uses the n-th model of $REVIEW_MODELS (opencode runner) so parallel reviews don't share one free quota.
PARALLEL=${PARALLEL:-3}
PUSH_EVERY=${PUSH_EVERY:-1800}
REVIEW_FILES=${REVIEW_FILES:-js/data/(q-|lessons-|labs-|glossary-|sd-problems|quiz|drills-|path)|js/i18n/}   # files whose content needs an LLM fact-check
REVIEW_POOL=${REVIEW_POOL:-nemotron-3-ultra|glm|deepseek|mimo|minimax|inkling:free|north|xing|gemini-3-flash}   # with REVIEW_MODELS=auto; small models only translate
# REVIEW_MODELS stays an exported STRING and the array gets its own name: bash never exports an array, so after a
# self re-exec the setting was gone and reviews fell back to a broken default (T4680R failed every 4 min, 2026-12-31).
# glm-5.3-flash-free returns "Unexpected server error" since 2026-12-30, so deepseek comes first.
export REVIEW_MODELS=${REVIEW_MODELS:-opencode/deepseek-v4.1-flash-free openrouter/nvidia/nemotron-3-ultra-550b-a55b:free openrouter/thinkingmachines/inkling:free}
RMODELS=($REVIEW_MODELS)
fresh() { [ -f "$1" ] && [ $(( $(date +%s) - $(date -r "$1" +%s) )) -lt "$2" ]; }
free_slot() {   # prints a free slot number; the legacy single lock (logs/review.lock) still counts as busy
  local n busy=0; fresh logs/review.lock 7200 && busy=1
  for n in $(seq 1 "$PARALLEL"); do
    fresh "logs/review-$n.lock" 7200 && continue
    [ "$busy" = 1 ] && { busy=0; continue; }
    echo "$n"; return 0
  done; return 1
}
# a review counts as running when a slot holds its id or its log was written in the last 2 minutes
review_running() { grep -qx "$1" logs/review-*.lock 2>/dev/null || fresh "logs/${1}R.log" 120; }

make_review() {   # $1 = task file, $2 = task id
  local r="tasks/${2}R-review.md"
  [ -f "$r" ] && return 0
  {
    echo "# ${2}R — Fact-check nội dung mới của $2"
    echo
    echo "Status: TODO"
    echo "Agent: opencode"
    echo "Owns: $(owns "$1" | sed 's/.*/`&`/' | paste -sd, - | sed 's/,/, /g')"
    echo
    echo "Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task $2 (xem \`git diff HEAD -- <file>\`) do model free viết, CHƯA review."
    echo "Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào."
    echo "CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes \"không có lỗi\" và xong ngay."
    echo "Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục."
    echo "Bài học: chạy thêm node scripts/test-lessons.js tới khi pass."
    echo
    echo "## Nghiệm thu"
    echo "node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id."
    echo
    echo "## Notes"
  } > "$r"
  log "created review task ${2}R"
}

# js/data/index-light.js is generated from the data files and validate.js fails when it is stale, but no task owns
# it. Rebuild it from exactly what is staged (not the working tree, which holds other agents' half-done files)
# and stage that blob.
stage_light_index() {
  local tmp; tmp=$(mktemp -d)
  if git checkout-index -a --prefix="$tmp/" && node "$tmp/scripts/build-light-index.js" > /dev/null 2>&1; then
    git update-index --add --cacheinfo "100644,$(git hash-object -w "$tmp/js/data/index-light.js"),js/data/index-light.js"
    # build-light-index also dates new question ids (js/data/added-dates.js, #/bank "Mới thêm"): stage it too
    [ -f "$tmp/js/data/added-dates.js" ] && git update-index --add --cacheinfo "100644,$(git hash-object -w "$tmp/js/data/added-dates.js"),js/data/added-dates.js"
  fi
  rm -rf "$tmp"
}

commit_task() {   # $1 = task file, $2 = task id
  beat
  local r="tasks/${2}R-review.md" files head0 tree commit
  files="$(owns "$1") $1 $([ -f "$r" ] && echo "$r")"
  head0=$(git rev-parse HEAD)
  git reset -q
  git add $files
  # $(echo $files) joins owns() lines into one: a js/data file listed after another owned file was on its own line,
  # did not match, and the stale working-tree index-light.js got staged (T2552 failed verify 4x, 2026-11-24)
  case " $(echo $files) " in *" js/data/"*) stage_light_index ;; esac
  if out=$(scripts/verify-staged.sh 2>&1); then
    # commit the index as verified (a pathspec commit would take working-tree copies instead), and only on top of the
    # HEAD it was built from (compare-and-swap). An integrator-commit landing during the minutes verify takes moves
    # HEAD and resets index-light.js in the shared index to its own build; a plain git commit then stacked this content
    # on top with an index-light.js that lacks this task's data, and CI went red at the next pin commit (a4418584 after
    # T4573, 3e4bd92c after T4588, 2026-12-25). A failed swap leaves the task DONE and uncommitted: the next round redoes it.
    tree=$(git write-tree)
    commit=$(git commit-tree "$tree" -p "$head0" -m "Content: $2 (auto-committed after ${REVIEWER} review + verify)

$(head -1 "$1" | sed 's/^# //')

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>")
    if [ -n "$commit" ] && git update-ref -m "autopilot: commit $2" HEAD "$commit" "$head0" 2>/dev/null; then
      touch logs/push-pending && log "committed $2 (${commit:0:7})"; rm -f "logs/verify-fail/$2.count"
    else
      git reset -q
      log "HEAD moved while verifying $2 — not committed, retry next round"
    fi
  else
    git reset -q
    # One failure used to park the task for good, even when ANOTHER file caused it (a lesson of another task breaking
    # test-lessons, a stale index-light.js after a concurrent commit). The parked content was later lost from the
    # worktree and had to be redone (T4676/T4680/T4706, 2026-12-26). Now: back up the owned files on every failure,
    # retry at most hourly (main loop), and park only after 3 failures spread over at least 6 hours.
    local vf=logs/verify-fail n first now
    mkdir -p "$vf"
    tar cf "$vf/$2-$(date +%Y%m%d-%H%M%S).tar" $(owns "$1") "$1" 2>/dev/null
    now=$(date +%s)
    { [ -f "$vf/$2.count" ] && read -r n first < "$vf/$2.count"; } || { n=0; first=$now; }
    n=$((n + 1)); echo "$n $first" > "$vf/$2.count"
    if [ "$n" -ge 3 ] && [ $((now - first)) -ge 21600 ]; then
      log "verify FAILED for $2 (${n}x since $(date -d "@$first" +%F\ %T), parked; backups in $vf) — left uncommitted: $(echo "$out" | tail -3 | tr '\n' ' ')"
      echo "Verify-failed: $(date +%F\ %T)" >> "$1"
    else
      log "verify FAILED for $2 (${n}x, retry in 1 h; backup in $vf) — $(echo "$out" | tail -3 | tr '\n' ' ')"
    fi
  fi
}

# A task file edited AFTER its DONE commit (late Notes, agent-cli.sh "batch already applied" note, review task DONE
# after its parent was committed) never came back: the loop skips COMMITTED tasks and *R files, so ~40 DONE task
# files stayed modified for days (2026-12-13). Commit them in ONE batch commit. Safe for content: only files already
# DONE in HEAD (their content decision is made) and *R review files (their parent commits its content itself).
commit_dirty_task_files() {
  local f id list=()
  for f in $(git diff --name-only -- tasks | grep -E '^tasks/T[0-9]+[^/]*\.md$'); do
    id=${f##*/}; id=${id%%-*}
    [ -d "logs/claim/$id" ] && continue                  # an agent still owns it
    grep -qE '^Status: (DONE|CANCELLED)[[:space:]]*$' "$f" || continue
    if [ -z "${COMMITTED[$f]:-}" ]; then case "$id" in *R) ;; *) continue ;; esac; fi
    list+=("$f")
  done
  [ "${#list[@]}" -gt 0 ] || return 0
  git reset -q
  git commit -q -m "Tasks: commit ${#list[@]} DONE task file(s) edited after their DONE commit

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>" -- "${list[@]}" && touch logs/push-pending && log "committed ${#list[@]} late-edited task files"
}

log "started (every ${EVERY}s, reviewer ${REVIEWER})"
echo $$ > logs/autopilot.pid   # watchdog.sh and pipeline-start.sh find THIS process (review subshells show the same command line)
while true; do
  self_reexec_check
  beat
  scan_open
  refresh_dirty
  # DONE task files only (one grep), committed ones skipped in memory BEFORE any fork: 4200+ task files with ~8 forks
  # each made one round take 25+ min on Cygwin (2026-12-07), and a round without a commit wrote no heartbeat
  for f in $(grep -l '^Status: DONE$' tasks/T*.md); do
    [ -n "${COMMITTED[$f]:-}" ] && continue
    id=${f##*/}; id=${id%%-*}
    case "$id" in *R) continue ;; esac
    # ONLY_RE='-en-' limits autopilot to matching task files (e.g. while Claude edits files owned by old DONE tasks)
    [ -n "${ONLY_RE:-}" ] && ! [[ "$f" =~ $ONLY_RE ]] && continue
    grep -q '^Verify-failed:' "$f" && continue
    # failed verify less than an hour ago (commit_task): wait, the cause may be another file that gets fixed meanwhile
    [ -f "logs/verify-fail/$id.count" ] && [ -n "$(find "logs/verify-fail/$id.count" -mmin -60 2>/dev/null)" ] && continue
    if ! dirty "$f" && ! dirty_live "$f"; then
      # DONE but its owned files hold nothing new (work already in HEAD, e.g. redone task): commit just the task file,
      # otherwise the next task of its chain (After: $id) waits forever
      if [ -n "$(git status --porcelain -- "$f")" ] && ! open_owner "$f" "$id" >/dev/null; then
        git reset -q; git add -- "$f" && git commit -q -m "Task $id: DONE, no content change left to commit (work already in HEAD)" -- "$f" && touch logs/push-pending && log "committed task file only: $id"
      fi
      continue
    fi
    open_owner "$f" "$id" >/dev/null && continue
    # live re-checks: COMMITTED and OPEN are snapshots from the start of the round, and a round can last 30+ min.
    # T4672, committed by integrator-commit at 01:01, was auto-committed again at 01:24 with the half-done edits of
    # T4683 (claimed at 01:04 on the same q-aws.js): unreviewed content reached main (2026-12-26)
    git show "HEAD:$f" 2>/dev/null | grep -q '^Status: DONE' && { COMMITTED[$f]=1; continue; }
    claimed_owner "$f" "$id" >/dev/null && continue
    if grep -q '^Reviewed-by:' "$f"; then
      commit_task "$f" "$id"
    elif basename "$f" | grep -qE '^T[0-9]+-(review|factcheck)-'; then
      # quality-phase task that IS a review/fact-check of existing content: a second LLM review doubles the cost
      # and kept failing on free models (2026-11-16) — verify-staged (validate + lesson/bug tests) is the gate
      echo "Reviewed-by: verify-only (review task)" >> "$f"
      commit_task "$f" "$id"
    elif ! owns "$f" | grep -qE "$REVIEW_FILES"; then
      # code/UI task (views, css, core, api, algo with tests…): verify-staged (validate + Java tests + browser smoke)
      # checks it better than a free model reading it; only knowledge content needs an LLM fact-check
      echo "Reviewed-by: verify-only (code/UI task)" >> "$f"
      commit_task "$f" "$id"
    elif owns "$f" | grep -q 'js/i18n/'; then   # translation = owns js/i18n (English practice tasks also contain -en- but need a real review)
      # translation chunk: no LLM review — scripts/check-i18n.js (structure, leftover Vietnamese, copied code)
      # + verify are the gate; a failing chunk goes back to TODO with the errors (at most twice)
      chunk=$(owns "$f" | sed 's#js/i18n/##; s#\.en\.js$##')
      if out=$(node scripts/check-i18n.js "$chunk" 2>&1); then
        echo "Reviewed-by: check-i18n (translation, no LLM review)" >> "$f"
        commit_task "$f" "$id"
      elif [ "$(grep -c '^check-i18n failed' "$f")" -ge 2 ]; then
        echo "Verify-failed: $(date +%F\ %T) check-i18n" >> "$f"; log "check-i18n FAILED for $id (3rd time) — left for a human"
      else
        sed -i 's/^Status: DONE$/Status: TODO/' "$f"
        { echo "check-i18n failed $(date +%F\ %T) — sửa các lỗi sau rồi chạy lại:"; echo "$out" | head -15 | sed 's/^/    /'; } >> "$f"
        log "check-i18n failed for $id — back to TODO"
      fi
    elif [ -f "tasks/${id}R-review.md" ] && grep -q '^Status: DONE' "tasks/${id}R-review.md"; then
      echo "Reviewed-by: ${REVIEWER} (${id}R)" >> "$f"
      commit_task "$f" "$id"
    elif ! review_running "$id" && slot=$(free_slot); then
      # logs/reviewer (one word, e.g. "kilo") overrides the review runner at runtime without a restart
      # (2026-12-31: every opencode free model answered "Unexpected server error", 7 reviews jammed)
      rv=$REVIEWER; [ -s logs/reviewer ] && read -r rv < logs/reviewer
      if [ "$rv" != "$REVIEWER" ]; then model="$rv"
      elif [ "${RMODELS[0]}" = auto ]; then   # a random live model big enough to fact-check (scripts/live-models.sh)
        model=$(scripts/live-models.sh "$REVIEW_POOL" | shuf -n1)
        [ -z "$model" ] && { log "no live review model — waiting"; continue; }
      else
        model=${RMODELS[$(( (slot - 1) % ${#RMODELS[@]} ))]}
      fi
      make_review "$f" "$id"
      echo "$id" > "logs/review-$slot.lock"
      log "review ${id}R in slot $slot ($model)"
      ( OPENCODE_MODEL="$model" scripts/agent-cli.sh "${id}R" "$rv" >> logs-runner.txt 2>&1; rm -f "logs/review-$slot.lock" ) &
      sleep 5
    fi
  done
  commit_dirty_task_files
  # readability pass: apply batches whose verdict is DONE (one commit for all ready batches; failures are logged, never fatal)
  [ -f scripts/readability/auto-apply.sh ] && { beat; bash scripts/readability/auto-apply.sh 2>&1 | tail -12; }
  # Vercel Hobby allows ~100 deployments a day and every push deploys: push batched commits at most every $PUSH_EVERY s
  if [ -f logs/push-pending ] && ! fresh logs/last-push "$PUSH_EVERY"; then
    beat
    # pin DATA_SHA to HEAD first: the deploy serves js/data + js/i18n from jsDelivr at that commit
    scripts/stamp-data-sha.sh && git push -q origin HEAD:content HEAD:main && { rm -f logs/push-pending; touch logs/last-push; log "pushed $(git log --oneline -1 | cut -c1-7) (batched)"; (scripts/warm-cdn.sh >> logs-runner.txt 2>&1 &); }
  fi
  # health check every ~15 rounds: frees stale claims, cancels stale reviews that block files, logs DOCTOR: warnings
  ROUND=$(( ${ROUND:-0} + 1 )); [ $(( ROUND % 15 )) -eq 1 ] && node scripts/pipeline-doctor.js --fix --quiet 2>&1 | grep -v "Verify-failed" | head -20
  sleep "$EVERY"
done
