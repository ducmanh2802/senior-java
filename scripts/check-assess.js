#!/usr/bin/env node
/*
 * Check the placement-test config js/data/assess.js (window.ASSESS, #/assess, docs/ASSESS.md):
 * area ids unique, topic/fallback ids exist in topics.js, each area has >= count quiz items (topics + fallback),
 * warns when an area's topics have no senior/lead-tagged quiz items (level mix, docs/ASSESS.md),
 * level thresholds sane, plan settings in range, optional stages exist in window.PATH.
 * Runnable alone or from scripts/validate.js:
 *   node scripts/check-assess.js   -> prints per-area pool sizes, exits 1 on errors
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'js', 'data');
const M = require(path.join(ROOT, 'js', 'core', 'data-manifest.js'));

function load(files, ctx, errors) {
  for (const f of files) {
    const p = path.join(DATA, f);
    if (!fs.existsSync(p)) { errors.push(`${f}: không tồn tại`); continue; }
    try { vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f }); }
    catch (e) { errors.push(`${f}: lỗi cú pháp/chạy: ${e.message}`); }
  }
}

function check() {
  const errors = [], info = [], warnings = [];
  const ctx = { window: {} };
  vm.createContext(ctx);
  load(['topics.js', 'path.js', 'assess.js'], ctx, errors);
  const quizErr = [];
  load(M.groups.quiz || [], ctx, quizErr);   // validate.js reports broken quiz files itself
  const A = ctx.window.ASSESS;
  if (!A || typeof A !== 'object') { errors.push('assess.js: thiếu window.ASSESS'); return { errors, info, warnings }; }
  const topics = new Set((ctx.window.TOPICS || []).map(t => t.id));
  const quiz = ctx.window.QUIZ || [];
  const count = {}, hard = {};   // hard = senior/lead-tagged items per topic (quiz `level`, AGENTS.md section 4)
  quiz.forEach(q => {
    count[q.topic] = (count[q.topic] || 0) + 1;
    if (q.level === 'senior' || q.level === 'lead') (hard[q.topic] || (hard[q.topic] = { senior: 0, lead: 0 }))[q.level]++;
  });
  const anyLevel = quiz.some(q => q.level !== undefined);
  if (!anyLevel) warnings.push('quiz: chưa có câu nào gắn level, bài test chưa trộn được câu dễ/khó (scripts/tag-quiz-level.js)');

  if (!Array.isArray(A.areas) || A.areas.length < 6) errors.push('assess.js: areas phải là mảng ≥ 6 mảng kỹ năng');
  const ids = new Set();
  let total = 0;
  (A.areas || []).forEach((a, i) => {
    const at = `assess.js areas[${i}]${a && a.id ? ' (' + a.id + ')' : ''}`;
    if (!a || typeof a.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(a.id)) { errors.push(`${at}: id thiếu/sai`); return; }
    if (ids.has(a.id)) errors.push(`${at}: id trùng`);
    ids.add(a.id);
    if (typeof a.name !== 'string' || !a.name) errors.push(`${at}: thiếu name`);
    if (!Array.isArray(a.topics) || !a.topics.length) errors.push(`${at}: topics phải là mảng không rỗng`);
    (a.topics || []).concat(a.fallback || []).forEach(t => { if (!topics.has(t)) errors.push(`${at}: topic "${t}" không có trong topics.js`); });
    if (a.fallback != null && !Array.isArray(a.fallback)) errors.push(`${at}: fallback phải là mảng`);
    const n = a.count == null ? 3 : a.count;
    if (!Number.isInteger(n) || n < 1 || n > 6) errors.push(`${at}: count phải là số nguyên 1..6`);
    if (a.weight != null && !(typeof a.weight === 'number' && a.weight > 0 && a.weight <= 5)) errors.push(`${at}: weight phải trong (0, 5]`);
    const own = (a.topics || []).reduce((s, t) => s + (count[t] || 0), 0);
    const fb = (a.fallback || []).reduce((s, t) => s + (count[t] || 0), 0);
    if (own + fb < n) errors.push(`${at}: chỉ có ${own + fb} câu trắc nghiệm (topics + fallback) < count ${n}`);
    total += n;
    const hs = (a.topics || []).reduce((acc, t) => { const h = hard[t] || {}; acc.senior += h.senior || 0; acc.lead += h.lead || 0; return acc; }, { senior: 0, lead: 0 });
    if (anyLevel && !hs.lead) warnings.push(`${at}: không có câu level lead trong topics (${(a.topics || []).join(', ')}), không phân biệt được lead`);
    if (anyLevel && !hs.senior) warnings.push(`${at}: không có câu level senior trong topics (${(a.topics || []).join(', ')})`);
    info.push(`  ${a.id.padEnd(12)} count ${n}  pool ${String(own).padStart(4)}${fb ? ' (+' + fb + ' fallback)' : ''}` +
      (anyLevel ? `  senior ${hs.senior} · lead ${hs.lead}` : ''));
  });
  if (total < 15 || total > 40) errors.push(`assess.js: tổng số câu ${total} nên trong 15..40`);
  if (!(Number(A.minutes) >= 5 && Number(A.minutes) <= 60)) errors.push('assess.js: minutes phải trong 5..60');

  const L = A.levels || {};
  const pct = v => typeof v === 'number' && v > 0 && v < 100;
  if (!pct(L.senior) || !pct(L.lead) || !pct(L.leadArch)) errors.push('assess.js: levels.senior/lead/leadArch phải là số trong (0, 100)');
  else if (!(L.senior < L.lead)) errors.push('assess.js: levels.senior phải < levels.lead');
  if (L.leadArch != null && !ids.has('arch')) errors.push('assess.js: levels.leadArch cần area id "arch"');
  ['seniorItems', 'leadItems'].forEach(k => { if (L[k] != null && !pct(L[k])) errors.push(`assess.js: levels.${k} phải là số trong (0, 100)`); });
  if (L.minLevelItems != null && !(Number.isInteger(L.minLevelItems) && L.minLevelItems >= 1 && L.minLevelItems <= 20)) errors.push('assess.js: levels.minLevelItems phải là số nguyên 1..20');
  const LV = ['mid', 'senior', 'lead'];
  if (A.levelMix != null && !(Array.isArray(A.levelMix) && A.levelMix.length && A.levelMix.every(l => LV.indexOf(l) >= 0))) errors.push('assess.js: levelMix phải là mảng mid|senior|lead');
  if (A.levelWeight != null) LV.forEach(l => { const w = A.levelWeight[l]; if (!(typeof w === 'number' && w > 0 && w <= 5)) errors.push(`assess.js: levelWeight.${l} phải trong (0, 5]`); });
  if (!pct(A.strongAt) || !pct(A.weakBelow) || !(A.weakBelow < A.strongAt)) errors.push('assess.js: cần 0 < weakBelow < strongAt < 100');

  const P = A.plan || {};
  if (!pct(P.reviewAt) || !pct(P.skipAt) || !(P.reviewAt < P.skipAt)) errors.push('assess.js: plan cần 0 < reviewAt < skipAt < 100');
  if (!pct(P.untestedScore)) errors.push('assess.js: plan.untestedScore phải trong (0, 100)');
  ['lessonMinutes', 'questionMinutes', 'quizMinutes'].forEach(k => { if (!(P[k] > 0 && P[k] <= 120)) errors.push(`assess.js: plan.${k} phải trong (0, 120]`); });
  if (!(P.companyBoost >= 0 && P.companyBoost <= 5)) errors.push('assess.js: plan.companyBoost phải trong [0, 5]');
  const stageIds = new Set((ctx.window.PATH || []).map(s => s.id));
  (P.optionalStages || []).forEach(id => { if (!stageIds.has(id)) errors.push(`assess.js: plan.optionalStages "${id}" không có trong window.PATH`); });
  if (P.seniorPhase && !(ctx.window.PATH || []).some(s => s.phase === P.seniorPhase)) errors.push(`assess.js: plan.seniorPhase "${P.seniorPhase}" không khớp phase nào của PATH`);
  const B = P.bounds || {};
  ['years', 'hours', 'weeks'].forEach(k => {
    const r = B[k];
    if (!Array.isArray(r) || r.length !== 2 || !(r[0] < r[1])) errors.push(`assess.js: plan.bounds.${k} phải là [min, max]`);
    else if (P.defaults && !(P.defaults[k] >= r[0] && P.defaults[k] <= r[1])) errors.push(`assess.js: plan.defaults.${k} ngoài bounds`);
  });
  ['current', 'target'].forEach(k => { if (P.defaults && ['mid', 'senior', 'lead'].indexOf(P.defaults[k]) < 0) errors.push(`assess.js: plan.defaults.${k} phải là mid|senior|lead`); });
  // every PATH stage's quizTopics should be reachable by some area, otherwise the stage is always "untested"
  const covered = new Set((A.areas || []).reduce((acc, a) => acc.concat(a.topics || []), []));
  const untested = (ctx.window.PATH || []).filter(s => !(s.quizTopics || []).some(t => covered.has(t))).map(s => s.id);
  if (untested.length) info.push(`  stages without a tested area (scored as untestedScore): ${untested.join(', ')}`);
  return { errors, info, warnings, total };
}

module.exports = check;

if (require.main === module) {
  const r = check();
  console.log('Placement test areas (js/data/assess.js):');
  r.info.forEach(l => console.log(l));
  console.log(`  total ${r.total || 0} câu`);
  if (r.warnings.length) console.log('\nCẢNH BÁO:\n  ' + r.warnings.join('\n  '));
  if (r.errors.length) { console.error('\nLỖI:\n  ' + r.errors.join('\n  ')); process.exit(1); }
  console.log('\nOK — assess config hợp lệ.');
}
