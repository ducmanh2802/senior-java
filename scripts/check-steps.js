#!/usr/bin/env node
/*
 * Validator for the interactive lesson steps: window.LESSON_STEPS in js/data/steps-<track>.js (AGENTS.md §19,
 * spec docs/superpowers/specs/2026-12-31-game-learning-design.md §5.5, plan Task 12).
 *
 *   node scripts/check-steps.js            CLI: errors + warnings, a count per class, exit 1 on any error
 *   require('./check-steps.js')()          loads the data → {errors, warnings, info, issues} (scripts/validate.js);
 *                                          .run(opts) with an in-memory js/data, .main(res) the CLI report → exit code (tests)
 *   require('./check-steps.js').checkSteps(entries, lessonsById)
 *                                          pure core, no file access (scripts/test-steps.js)
 *
 * entries = [{s, file}]: a step and the file it came from ('steps-core.js'), in file order. lessonsById = {id: lesson}
 * (a lesson needs id, track, body). issues = [{level: 'error'|'warning', code, file, id, where, msg}]; errors/warnings
 * are the same issues as text lines. The runtime contract the checks mirror (js/views/play.js, #/play part 2):
 *   - a step attaches to the FIRST non-extra card whose heading === step.heading exactly ('' = the intro card, the
 *     text before the first ###); no such card → "orphan", played after the last card (so only a warning here:
 *     lessons are edited often, a renamed heading must not block their commits);
 *   - a step failing the schema is skipped at play time (never shown), hence the errors;
 *   - blank holes are '___' and a hole is right iff normBlank(input) equals normBlank of one accepted answer.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'js', 'data');

const BASE = ['id', 'lesson', 'heading', 'type', 'prompt', 'explain'];
const TYPES = { predict: ['code', 'options', 'answer'], order: ['lines'], tapline: ['code', 'bad'], blank: ['code', 'blanks'] };
const TYPE_FIELDS = new Set([].concat(...Object.values(TYPES)));
const ID_RE = /^step-([a-z][a-z0-9]*(?:-[a-z0-9]+)*)-(\d{3,})$/;
const FILE_RE = /^steps-([a-z][a-z0-9]*(?:-[a-z0-9]+)*)\.js$/;
const EXTRA_HEADING = '📚 Tìm hiểu sâu hơn';   // the refs card App.lessons() appends: never a step's card
const HOLE = '___';
const SPREAD_MIN = 5, SPREAD_MAX = 0.4;        // predict answers of a file: ≥ 5 predicts → no index above 40%
// Error classes shown as warnings because data already in js/data breaks them (fix the data, then remove the code
// here so the class blocks again):
//   field-not-for-type (2027-01-01): order steps with a leftover answer: [0,1,2,…] (step-db-002, -008, -012) or
//   code: '' (step-microservices-001, -004, -008, -012, -015, -019, -023, -027).
const DOWNGRADED = new Set(['field-not-for-type']);

/** The blank matching rule of play.js: case and every whitespace ignored. */
function normBlank(s) { return String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase(); }

/** Headings a step can attach to: the cards of play.js splitCards (keep in sync): the body cut at "### " lines
 *  outside ~~~ blocks, heading trimmed; a section with no text is no card; '' = the intro text when not blank;
 *  "### 📚 Tìm hiểu sâu hơn" and everything after it is the extra card, never matched. */
function cardHeadings(body) {
  const out = [];
  let cur = '', text = false, fence = false, extra = false;
  const push = () => { if (text && !extra) out.push(cur); };
  String(body == null ? '' : body).split(/\r?\n/).forEach(line => {
    if (line.startsWith('~~~')) { fence = !fence; text = true; return; }
    if (!fence && !extra && line.startsWith('### ')) {
      push();
      cur = line.slice(4).trim(); text = false; extra = cur === EXTRA_HEADING;
      return;
    }
    if (line.trim()) text = true;
  });
  push();
  return out;
}

const nonEmpty = v => typeof v === 'string' && v.trim() !== '';
const hasBad = v => typeof v === 'string' && (v.indexOf('`') >= 0 || v.indexOf('${') >= 0);
const dupOf = arr => { const seen = new Set(); for (const v of arr) { const k = String(v).trim(); if (seen.has(k)) return k; seen.add(k); } return null; };

