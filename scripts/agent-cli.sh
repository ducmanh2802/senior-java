#!/usr/bin/env bash
# Run one task with a specific agent CLI (same prompt and rules as run-agents.sh).
#   scripts/agent-cli.sh T83 kilo     -> Kilo Code CLI, model kilo/kilo-auto/free (free router)
#   scripts/agent-cli.sh T82 codex    -> OpenAI Codex CLI (uses the ChatGPT login on this machine)
#   scripts/agent-cli.sh T58 gemini   -> Gemini CLI (Gemini API key in ~/.gemini)
#   scripts/agent-cli.sh T90 agy      -> Antigravity CLI (Google login; AGY_MODEL, see: agy models)
#   scripts/agent-cli.sh T91 cline    -> Cline CLI (model configured in ~/.cline)
# Log: logs/<task>.log; start/end lines on stdout (append to logs-runner.txt).
set -u
cd "$(dirname "$0")/.."
id="$1"; runner="${2:-kilo}"
file=$(ls tasks/"$id"-*.md 2>/dev/null | head -1)
[ -n "$file" ] || { echo "no task file for $id"; exit 1; }
prompt="Bạn là agent thực hiện task $id của dự án này. Trước tiên hãy đọc kỹ AGENTS.md và $file. \
Sau đó thực hiện ĐẦY ĐỦ task: chỉ sửa các file mà task sở hữu, chạy 'node scripts/validate.js' tới khi OK, \
không git commit, và cuối cùng cập nhật Status: DONE kèm ghi chú vào $file. Làm việc tự động đến khi xong, không hỏi lại. Nếu file của bạn đã có nội dung từ lần chạy trước bị gián đoạn: đọc lại, giữ phần tốt, sửa lỗi cú pháp và làm tiếp phần còn thiếu. Tuân thủ tuyệt đối luật 8-9 trong AGENTS.md: không kill tiến trình theo tên, không mở trình duyệt, không npm install."
# Reader profile for every content task (user request 2026-10-28): explain from the ground up.
prompt="$prompt NGƯỜI ĐỌC (áp dụng cho mọi nội dung câu hỏi/bài học/đáp án): dev Java khoảng 4 năm nhưng CHƯA tiếp xúc nhiều công nghệ (Kafka, Kubernetes, Redis, AWS, observability...) và đang ôn phỏng vấn. Viết THẬT CHI TIẾT, DỄ HIỂU như dạy người mới: giải thích mọi thuật ngữ ở lần đầu xuất hiện (1 câu, kèm ví dụ đời thường nếu được); đi từng bước 'cái gì → vì sao cần → hoạt động thế nào → ví dụ cụ thể (code/số liệu/sơ đồ ASCII) → lỗi hay gặp → trả lời phỏng vấn thế nào'; không giả định người đọc đã biết; vẫn phải đúng kỹ thuật."
prompt="$prompt LUẬT SHELL TRÊN WINDOWS: KHÔNG BAO GIỜ gọi trực tiếp một file .js như lệnh (Windows sẽ mở bằng WScript và treo) — luôn dùng 'node <file>'; để đọc/tìm trong file dùng công cụ đọc file hoặc 'grep -n "pattern" file' với pattern đặt trong dấu nháy; trong PowerShell dấu ; là tách lệnh nên phải đặt trong nháy."
# back up the files this task owns: a dying free model can leave them half-written or garbled
bak="logs/backup/$id-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$bak"
# registry of runs in progress (2026-12-07): the guard of a run that ends keeps the files of every OTHER run still in
# progress (task or review), whatever the worker claims / review locks say at that moment. A guard reverted the
# edits of a task running in parallel (T3363's dashboard.js, reverted by T3367's guard on 2026-12-07).
mkdir -p logs/running; reg="logs/running/$id.$$"; echo "$runner $(date +%s)" > "$reg"; trap 'rm -f "$reg"' EXIT
# Readability batch already reviewed + applied (2026-12-12): apply.js --target worktree writes
# logs/readability/out/<batch>.applied. Re-running such a task only produced duplicate diagrams/stems, so close it.
for f in $(grep -m1 '^Owns:' "$file" | grep -o '`logs/readability/out/[^`]*`' | tr -d '`'); do
  m="${f%/}"; m="${m%.json}.applied"
  [ -f "$m" ] || continue
  sed -i 's/^Status: .*$/Status: DONE/' "$file"
  printf '\n- %s: batch %s đã được duyệt và áp vào js/data (%s), không chạy lại.\n' "$(date +%F)" "$(basename "${m%.applied}")" "$m" >> "$file"
  echo "agent-cli: $id bỏ qua, batch đã áp"; exit 0
