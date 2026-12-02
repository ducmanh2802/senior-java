#!/usr/bin/env node
/*
 * Generates js/data/related-index.js (window.RELATED = { '<id>': ['<id>', …] }): cross-links between
 * questions, lessons, debug labs, bugs and pet projects, so a learner can jump from an interview question to
 * the lesson that teaches it ("📘 Học bài này") and to practice ("🧪 Luyện"), and back (docs/AUDIT.md #8).
 *
 *   node scripts/build-related-index.js           write the file (run after adding/changing content)
 *   node scripts/build-related-index.js --check   exit 1 if the checked-in file is stale (validate.js warns too)
 *
 * Links (deterministic; at most CAP targets per id, explicit links before suggestions):
 *   - explicit `related` fields, both directions: lesson → question, bug → question, project → question/lesson
 *   - question → up to 2 lessons of the same track (= question topic) with the best title/tag word overlap,
 *     and up to 2 labs/bugs/projects by tag overlap
 *   - lesson → labs/bugs/projects by tag overlap, then its own related questions
 *   - lab / bug → up to 2 lessons + up to 2 questions by tag/title overlap (bug: its explicit related first)
 * Only ids are stored; views get titles from the light index (App.lite('lessons'), DATA_INDEX.labs/bugs).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'js', 'data');
const OUT_NAME = 'related-index.js';
const OUT = path.join(DATA, OUT_NAME);
const CMD = 'node scripts/build-related-index.js';
const SOURCE_GROUPS = ['questions', 'lessons', 'labs', 'bugs', 'projects'];
const CAP = 4;

const STOP = new Set(('the and for with how what why when you your does from into not are can use using than then this that ' +
  'cua cac cho khi nao the thi voi trong mot nhu nhung duoc khong bang sao ban nay hay nen tai vao hon lam can tren duoi ' +
  'sau truoc giua tung moi nhieu cung phai viec dung neu xay gap thay nhat vay dau minh chung cach giai thich hoi lai ' +
  'java code ra den').split(/\s+/));

const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
function words(text) {
  return fold(text).replace(/\{\{|\}\}/g, ' ').split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w));
}
/** token -> weight (2 for tag words, 1 for title/question words). */
function bag(tags, text) {
  const m = new Map();
  words(text).forEach(w => m.set(w, Math.max(m.get(w) || 0, 1)));
  (tags || []).forEach(t => words(t).forEach(w => m.set(w, 2)));
  return m;
}