function checkSteps(entries, lessonsById) {
  const issues = [];
  const lessons = lessonsById || {};
  const idFile = new Map();            // id → file of its first occurrence
  const prev = {};                     // file → {num, id} of the previous well-formed id in that file
  const predicts = {};                 // file → answers of its valid predicts
  const posInFile = {};
  const badFiles = new Set();
  const headsOf = new Map();           // lesson id → cardHeadings (cached)
  (entries || []).forEach(e => {
    const file = e && e.file ? String(e.file) : '?';
    const fm = FILE_RE.exec(path.basename(file));
    const fileTrack = fm ? fm[1] : null;
    posInFile[file] = (posInFile[file] || 0) + 1;
    const s = e ? e.s : undefined;
    const id = s && typeof s === 'object' && typeof s.id === 'string' && s.id ? s.id : null;
    const add = (level, code, msg) => issues.push({
      level: level === 'error' && DOWNGRADED.has(code) ? 'warning' : level, code, file, id, msg,
      where: file + ' ' + (id || '#' + posInFile[file]),
    });
    const err = (code, msg) => add('error', code, msg), warn = (code, msg) => add('warning', code, msg);
    if (!fileTrack && !badFiles.has(file)) { badFiles.add(file); err('file-name', `tên file phải là steps-<track>.js`); }
    if (!s || typeof s !== 'object' || Array.isArray(s)) { err('not-object', 'step không phải object'); return; }

    // fields: the base ones + those of the step's type (a field of another type is as wrong as an unknown one)
    const own = TYPES[s.type];
    Object.keys(s).forEach(k => {
      if (BASE.indexOf(k) >= 0 || (own && own.indexOf(k) >= 0)) return;
      if (own && TYPE_FIELDS.has(k)) err('field-not-for-type', `field "${k}" không dùng cho type ${s.type}`);
      else if (!TYPE_FIELDS.has(k)) err('unknown-field', `field lạ "${k}"`);
    });

    // id: format, unique, track = file track, increasing within its file
    const m = typeof s.id === 'string' ? ID_RE.exec(s.id) : null;
    if (!m) err('id-format', `id phải dạng step-<track>-NNN (${JSON.stringify(s.id)})`);
    else {
      if (idFile.has(s.id)) err('id-duplicate', `id trùng (đã có trong ${idFile.get(s.id)})`);
      else idFile.set(s.id, file);
      if (fileTrack && m[1] !== fileTrack) err('id-track', `id thuộc track "${m[1]}" nhưng nằm trong ${file} (phải là step-${fileTrack}-NNN)`);
      const num = parseInt(m[2], 10), p = prev[file];
      if (p && num <= p.num) err('id-order', `id không tăng dần trong file (đứng sau ${p.id})`);
      prev[file] = { num, id: s.id };
    }

    // lesson: exists; its track = the file track (play.js loads st:steps-<track>.js with the lesson's track)
    const lesson = typeof s.lesson === 'string' && Object.prototype.hasOwnProperty.call(lessons, s.lesson) ? lessons[s.lesson] : null;
    if (!lesson) err('lesson-missing', `lesson không tồn tại: ${JSON.stringify(s.lesson)}`);
    else if (fileTrack && lesson.track && lesson.track !== fileTrack) {
      err('lesson-track', `lesson ${s.lesson} thuộc track "${lesson.track}", step phải nằm trong steps-${lesson.track}.js (play.js chỉ nạp file steps của track bài học)`);
    }

    // heading: a string; a card of the lesson, else the step is an orphan (played after the last card)
    if (typeof s.heading !== 'string') err('heading-type', 'heading phải là string (\'\' = đoạn mở đầu)');
    else if (lesson) {
      if (s.heading === EXTRA_HEADING) warn('heading-extra', `heading "${EXTRA_HEADING}" là thẻ tài liệu app tự gắn, step sẽ mồ côi`);
      else {
        if (!headsOf.has(lesson.id)) headsOf.set(lesson.id, cardHeadings(lesson.body));
        if (headsOf.get(lesson.id).indexOf(s.heading) < 0) {
          warn('heading-orphan', s.heading === ''
            ? `heading '' nhưng ${lesson.id} không có đoạn mở đầu trước ### đầu tiên: step mồ côi (chơi sau thẻ cuối)`
            : `heading không khớp nguyên văn thẻ ### nào của ${lesson.id}: step mồ côi (chơi sau thẻ cuối): ${JSON.stringify(s.heading)}`);
        }
      }
    }

    if (!own) err('type-unknown', `type lạ ${JSON.stringify(s.type)} (predict | order | tapline | blank)`);
    ['prompt', 'explain'].forEach(f => { if (!nonEmpty(s[f])) err('text-empty', `${f} thiếu hoặc rỗng`); });

    // no backtick / ${ (AGENTS.md §5: content may be pasted into template literals)
    ['prompt', 'explain', 'code'].forEach(f => { if (hasBad(s[f])) err('backtick', `${f} chứa backtick hoặc \${`); });
    ['options', 'lines'].forEach(f => {
      if (Array.isArray(s[f]) && s[f].some(hasBad)) err('backtick', `${f} chứa backtick hoặc \${`);
    });
    if (Array.isArray(s.blanks) && s.blanks.some(a => Array.isArray(a) && a.some(hasBad))) err('backtick', 'blanks chứa backtick hoặc ${');

    if (s.type === 'predict') {
      if ('code' in s && typeof s.code !== 'string') err('predict-code', 'predict: code (tuỳ chọn) phải là string');
      const opts = s.options;
      if (!Array.isArray(opts) || opts.length !== 4 || !opts.every(nonEmpty)) err('predict-options', 'predict: options phải đúng 4 string không rỗng');
      else { const d = dupOf(opts); if (d !== null) err('predict-options-dup', `predict: options trùng ${JSON.stringify(d)}`); }
      if (!Number.isInteger(s.answer) || s.answer < 0 || s.answer > 3) err('predict-answer', `predict: answer phải là số nguyên 0..3 (${JSON.stringify(s.answer)})`);
      else (predicts[file] = predicts[file] || []).push(s.answer);
    } else if (s.type === 'order') {
      const ls = s.lines;
      if (!Array.isArray(ls) || ls.length < 3 || ls.length > 8 || !ls.every(nonEmpty)) err('order-lines', 'order: lines phải là 3..8 string không rỗng (đúng thứ tự, app tự trộn)');
      // play.js grades by position (orderRight: picked original indexes === 0..n-1): two lines that look the same
      // cannot be told apart, so a right-looking answer can be marked wrong
      else { const d = dupOf(ls); if (d !== null) err('order-dup', `order: hai dòng giống nhau ${JSON.stringify(d)}, chấm theo vị trí sẽ sai với người chơi`); }
    } else if (s.type === 'tapline') {
      if (typeof s.code !== 'string' || !s.code.trim()) err('tapline-code', 'tapline: code phải là string không rỗng');
      const lines = typeof s.code === 'string' ? s.code.split('\n') : [];
      const n = lines.length;
      const b = s.bad;
      const ok = Array.isArray(b) && b.length >= 1 && b.length <= 2 && new Set(b).size === b.length &&
        b.every(x => Number.isInteger(x) && x >= 1 && x <= n);
      if (!ok) err('tapline-bad', `tapline: bad phải là 1..2 số dòng khác nhau trong 1..${n} (1-based theo code.split('\\n')): ${JSON.stringify(b)}`);
      else {
        // a trailing '\n' (or an empty line) is a line too: the bug line must have code on it
        const empty = b.filter(x => !lines[x - 1].trim());
        if (empty.length) err('tapline-bad', `tapline: bad trỏ vào dòng trống ${JSON.stringify(empty)} (code có ${n} dòng theo code.split('\\n'), kể cả dòng rỗng sau \\n cuối)`);
      }
    } else if (s.type === 'blank') {
      if (typeof s.code !== 'string') err('blank-code', 'blank: code phải là string');
      const bl = s.blanks;
      const ok = Array.isArray(bl) && bl.length >= 1 &&
        bl.every(a => Array.isArray(a) && a.length >= 1 && a.every(x => typeof x === 'string' && normBlank(x) !== ''));
      if (!ok) err('blank-blanks', 'blank: blanks phải là mảng ≥ 1 ô, mỗi ô một mảng ≥ 1 đáp án string không rỗng');
      if (typeof s.code === 'string' && Array.isArray(bl)) {
        const holes = s.code.split(HOLE).length - 1;
        if (holes !== bl.length) err('blank-holes', `blank: số ô ${HOLE} trong code (${holes}) ≠ blanks.length (${bl.length})`);
      }
      // '____' is a hole + a stray '_' for play.js (split on '___'), '______' two holes side by side: never what was meant
      const under = typeof s.code === 'string' ? /_{4,}/.exec(s.code) : null;
      if (under) err('blank-holes', `blank: code có ${under[0].length} dấu _ liền nhau: mỗi ô là đúng ${HOLE} (3 dấu _), hai ô phải cách nhau`);
    }
  });

  // predict answer spread per file (a learner must not win by always tapping the same position)
  Object.keys(predicts).forEach(file => {
    const a = predicts[file];
    if (a.length < SPREAD_MIN) return;
    const cnt = [0, 0, 0, 0];
    a.forEach(x => { cnt[x]++; });
    const top = cnt.indexOf(Math.max(...cnt));
    if (cnt[top] > SPREAD_MAX * a.length) {
      issues.push({ level: 'warning', code: 'predict-spread', file, id: null, where: file,
        msg: `đáp án predict lệch: ${cnt[top]}/${a.length} (${Math.round(100 * cnt[top] / a.length)}%) ở chỉ số ${top} ` +
          `(0:${cnt[0]} 1:${cnt[1]} 2:${cnt[2]} 3:${cnt[3]}), nên ≤ ${SPREAD_MAX * 100}% mỗi chỉ số` });
    }
  });

  const text = i => `${i.where}: ${i.msg}`;
  return {
    errors: issues.filter(i => i.level === 'error').map(text),
    warnings: issues.filter(i => i.level === 'warning').map(text),
    info: [`steps: ${(entries || []).length} mục`],
    issues,
  };
}