done
for f in $(grep -m1 '^Owns:' "$file" | grep -o '`[^`]*`' | tr -d '`'); do [ -f "$f" ] && cp "$f" "$bak/"; done
# Guard (2026-11-08): free agents sometimes rewrite files they do not own (a translation task overwrote q-api.js,
# q-kotlin.js and lessons-autotest.js with its English chunk). Snapshot js/css (not scripts: integrator edits them while agents run) before the run; afterwards
# restore every changed file that neither this task nor another running task (claim / review lock) owns.
find js css index.html -type f ! -name index-light.js -print0 2>/dev/null | xargs -0 md5sum > "$bak/before.md5"
tar cf "$bak/snap.tar" js css index.html 2>/dev/null
# Free models sometimes hang silently (process alive, no output). Run the agent in the background and stop it BY PID
# when logs/<id>.log has not changed for $STALL seconds; the caller then sees the task still TODO and retries later.
run_agent() {
  "$@" > "logs/$id.log" 2>&1 &
  local pid=$!
  while kill -0 "$pid" 2>/dev/null; do
    sleep 30
    if [ $(( $(date +%s) - $(date -r "logs/$id.log" +%s) )) -gt "${STALL:-600}" ]; then
      echo "[$(date +%T)] stalled $id — no output for ${STALL:-600}s, stopping its process"
      [ -n "${OPENCODE_MODEL:-}" ] && grep -vxF "$OPENCODE_MODEL" logs/live-models.txt > logs/live-models.tmp && mv -f logs/live-models.tmp logs/live-models.txt 2>/dev/null   # a hung model is skipped until the next probe
      taskkill //PID "$(cat /proc/$pid/winpid 2>/dev/null)" //T //F > /dev/null 2>&1 || kill "$pid" 2>/dev/null
      break
    fi
  done
  wait "$pid"
}
echo "[$(date +%T)] start $id ($runner) backup=$bak"
run_with() {   # $1 = prompt
local prompt="$1"
case "$runner" in
  # Claude Code (user's subscription): non-interactive, edits allowed, shell limited to read/check commands; when the
  # usage limit is hit the task stays TODO and worker.sh retries after BACKOFF, i.e. it resumes after the reset by itself
  claude) run_agent claude -p "$prompt" --permission-mode acceptEdits --allowedTools "Read" "Edit" "Write" "Glob" "Grep" "Bash(node:*)" "Bash(ls:*)" "Bash(grep:*)" "Bash(cat:*)" "Bash(head:*)" "Bash(tail:*)" "Bash(wc:*)" "Bash(git status:*)" "Bash(git diff:*)" "Bash(git log:*)" "Bash(git show:*)" "Bash(curl -sI:*)" --disallowedTools "Bash(git commit:*)" "Bash(git push:*)" "Bash(rm:*)" ;;
  kilo)   run_agent scripts/kilo-run.sh "$id" "$prompt" ;;   # falls back to other free kilo models when one hits its usage limit
  opencode) run_agent opencode run -m "${OPENCODE_MODEL:-opencode/deepseek-v4.1-flash-free}" --title "$id" "$prompt" ;;
  codex)  run_agent codex ${CODEX_ARGS:-} exec -s workspace-write --skip-git-repo-check "$prompt" ;;
  gemini) run_agent env GEMINI_CLI_TRUST_WORKSPACE=true gemini -y -p "$prompt" ;;
  qoder)  run_agent scripts/qoder-run.sh "$prompt" ;;   # Qoder account (qodercli login); falls back to cheaper models when credits run out
  cline)  run_agent cline -y --cwd "$PWD" "$prompt" ;;   # Cline CLI, provider/model from ~/.cline (cline-pass deepseek-v4-flash, free)
  agy)    run_agent /c/Users/Windows/AppData/Local/Microsoft/WinGet/Links/agy.exe --print-timeout 0 --model "${AGY_MODEL:-claude-opus-4-6-thinking}" -p "$prompt" ;;   # shell commands limited to the allowlist in ~/.gemini/antigravity-cli/settings.json
  copilot) run_agent copilot -p "$prompt" --model "${COPILOT_MODEL:-auto}" --allow-tool write --allow-tool 'shell(node:*)' --allow-tool 'shell(grep:*)' --allow-tool 'shell(ls:*)' --deny-tool 'shell(git:*)' --deny-tool 'shell(gh:*)' --deny-url '*' ;;   # GitHub Copilot CLI (free plan, AI credits); file edits + node only
  kiro)   run_agent "$LOCALAPPDATA/Kiro-Cli/kiro-cli.exe" chat --no-interactive --trust-workspace --model "${KIRO_MODEL:-minimax-m2.5}" --trust-tools=fs_read,fs_write,execute_bash "$prompt" ;;   # Kiro Free plan (50 credits/month)
  *) echo "unknown runner $runner"; exit 1 ;;
