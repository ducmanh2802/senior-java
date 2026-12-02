# Kiểm tra năng lực đầu vào (`#/assess`)

Task: T3052 (level mix: T3138). Files: `js/views/assess.js`, `css/views/assess.css`, `js/data/assess.js` (config only),
`scripts/check-assess.js` (wired into `scripts/validate.js`). No AI call.

## Flow

1. **Hồ sơ**: years of experience, self-estimated level, target level (`mid|senior|lead`), study hours per week,
   timeline in weeks. Values are clamped to `ASSESS.plan.bounds`.
2. **Bài test**: about 28 items picked from the existing quiz pool (`App.quiz()`, the `quiz` data group is awaited
   when the test starts, like `#/quiz`). The timer shows `mm:ss / 20:00` and turns orange after `ASSESS.minutes`, but
   never stops the test. Keys: `1`–`9` choose (multi-answer items toggle), `Enter`/`→` next (or skip when nothing
   is picked), `←` back. No feedback during the test.
3. **Kết quả**: overall score, level estimate, per-area bars, strengths/weaknesses, per-question review with the
   item's `explain` (rendered by `App.md`).
4. **Công ty**: cards from `window.COMPANIES` (name + focus chips, focus ids not in `topics.js` are dropped) plus
   "Chưa chọn công ty / chung". The biggest gaps are shown live.
5. **Lộ trình**: week-by-week plan from `window.PATH`; "Lưu lộ trình" stores it, "Làm lại test" restarts.

