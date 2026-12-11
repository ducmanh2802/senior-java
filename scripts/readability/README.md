# Readability pass (2026-12)

Makes learning content easier to read without agents touching `js/data` directly:

| Batch | What the agent writes | Verified by |
|---|---|---|
| `stems-NN` | clearer question stems `{id, q_new}` | integrator / LLM verdict file |
| `ascii-NN` | ASCII drawing → `~~~flow`/`~~~seq` `{id, field:'a', op:'replace_block', block, new}` | integrator / LLM verdict file |
| `lesson-NN` | one diagram per lesson `{id, field:'body', op:'insert_after', old, new}` | integrator / LLM verdict file |
| `dia-<kind>-NN` | the same text with Vietnamese diacritics, as `out/<batch>/<id>__<field>.txt` | automatic: strip(new) === strip(old) |

Flow:
1. `node scripts/readability/prep.js` builds `logs/readability/in/*.json` once (`--force` renames batches: only before tasks exist).
2. Agents (tasks `T…-read-*`) use `show.js` (brief / batch / dump) and write `logs/readability/out/<batch>…`, checked by `check.js`.
3. Integrator writes `out/<batch>.verdict.json` (`approve | fix | reject` per row) for stems/ascii/lesson batches.
4. `node scripts/readability/apply.js --batches a,b --target head --outdir <dir>` → commit those files with
   `scripts/integrator-commit.sh "msg" js/data/f.js=<dir>/f.js …`, then `apply.js --batches a,b --target worktree`
   (idempotent) so files other agents are editing keep the change.