/** Loads lessons + every steps file one by one (to know each step's file) and runs checkSteps.
 *  opts (tests only): {manifest: {groups}, read: file → source text | null when missing, list: () → file names in js/data}. */
function run(opts) {
  const o = opts || {};
  const M = o.manifest || require(path.join(ROOT, 'js', 'core', 'data-manifest.js'));
  const read = o.read || (f => { const p = path.join(DATA, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; });
  const list = o.list || (() => fs.readdirSync(DATA));
  const loadErrors = [];
  const ctx = vm.createContext({ window: {} });
  const exec = f => {
    const src = read(f);
    if (src == null) { loadErrors.push(`${f}: không tồn tại`); return false; }
    try { vm.runInContext(src, ctx, { filename: f }); return true; }
    catch (e) { loadErrors.push(`${f}: lỗi cú pháp/chạy: ${e.message}`); return false; }
  };
  (M.groups.lessons || []).forEach(exec);
  const lessonsById = {};
  (Array.isArray(ctx.window.LESSONS) ? ctx.window.LESSONS : []).forEach(l => { if (l && l.id) lessonsById[l.id] = l; });

  const declared = M.groups.steps || [];
  const extra = list().filter(f => /^steps-.*\.js$/.test(f) && declared.indexOf(f) < 0);
  extra.forEach(f => loadErrors.push(`${f}: chưa khai báo trong group steps của js/core/data-manifest.js`));
  const entries = [], perFile = [];
  // the one array every file must push to: play.js loads the files lazily, one track at a time, so a file that
  // assigns window.LESSON_STEPS (even a longer array, even the first file) wipes the steps of the tracks loaded before
  const all = ctx.window.LESSON_STEPS = [];
  declared.concat(extra).forEach(f => {
    const before = all.length;
    const ok = exec(f);
    const arr = ctx.window.LESSON_STEPS;
    if (arr !== all) {
      ctx.window.LESSON_STEPS = all;
      if (!ok) return;
      if (!Array.isArray(arr)) { loadErrors.push(`${f}: window.LESSON_STEPS không phải mảng`); return; }
      loadErrors.push(`${f}: ghi đè window.LESSON_STEPS (phải dùng (window.LESSON_STEPS = window.LESSON_STEPS || []).push(...))`);
      const keep = arr.length >= all.length && all.every((x, i) => arr[i] === x);   // e.g. = window.LESSON_STEPS.concat(…)
      (keep ? arr.slice(all.length) : arr).forEach(x => all.push(x));
    } else if (!ok) return;
    for (let i = before; i < all.length; i++) entries.push({ s: all[i], file: f });
    perFile.push(`${f.replace(/^steps-|\.js$/g, '')} ${all.length - before}`);
  });

  const res = checkSteps(entries, lessonsById);
  res.errors = loadErrors.concat(res.errors);
  res.issues = loadErrors.map(msg => ({ level: 'error', code: 'load', file: null, id: null, where: '', msg })).concat(res.issues);
  const byType = {};
  entries.forEach(e => { const t = e.s && e.s.type; byType[t] = (byType[t] || 0) + 1; });
  res.info = [`steps: ${entries.length} mục trong ${perFile.length} file (${perFile.join(', ')})`,
    'theo type: ' + Object.keys(byType).map(t => `${t} ${byType[t]}`).join(', ')];
  return res;
}

/** The CLI report of a run() result → the exit code (1 on any error). */
function main(res) {
  res.errors.forEach(m => console.error('ERROR: ' + m));
  res.warnings.forEach(m => console.warn('WARN: ' + m));
  const count = level => {
    const c = {};
    res.issues.filter(i => i.level === level).forEach(i => { c[i.code] = (c[i.code] || 0) + 1; });
    return Object.keys(c).sort().map(k => `${k} ${c[k]}`).join(', ') || '0';
  };
  res.info.forEach(m => console.log(m));
  console.log(`lỗi: ${res.errors.length} (${count('error')}); cảnh báo: ${res.warnings.length} (${count('warning')})`);
  if (res.errors.length) return 1;
  console.log('check-steps: OK');
  return 0;
}

module.exports = run;
module.exports.run = run;
module.exports.main = main;
module.exports.checkSteps = checkSteps;
module.exports.cardHeadings = cardHeadings;
module.exports.normBlank = normBlank;

if (require.main === module) process.exitCode = main(run());