Revisiting `#/assess` with a saved plan shows the plan (current week open and highlighted) with "Đổi công ty"
(re-plans from the last test's scores) and "Làm lại test" (`R`). `#/path` shows a one-line banner linking to the
plan (or inviting to take the test); the dashboard shows a compact card "Lộ trình của bạn: tuần N/M".

## Test selection (`buildTest`)

- Seeded PRNG (mulberry32). Seed = `20261201 + (history.length + 1) × 7919`: the same attempt number always gives
  the same test; a retake gets a different one. The seed is stored in the history entry.
- Quiz items are sorted by id, then shuffled per topic with the seed.
- For each area: take items round-robin over `area.topics` until `area.count`; at most `maxMultiPerArea` "(Chọn N)"
  items per area; if still short, the same over `area.fallback`. An item is never used twice.
- Options are shuffled with the same PRNG; the whole list is shuffled at the end (areas interleave).
- **Level mix** (T3138): quiz items may carry `level: 'mid'|'senior'|'lead'` (AGENTS.md §4; suggestions from
  `node scripts/tag-quiz-level.js`). When some item of the area's `topics` has a level, `take()` fills the area's
  slots from `ASSESS.levelMix` in order (`['mid', 'senior', 'lead', …]`: count 3 = 1 mid + 1 senior + 1 lead,
  count 2 = 1 mid + 1 senior), each slot taking the first unused item of that level, rotating over the topics.
  Slots with no item of that level are filled round-robin with **untagged** items first, then any remaining item;
  the same then runs over `fallback` if still short. `maxMultiPerArea` still applies.
- When no item of the area's topics has a level, selection is exactly the original round-robin: same seed, same
  test (the level code consumes no random numbers).

## Scoring

- Item credit: single answer = 1 if correct, else 0. Multi answer = `max(0, (right picks − wrong picks) / answers)`.
  Skipped = 0.
- Area score = `round(100 × Σ weight × credit / Σ weight)` over that area's items, weight from
  `ASSESS.levelWeight` (`mid 1 · senior 1.5 · lead 2`), untagged items weigh 1 (so without levels it is the plain mean).
- `levelAcc` = % credit on the senior-tagged and on the lead-tagged items, each kept only when at least
  `levels.minLevelItems` (3) such items were asked.
- Overall = weighted mean of area scores (`area.weight`, default 1; `arch` has 1.2).
- Level estimate (thresholds in `ASSESS.levels`):
  - `lead` if overall ≥ `levels.lead` (78) **and** area `arch` ≥ `levels.leadArch` (70)
  - `senior` if overall ≥ `levels.senior` (58)
  - Hard-item gate (only when `levelAcc` has the level): `lead` also needs `levelAcc.lead` ≥ `levels.leadItems` (50)
    and `levelAcc.senior` ≥ `levels.seniorItems` (50); `senior` also needs `levelAcc.senior` ≥ `levels.seniorItems`.
    A high score made of easy items therefore does not read as lead.
  - else `mid`
- Strengths: area ≥ `strongAt` (75). Weaknesses: area < `weakBelow` (50).
- The profile does not change the score; it is shown next to the estimate ("bạn tự đánh giá … · mục tiêu …").

## Company gap

`gap(area) = (100 − score) × (1 + companyBoost if any area topic ∈ company.focus)`, sorted descending. Untested
areas use `plan.untestedScore` (50). With "chung", `gap = 100 − score`.

## Plan generation (`buildPlan`)

1. **Stage score**: mean score of the areas whose `topics` contain one of the stage's `quizTopics`;
   `null` (= untested, treated as `untestedScore`) when none (today: path-13, path-14, path-15).
2. **Mode** per stage, first match wins:
   - `skip` (optional): id in `plan.optionalStages` and not in company focus
   - `skip` (later): target is `mid`, stage phase is `plan.seniorPhase` and not in company focus
   - `skip` (strong): score ≥ `plan.skipAt` (90) and not in company focus
   - `review`: score ≥ `plan.reviewAt` (80) — only key questions (flashcards) + one quiz, no lessons
   - `full`: lessons + key questions + quiz
   - If that leaves nothing in `full`/`review` (strong everywhere), every non-optional stage becomes `review`
     so the plan is never empty.
3. **Priority** = `(100 − score) / 100 × (1 + companyBoost if stage in company focus)`.
4. **Order** (respects `requires`): Kahn's algorithm over the scheduled stages. A require is met when the
   required stage is not studied in full (skipped or review = already strong) or has already been placed.
   Among available stages: `full` before `review`, then highest priority, then path order. So a weak stage the
   company cares about moves forward as soon as its prerequisites are mastered or placed; review stages end up at the end.
5. **Items**: each not-yet-known lesson (`minutes` from the lesson, default `lessonMinutes` 25), key questions
   (`questionMinutes` 12 × count; link `#/bank/<topic>` or `#/flash/<topic>` in review mode), one quiz
   (`quizMinutes` 20, link `#/quiz`). Lessons already marked known are left out.
6. **Weeks**: items packed in order into weeks of `hours × 60` minutes (an item never splits; an item bigger than a
   week gets its own week). Weeks after `timeline` are flagged "sau hạn" and the summary suggests
   `ceil(total hours / timeline)` hours per week.
7. **Current week** = whole weeks since `plan.createdAt` + 1, clamped to the plan length.

## Storage

`App.store.data.assess`:

```json
{
  "history": [{ "at": 0, "seed": 0, "seconds": 0, "profile": {}, "answers": [{ "id": "qz-…", "area": "core", "level": "senior", "picks": [2], "credit": 1 }],
                "scores": { "core": 67 }, "overall": 61, "level": "senior", "levelAcc": { "senior": 67, "lead": 33 }, "company": "momo" }],
  "plan": { "companyId": "momo", "companyName": "MoMo", "createdAt": 0, "profile": {}, "hours": 8, "timeline": 16,
            "totalMinutes": 0, "needHours": 0, "stages": [{ "id": "path-01", "mode": "full", "why": "", "score": 40, "inFocus": true, "rank": 0 }],
            "weeks": [{ "n": 1, "m": 470, "over": false, "items": [{ "k": "lesson|questions|review|quiz", "id": "…", "t": "title", "m": 25, "st": "path-01" }] }] },
  "updatedAt": 0
}
```

History keeps the 10 newest attempts (newest first); `picks` are indexes into the item's original `options`.
`answers[].level` and `levelAcc` exist only when the test had tagged items; re-planning from history passes the
saved `levelAcc` to `summarize` so the level estimate stays the same.
`company` of the newest entry is set when a plan is saved. Finishing a test also logs one `quiz` activity.

## Checks

- `node scripts/check-assess.js` (also run by `scripts/validate.js`): area ids, topic/fallback ids exist, each area
  has ≥ `count` quiz items, total 15–40 questions, thresholds ordered, plan settings in range, optional stages exist,
  `levelMix`/`levelWeight`/`levels.*Items` valid. Warnings (also shown by `validate.js`): no quiz item has a level
  yet, or an area's `topics` have no senior- or no lead-tagged item (the mix cannot separate those levels there).
- Pure helpers are exposed as `App.assess` (`buildTest`, `score`, `summarize`, `itemWeight`, `gaps`, `buildPlan`, `currentWeek`)
  for Node checks with `scripts/browser-shim.js`.