function build(w) {
  const arr = x => (Array.isArray(x) ? x : []).filter(i => i && i.id);
  const Q = arr(w.QUESTIONS), L = arr(w.LESSONS), LAB = arr(w.LABS), BUG = arr(w.BUGS), P = arr(w.PROJECTS);
  const exists = new Set([].concat(Q, L, LAB, BUG, P).map(x => x.id));
  const kindOf = id => /^lesson-/.test(id) ? 'lesson' : /^lab-/.test(id) ? 'lab' : /^bug-/.test(id) ? 'bug' : /^proj-/.test(id) ? 'project' : 'question';

  // bags + IDF over every document, so frequent words ("spring", "service") weigh less than rare ones ("hikari")
  const bags = new Map();
  Q.forEach(q => bags.set(q.id, bag(q.tags, q.q)));
  L.forEach(l => bags.set(l.id, bag(l.tags, l.title)));
  LAB.forEach(l => bags.set(l.id, bag(l.tags, l.title)));
  BUG.forEach(b => bags.set(b.id, bag(b.tags, b.title)));
  P.forEach(p => bags.set(p.id, bag(p.skills, p.title)));
  const df = new Map();
  bags.forEach(b => b.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)));
  const N = bags.size || 1;
  const idf = t => Math.log(N / (df.get(t) || 1));
  function score(a, b) {
    const A = bags.get(a), B = bags.get(b);
    if (!A || !B) return { s: 0, tag: 0 };
    let s = 0, tag = 0;
    const [small, big] = A.size <= B.size ? [A, B] : [B, A];
    small.forEach((wa, t) => { const wb = big.get(t); if (wb) { s += idf(t) * wa * wb; if (wa === 2 && wb === 2) tag += idf(t); } });
    return { s, tag };
  }
  /** Best candidates by score (desc, then id asc): total score ≥ min, and IDF sum of shared TAG words ≥ minTag. */
  function best(id, cands, n, min, minTag) {
    const out = [];
    cands.forEach(c => {
      if (c.id === id) return;
      const r = score(id, c.id);
      if (r.s >= min && r.tag >= minTag) out.push({ id: c.id, s: r.s });
    });
    out.sort((a, b) => b.s - a.s || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return out.slice(0, n).map(x => x.id);
  }

  // explicit links, both directions
  const explicit = new Map();   // id -> ordered ids
  const link = (a, b) => {
    if (!exists.has(a) || !exists.has(b) || a === b) return;
    if (!explicit.has(a)) explicit.set(a, []);
    if (!explicit.get(a).includes(b)) explicit.get(a).push(b);
  };
  [].concat(L, BUG, P).forEach(x => (Array.isArray(x.related) ? x.related : []).forEach(r => { link(x.id, String(r)); link(String(r), x.id); }));
  const exp = (id, kinds) => (explicit.get(id) || []).filter(x => kinds.includes(kindOf(x)));

  const lessonsByTrack = new Map();
  L.forEach(l => { if (!lessonsByTrack.has(l.track)) lessonsByTrack.set(l.track, []); lessonsByTrack.get(l.track).push(l); });
  const practice = [].concat(LAB, BUG);   // projects: explicit links only (their skills lists are too generic)
  const uniq = list => list.filter((x, i) => list.indexOf(x) === i);
  const take = (list, n) => uniq(list).slice(0, n);

  const rel = {};
  const put = (id, list) => { const v = take(list, CAP); if (v.length) rel[id] = v; };

  Q.forEach(q => {
    const lessons = take(exp(q.id, ['lesson']).concat(best(q.id, lessonsByTrack.get(q.topic) || [], 2, 5, 0)), 2);
    const prac = take(exp(q.id, ['bug', 'lab', 'project']).concat(best(q.id, practice, 2, 8, 7)), 2);
    put(q.id, lessons.concat(prac));
  });
  L.forEach(l => {
    const prac = take(exp(l.id, ['lab', 'bug', 'project']).concat(best(l.id, practice, 2, 8, 7)), 2);
    const qs = exp(l.id, ['question']);
    put(l.id, prac.concat(qs));
  });
  LAB.forEach(x => {
    const lessons = best(x.id, L, 2, 8, 6);
    const qs = best(x.id, Q, 2, 8, 7);
    put(x.id, lessons.concat(qs));
  });
  BUG.forEach(x => {
    const lessons = take(exp(x.id, ['lesson']).concat(best(x.id, L, 2, 8, 6)), 2);
    const qs = take(exp(x.id, ['question']).concat(best(x.id, Q, 2, 8, 7)), 2);
    put(x.id, lessons.concat(qs));
  });
  P.forEach(p => put(p.id, exp(p.id, ['lesson']).slice(0, 2).concat(exp(p.id, ['question']))));

  const lines = ['/*',
    ' * GENERATED by ' + CMD + ' — do not edit by hand. Cross-links question ↔ lesson ↔ lab/bug/project',
    ' * (explicit `related` fields both ways + tag/title overlap suggestions), max ' + CAP + ' per id.',
    ' * Regenerate after adding content; node scripts/validate.js warns when this file is stale.',
    ' */',
    'window.RELATED = {'];
  Object.keys(rel).forEach(id => lines.push(JSON.stringify(id) + ':' + JSON.stringify(rel[id]) + ','));
  lines.push('};', '');
  return lines.join('\n');
}

/** Load the source groups' files in manifest order into a fresh sandbox (a broken file is skipped, like validate.js). */
function loadSources() {
  const M = require(path.join(ROOT, 'js', 'core', 'data-manifest.js'));
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  const seen = new Set();
  for (const g of SOURCE_GROUPS) for (const f of M.groups[g] || []) {
    if (seen.has(f)) continue;
    seen.add(f);
    try { vm.runInContext(fs.readFileSync(path.join(DATA, f), 'utf8'), sandbox, { filename: f }); }
    catch (e) { console.error('Bỏ qua ' + f + ' (lỗi: ' + e.message + ')'); }
  }
  return sandbox.window;
}

const current = () => { try { return fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'); } catch (e) { return null; } };

module.exports = { build, loadSources, current, OUT_NAME, CMD, SOURCE_GROUPS };

if (require.main === module) {
  const text = build(loadSources());
  if (process.argv.includes('--check')) {
    if (current() !== text) { console.error(OUT_NAME + ' đã cũ (stale). Chạy: ' + CMD); process.exit(1); }
    console.log(OUT_NAME + ' OK (' + Buffer.byteLength(text) + ' bytes).');
  } else {
    fs.writeFileSync(OUT, text);
    const n = (text.match(/^"/gm) || []).length;
    console.log('Đã ghi js/data/' + OUT_NAME + ' (' + n + ' id, ' + (Buffer.byteLength(text) / 1024).toFixed(1) + ' KB).');
  }
}