esac
}
run_with "$prompt"
code=$?
# Self-fix (2026-12-12): a task marked DONE gets scripts/check-owned.js (syntax, stray CJK, validate errors of its own
# files, new lessons/katas' Java tests 3x). Errors go back to the SAME agent, at most FIX_ROUNDS more runs, so autopilot
# no longer parks it as Verify-failed for the integrator. Still failing: the errors are noted in the task file.
for round in $(seq 1 "${FIX_ROUNDS:-2}"); do
  grep -q '^Status: DONE' "$file" || break
  chk=$(node scripts/check-owned.js "$file" 2>&1) && { echo "[$(date +%T)] check-owned $id: OK"; break; }
  echo "[$(date +%T)] check-owned $id: lỗi, agent sửa lại (vòng $round)"
  fixp="Bạn là agent đã làm task $id (file $file). Task đã ghi DONE nhưng kiểm tra tự động (node scripts/check-owned.js $file) còn lỗi dưới đây. Đọc AGENTS.md, sửa ĐÚNG các lỗi này trong file task sở hữu, giữ nguyên phần nội dung đúng, không xoá nội dung người khác, không git commit. Chạy lại 'node scripts/check-owned.js $file' tới khi in 'check-owned: OK', rồi giữ Status: DONE. Luật 8-9 AGENTS.md vẫn áp dụng. LỖI:
$(echo "$chk" | head -c 6000)"
  run_with "$fixp" >> /dev/null 2>&1
  sed -i 's/^Status: DONE[ —:-].*$/Status: DONE/' "$file"
  [ "$round" = "${FIX_ROUNDS:-2}" ] && ! node scripts/check-owned.js "$file" > /dev/null 2>&1 &&
    printf '\nSelf-check còn lỗi sau %s vòng sửa (%s):\n%s\n' "$round" "$(date +%F\ %T)" "$(echo "$chk" | head -c 1500)" >> "$file"
