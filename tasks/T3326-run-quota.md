# T3326 — Chạy code bài tập không ăn hạn mức AI + chạy offline (tải Main.java)

Status: DONE
Agent: claude
Owns: `supabase/schema.sql`, `api/run.js`, `api/_lib.js`, `js/core/ai.js`, `js/views/algo.js`, `css/views/algo.css`, `js/views/learn.js`, `js/views/bugs.js`, `docs/PAYMENTS.md`

Từ docs/AUDIT.md: mục 2, 3

## Notes

- Server: code runs no longer spend the AI quota. The limits live in one place, `api/_lib.js` → `RUN_LIMITS = { freePerDay: 60, proPerDay: 300, perMinute: 10 }`. `chargeRun()` calls the new SQL `consume_run_quota(p_user, p_daily_free, p_daily_pro, p_per_minute)`, which returns the daily count, -1 when the daily limit is reached, or -2 when the burst limit is hit. Runs are still recorded in `ai_usage` with kind 'run'. Errors: 429 `run_quota_exceeded` and 429 `run_rate_limited` (with `Retry-After: 60`). Passcode callers are unchanged: they have no quota, only the per-IP `guard()` limit. If the function is missing (migration not run yet), runs are allowed with an in-memory burst limit only.
- SQL (owner must run): the `T3326` block appended to the end of `supabase/schema.sql`. It adds the table `run_burst` (RLS on, no policies), the function `consume_run_quota`, and a `create or replace` of `consume_ai_quota` with the same signature, whose daily AI sum now excludes 'run'. The block is idempotent.
- Client: `App.code.offline(el, {userCode, tests, error, onResult})`, plus `mainFirst` / `download` / `fromPaste`, in `js/core/ai.js`. The panel offers "⬇️ Tải Main.java" (assemble + Main moved first so that `java Main.java` works), the commands `javac -encoding UTF-8 Main.java && java Main` / `java Main.java`, and a paste box that renders with `App.ui.runResult` and calls `onResult`. algo/learn/bugs show this panel on any run error or when `configured === false`. learn/bugs mark the exercise done when the pasted output passes everything; algo keeps the run for AI review.
- Verified: `node --check` passes. Mock tests of api/run.js covered 5 cases: AI exhausted but run OK with the AI RPC never called; daily limit returns 429 with no upstream call; Pro is allowed past 60; the 11th run in a minute is rate-limited; and the no-migration fallback. The offline panel was tested with a fake element: pasted PASS/FAIL/RESULT, a compile error, garbage and empty input all rendered with no undefined/NaN. mainFirst was checked on 787 programs (lines preserved). JDK 17 `java Main.java` on 8 references passed 100%. validate: the only error is the stale `index-light.js`, caused by other agents' data edits and not by this task.
- Proposals (files I do not own):
  1. `js/core/auth.js` `usageToday()`: `used` still adds `byKind.run`, so the account page counts runs against the AI limit. Change it to `grade + review` and show run separately as "x/60" (free) or "x/300" (pro).
  2. `js/views/pricing.js` `pricing.f.aiFree`: remove "chạy code" from the AI uses text, and add a line "60 lần chạy code/ngày (Pro 300)".
  3. Optional: show the remaining runs next to the Chạy button (AUDIT item 2).
