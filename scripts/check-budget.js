#!/usr/bin/env node
/*
 * Payload budget: bytes index.html loads eagerly (local <script src> + <link rel=stylesheet>), and per route
 * the eager bytes + the data groups that route awaits (js/core/data-manifest.js). Fails if over budget.
 *   node scripts/check-budget.js
 * Raise a budget only on purpose (and say why in the commit); see docs/PERFORMANCE.md.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const M = require(path.join(ROOT, 'js', 'core', 'data-manifest.js'));

// Budgets in bytes (uncompressed). Eager = parser-blocking shell (core + views + css + tiny data); ~810 KB
// when this script was added (was ~8.5 MB when index.html loaded every data file).
// 410 → 420 KB 2026-12-31: js/core/game.js (gamified learning, docs/superpowers/plans/2026-12-31-game-learning.md)
const BUDGET_EAGER = 420 * 1024;    // views lazy since 2026-11-04 (was 1000 KB with all 21 views + css eager)
// Routes that must stay light (no question bank): data awaited before render. Other routes are reported only,
// since they legitimately need the bank (which grows with content) — the win there is the parallel, non-blocking load.
// quiz/exam: 1500 → 1800 KB when the pool passed 630 questions (quiz-gaps.js, 2026-10-30).
// quiz: 1800 → 300 KB (2026-11-07): the setup screen reads the light index, the view awaits the quiz group on start.
// exam: 1800 → 300 KB (2026-11-07): pick screen from the light index, other screens await the quiz group.
// speak: 300 → 500 KB (2026-11-15): drill content keeps growing (335 KB); CI failed on every push.
// quiz/exam/roadmap/account 300 → 500 KB, dashboard 700 → 1000 KB (2026-11-15): all read index-light.js, which grows with content (300 KB).
// 2026-11-27: content grows every day and CI failed on every push (labs 3.3 MB, learn 9.3 MB, spring bank 2.6 MB,
// index-light routes at 457/500 KB). Raised with ~50% headroom: index routes 800 KB, speak 800 KB, algo 2 MB,
// learn 14 MB, labs 5 MB, bugs/sd 3 MB, bank topic 4 MB, dashboard 1500 KB.
const BUDGET_ROUTE_DATA = { quiz: 800 * 1024, exam: 800 * 1024, algo: 2048 * 1024, speak: 800 * 1024, news: 0,
  'legal/privacy': 0, 'legal/terms': 0, roadmap: 800 * 1024, account: 800 * 1024, bank: 800 * 1024,
  learn: 1024 * 1024, labs: 800 * 1024, bugs: 3072 * 1024, sd: 3584 * 1024,   // sd 3 → 3.5 MB 2026-12-23: sd-problems.js grew to 2.2 MB; split it (task) before raising again
  // 2026-12-02 (T3329, docs/AUDIT.md #12): these routes no longer await the whole bank. legal/about counts from the
  // light index (was 29.6 MB), mock/interview/jobs-prep load q:<file> groups of the chosen topics after the user acts
  // (were 23.1 / 22.4 / 22.5 MB), projects reads lesson titles from the index (was 11.9 MB). ~50% headroom.
  mock: 800 * 1024, legal: 800 * 1024, 'legal/about': 800 * 1024, interview: 1200 * 1024, 'jobs/prep': 500 * 1024,
  projects: 2560 * 1024, path: 1200 * 1024,   // 1024 → 1200 KB (2026-12-17): index-light grows with every question; real fix = split index-light (PLAN-v5 TP-05)
  // #/review (today's SRS queue): light index only; question text loads per topic for the rows on screen
  review: 800 * 1024,
  // #/play (Trận tối, 2026-12-31): light index only; pathdata and a track's lesson file load after the first render
  play: 800 * 1024,
  // #/play/map (Bản đồ track, Task 11): light index + pathdata + related (~1150 KB raw, budget 1200 KB)
  'play/map': 1200 * 1024 };
// Landing page: eager shell + awaited data, total. The dashboard renders from the generated light index
// (js/data/index-light.js, ~100 KB) instead of the ~6 MB of questions/lessons/algos it used to await.
const BUDGET_ROUTE_TOTAL = { dashboard: 1500 * 1024 };   // 1200 → 700 KB when views went lazy (2026-11-04)

const size = f => { try { return fs.statSync(path.join(ROOT, f)).size; } catch (e) { return 0; } };
const kb = n => (n / 1024).toFixed(0).padStart(6) + ' KB';

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const local = u => !/^(https?:)?\/\//.test(u);
const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]).filter(local);
const css = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"/g)].map(m => m[1]).filter(local);
const missing = scripts.concat(css).filter(f => !fs.existsSync(path.join(ROOT, f)));

const cat = f => f.startsWith('js/data/') ? 'data (eager)' : f.startsWith('js/views/') ? 'views'
  : f.startsWith('js/') ? 'core' : f.endsWith('.css') ? 'css' : 'other';
const byCat = {};
let eager = size('index.html');
byCat.html = eager;
for (const f of scripts.concat(css)) { const n = size(f); eager += n; byCat[cat(f)] = (byCat[cat(f)] || 0) + n; }

console.log('Eager (index.html + local scripts + css):');
for (const [k, v] of Object.entries(byCat)) console.log('  ' + k.padEnd(14) + kb(v));
console.log('  ' + 'TOTAL'.padEnd(14) + kb(eager) + '   budget' + kb(BUDGET_EAGER));

const groupBytes = {};
for (const [g, files] of Object.entries(M.groups)) groupBytes[g] = files.reduce((s, f) => s + size('js/data/' + f), 0);
// per-file groups (q:<file>, l:<file>) repeat files of 'questions' / 'lessons': not listed or summed twice
const perFile = g => /^[ql]:/.test(g);
const allData = Object.entries(groupBytes).filter(([g]) => !perFile(g)).reduce((a, [, b]) => a + b, 0);
console.log('\nLazy data groups (App.need):');
for (const [g, n] of Object.entries(groupBytes)) if (!perFile(g)) console.log('  ' + g.padEnd(14) + kb(n));
console.log('  ' + 'TOTAL'.padEnd(14) + kb(allData));

// lazy views (manifest.views): js/views/<v>.js + css/views/<v>.css, loaded on the first visit of the route
const viewBytes = {};
for (const v of M.views || []) {
  for (const f of ['js/views/' + v + '.js', 'css/views/' + v + '.css']) if (!fs.existsSync(path.join(ROOT, f))) missing.push(f + ' (manifest.views)');
  viewBytes[v] = size('js/views/' + v + '.js') + size('css/views/' + v + '.css');
}
if (/src="js\/views\/|href="css\/views\//.test(html)) missing.push('index.html must not load view files (they are lazy, see manifest.views)');

const problems = [];
if (missing.length) problems.push('missing / misplaced files: ' + missing.join(', '));
if (eager > BUDGET_EAGER) problems.push(`eager payload ${kb(eager).trim()} > budget ${kb(BUDGET_EAGER).trim()}`);
console.log('\nPer route: data awaited before render (eager shell not included):');
for (const [r, gs] of Object.entries(M.routes)) {
  const n = gs.reduce((s, g) => s + (groupBytes[g] || 0), 0);
  const b = BUDGET_ROUTE_DATA[r];
  const over = b != null && n > b;
  console.log('  ' + r.padEnd(14) + kb(n) + (b != null ? ' (budget' + kb(b) + ')' : '                  ') + '  [' + gs.join(', ') + ']' + (over ? '  OVER' : ''));
  if (over) problems.push(`route ${r}: ${kb(n).trim()} > budget ${kb(b).trim()}`);
}
// #/bank/<topic> và #/flash/<topic>: index-light + nhóm q:<file> của chủ đề (+ glossary) phải ≤ 4 MB
const topicSandbox = { window: {} };
vm.createContext(topicSandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'data', 'topics.js'), 'utf8'), topicSandbox, { filename: 'topics.js' });
const TOPICS = topicSandbox.window.TOPICS || [];
const TOPIC_BUDGET = 4 * 1024 * 1024;
const indexBytes = size('js/data/index-light.js');
const glossaryBytes = ['glossary-dist.js', 'glossary-java.js', 'glossary-infra.js'].reduce(function (s, f) { return s + size('js/data/' + f); }, 0);
console.log('\nPer topic: #/bank/<topic> và #/flash/<topic> (index + q:<file> + glossary):');
let maxTopic = 0;
let maxTopicName = '';
TOPICS.forEach(function (t) {
  if (!t.file) return;
  const n = indexBytes + glossaryBytes + size('js/data/' + t.file);
  if (n > maxTopic) { maxTopic = n; maxTopicName = t.id + ' (' + t.file + ')'; }
  const over = n > TOPIC_BUDGET;
  console.log('  ' + ('#/bank/' + t.id).padEnd(16) + kb(n) + ' (budget 4 MB)   [q:' + t.file + ']' + (over ? '  OVER' : ''));
  if (over) problems.push(`#/bank/${t.id}: ${kb(n).trim()} > budget 4 MB`);
});
console.log('  ' + 'max topic'.padEnd(16) + kb(maxTopic) + '  (' + maxTopicName + ')');
// #/learn/<lessonId>: only that track's lesson file (l:<file>) + index + glossary + related (T3329)
const LESSON_BUDGET = 3 * 1024 * 1024;
let maxTrack = 0, maxTrackName = '';
(M.groups.lessons || []).forEach(function (f) {
  const gs = M.needsFor('learn', 'lesson-' + f.replace(/^lessons-|\.js$/g, '') + '-001');
  const n = gs.reduce(function (s, g) { return s + (groupBytes[g] || 0); }, 0);
  if (n > maxTrack) { maxTrack = n; maxTrackName = f; }
  if (gs[0] !== 'l:' + f) problems.push('needsFor(learn, lesson of ' + f + ') does not use l:' + f);
  if (n > LESSON_BUDGET) problems.push('#/learn/<' + f + '>: ' + kb(n).trim() + ' > budget 3 MB');
});
console.log('\nPer track: #/learn/<lessonId> (l:<file> + index + glossary + related):');
console.log('  ' + 'max track'.padEnd(16) + kb(maxTrack) + ' (budget 3 MB)  (' + maxTrackName + ')');
// #/labs/lab-<category>-NNN: lab:<file> + index + glossary + related (T3354)
const LAB_BUDGET = 3072 * 1024;   // 2500 → 3072 KB 2026-12-23: labs-thread.js and labs-sql-2.js ~1.3 MB each + shared index; split per labSplit before raising again
let maxLabFile = 0, maxLabFileName = '';
(M.groups.labs || []).forEach(function (f) {
  // representative lab id of the file: first NNN of its range in M.labSplit (labs-sql-2.js → lab-sql-043), else 001
  const cat = f.replace(/^labs-|(-\d+)?\.js$/g, '');
  const part = ((M.labSplit || {})[cat] || []).find(p => p[1] === f);
  const gs = M.needsFor('labs', 'lab-' + cat + '-' + String(part ? part[0] : 1).padStart(3, '0'));
  const n = gs.reduce(function (s, g) { return s + (groupBytes[g] || 0); }, 0);
  if (n > maxLabFile) { maxLabFile = n; maxLabFileName = f; }
  if (gs[0] !== 'lab:' + f) problems.push('needsFor(labs, lab of ' + f + ') does not use lab:' + f);
  if (n > LAB_BUDGET) problems.push('#/labs/lab-<' + f + '>: ' + kb(n).trim() + ' > budget ' + kb(LAB_BUDGET));
});
console.log('\nPer lab category: #/labs/lab-<id> (lab:<file> + index + glossary + related):');
console.log('  ' + 'max lab file'.padEnd(16) + kb(maxLabFile) + ' (budget' + kb(LAB_BUDGET) + ')  (' + maxLabFileName + ')');
console.log('\nPer route: total incl. eager shell + the view itself:');
for (const [r, b] of Object.entries(BUDGET_ROUTE_TOTAL)) {
  const n = eager + (viewBytes[r] || 0) + (M.routes[r] || []).reduce((s, g) => s + (groupBytes[g] || 0), 0);
  console.log('  ' + (r === 'dashboard' ? '#/ dashboard' : r).padEnd(14) + kb(n) + ' (budget' + kb(b) + ')' + (n > b ? '  OVER' : ''));
  if (n > b) problems.push(`route ${r} total (shell + data): ${kb(n).trim()} > budget ${kb(b).trim()}`);
}

if (problems.length) { console.error('\nLỖI:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('\nOK — không có lỗi.');