done
# Owns: files of task file $1 (every `...` on its first Owns: line, like grep -m1 '^Owns:' | grep -o), appended to OWNED.
# Bash builtins only (2026-12-25): a fork from a worker's agent-cli took ~2.5 s on this box, and the old grep|grep|tr per
# owner made this guard slow enough to act on a stale owner list (see owners_now).
owns_of() {
  local l rest
  while IFS= read -r l || [ -n "$l" ]; do
    case "$l" in Owns:*)
      rest=${l%$'\r'}
      while [[ $rest == *'`'*'`'* ]]; do rest=${rest#*'`'}; OWNED="$OWNED ${rest%%'`'*}"; rest=${rest#*'`'}; done
      return ;;
    esac
  done < "$1"
}
owned_by() { local t; OWNED=""; for t in tasks/"$1"-*.md; do [ -f "$t" ] && owns_of "$t"; done; }   # all files with this id: two tasks may share an id
# files that another claim, review lock or run in progress owns RIGHT NOW, in NOW_KEEP. Read again just before each
# revert: on 2026-12-25 the owner list was read 20-35 min before the reverts (slow checks in between), claims made in
# that window were missing, and this guard reverted q-api.js (T4585), lessons-spring.js (T4608), lessons-security.js (T3022).
owners_now() {
  local a d lk; NOW_KEEP=""
  for d in logs/claim/*/; do
    [ -d "$d" ] || continue
    a=${d%/}; a=${a##*/}
    [ "$a" = "$id" ] || { owned_by "$a"; NOW_KEEP="$NOW_KEEP $OWNED "; }
  done
  for lk in logs/review-*.lock; do   # a review lock holds the id of the task under review; the review task is <id>R
    [ -f "$lk" ] || continue
    a=""; read -r a < "$lk"; a=${a%$'\r'}
    [ -n "$a" ] && [ "${a}R" != "$id" ] && { owned_by "${a}R"; NOW_KEEP="$NOW_KEEP $OWNED "; }
  done
  # runs in progress: registry entries younger than 6 h (an entry left by a run killed with -9 expires)
  for a in $(find logs/running -type f -mmin -360 2>/dev/null | sed 's#.*/##; s#\.[0-9$]*$##'); do   # <id>.<pid> → <id>
    [ "$a" = "$id" ] || { owned_by "$a"; NOW_KEEP="$NOW_KEEP $OWNED "; }
  done
}
owned_by "$id"; keep=" $OWNED $file "
# also keep work of tasks that finished (DONE) but are not committed yet: no claim any more, still waiting for review
committed=" $(git grep -l '^Status: DONE$' HEAD -- tasks/ 2>/dev/null | sed 's#^HEAD:##' | tr '
' ' ') "
_is_done() { local l; while IFS= read -r l || [ -n "$l" ]; do [ "$l" = "Status: DONE" ] && return 0; done < "$1"; return 1; }   # = grep -q '^Status: DONE$'
ref3d=$(mktemp) && touch -d '3 days ago' "$ref3d"
for t in $(git status --porcelain -- tasks/ | awk '{print $NF}'); do
  [ -f "$t" ] || continue   # deleted (a backlog file moved, …): nothing to keep, and no fork spent on it
  # legacy dirty task files (older than 3 days) are ignored. Was 6 h: a task DONE since the day before, waiting for its
  # commit, lost its reviewer's fixes to the guard of another run (labs-incident.js, T3351, 2026-12-07)
  [ "$t" -nt "$ref3d" ] || continue
  case "$t" in *R-review.md) continue ;; esac
  _is_done "$t" || continue
  case "$committed" in *" $t "*) continue ;; esac
  OWNED=""; owns_of "$t"; keep="$keep $OWNED "
done
rm -f "$ref3d"
for f in $(md5sum -c --quiet "$bak/before.md5" 2>/dev/null | sed -n 's/: FAILED.*//p'); do
  case "$keep" in *" $f "*) continue ;; esac
  # integrator committed this file while the agent ran (working tree == HEAD): keep it, do not roll back
  git diff --quiet HEAD -- "$f" 2>/dev/null && continue
  owners_now
  case "$NOW_KEEP" in *" $f "*) continue ;; esac
  tar xf "$bak/snap.tar" "$f" && echo "[$(date +%T)] guard $id: reverted unowned edit to $f" &&
    echo "[$(date '+%F %T')] $id reverted $f; claims: $(ls logs/claim 2>/dev/null | tr '
' ' ')keep:$keep now:$NOW_KEEP" >> logs/guard-debug.log
done
rm -f "$bak/snap.tar"
# agents often write "Status: DONE — notes…"; autopilot needs the bare line
sed -i 's/^Status: DONE[ —:-].*$/Status: DONE/' "$file"
echo "[$(date +%T)] end   $id exit=$code ($runner)"
