#!/usr/bin/env node
/*
 * Unit tests for the LESSON_STEPS validator (scripts/check-steps.js, AGENTS.md §19): the pure core checkSteps() on
 * small fixtures (a valid step of each type, one broken fixture per error class, each warning, id order per file),
 * the helpers play.js shares the rules of (normBlank, card headings), then the real js/data/steps-*.js (0 errors).
 * No browser, no network, no temp files.
 *   node scripts/test-steps.js
 */
'use strict';

const assert = require('assert');

// requiring the checker must not print or exit (validate.js requires it); the CLI only runs as the main module
const quiet = ['log', 'warn', 'error'].map(k => [k, console[k]]);
let printed = 0;
quiet.forEach(([k]) => { console[k] = () => { printed++; }; });
const CS = require('./check-steps.js');
quiet.forEach(([k, fn]) => { console[k] = fn; });

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✔ ' + name); }
  catch (e) { failed++; console.log('  ✘ ' + name + '\n    ' + (e && e.message)); }
}

const LESSONS = {
  'lesson-core-001': { id: 'lesson-core-001', track: 'core', body: [
    'Đoạn mở đầu của bài.', '',
    '### Mục A', 'Nội dung A.', '~~~java', '### not a heading', '~~~', '',
    '### Mục rỗng', '',
    '### Mục B', 'Nội dung B.',
  ].join('\n') },
  'lesson-core-002': { id: 'lesson-core-002', track: 'core', body: '### Chỉ có mục\nKhông có đoạn mở đầu.' },
  'lesson-jvm-001': { id: 'lesson-jvm-001', track: 'jvm', body: 'Mở đầu.\n### X\nNội dung.' },
};
const VALID = {
  predict: { id: 'step-core-001', lesson: 'lesson-core-001', heading: 'Mục A', type: 'predict', prompt: 'Đoạn code in ra gì?',
    code: 'System.out.println(1 + 1);', options: ['2', '11', 'Lỗi biên dịch', '1'], answer: 0, explain: 'Cộng hai int.' },
  order: { id: 'step-core-002', lesson: 'lesson-core-001', heading: '', type: 'order', prompt: 'Sắp xếp các bước.',
    lines: ['mở connection', 'chạy query', 'đóng connection'], explain: 'Mở, dùng, đóng.' },
  tapline: { id: 'step-core-003', lesson: 'lesson-core-001', heading: 'Mục B', type: 'tapline', prompt: 'Chạm dòng lỗi.',
    code: 'int a = 1;\nint b = a / 0;\nreturn b;', bad: [2], explain: 'Chia cho 0 ném ArithmeticException.' },
  blank: { id: 'step-core-004', lesson: 'lesson-core-001', heading: 'Mục A', type: 'blank', prompt: 'Điền từ khoá.',
    code: '___ (var in = open()) {\n  read(in);\n}', blanks: [['try']], explain: 'try-with-resources tự đóng resource.' },
};

/** A copy of base with patch applied; a patch value of undefined deletes the key. */
function mk(base, patch) {
  const s = JSON.parse(JSON.stringify(base));
  Object.keys(patch || {}).forEach(k => { if (patch[k] === undefined) delete s[k]; else s[k] = patch[k]; });
  return s;
}
const check = (steps, file) => CS.checkSteps(steps.map(s => ({ s, file: file || 'steps-core.js' })), LESSONS);
const codes = (res, level) => [...new Set(res.issues.filter(i => i.level === level).map(i => i.code))].sort();
function clean(res) {
  assert.deepStrictEqual(res.errors, [], 'errors: ' + res.errors.join(' | '));
  assert.deepStrictEqual(res.warnings, [], 'warnings: ' + res.warnings.join(' | '));
}

console.log('check-steps');

test('requiring the checker prints nothing and exits nothing', () => {
  assert.strictEqual(printed, 0);
  assert.strictEqual(typeof CS, 'function');
  assert.strictEqual(typeof CS.checkSteps, 'function');
});

test('a valid step of each type: 0 errors, 0 warnings (alone and together)', () => {
  Object.keys(VALID).forEach(t => clean(check([VALID[t]])));
  clean(check(Object.values(VALID)));
});

test('predict without code is valid', () => clean(check([mk(VALID.predict, { code: undefined })])));

test('errors and warnings arrays match the issues', () => {
  const res = check([mk(VALID.predict, { answer: 7, foo: 1 }), mk(VALID.order, { heading: 'Mục Z' })]);
  assert.ok(res.errors.length >= 2 && res.warnings.length === 1, res.errors.concat(res.warnings).join(' | '));
  assert.strictEqual(res.errors.length, res.issues.filter(i => i.level === 'error').length);
  assert.strictEqual(res.warnings.length, res.issues.filter(i => i.level === 'warning').length);
  assert.ok(res.errors.every(m => /^steps-core\.js step-core-00\d: /.test(m)), res.errors.join(' | '));
});

// [name, steps, expected error codes (exact set), file?]
const P = VALID.predict, O = VALID.order, T = VALID.tapline, B = VALID.blank;
const ERRORS = [
  ['unknown field', [mk(P, { foo: 1 })], ['unknown-field']],
  ['unknown type', [mk(P, { type: 'quiz' })], ['type-unknown']],
  ['type missing', [mk(O, { type: undefined })], ['type-unknown']],
  ['id format: 1 digit', [mk(P, { id: 'step-core-1' })], ['id-format']],
  ['id format: no step- prefix', [mk(P, { id: 'core-001' })], ['id-format']],
  ['id format: upper case', [mk(P, { id: 'step-Core-001' })], ['id-format']],
  ['id format: not a string', [mk(P, { id: 42 })], ['id-format']],
  ['id format: missing', [mk(P, { id: undefined })], ['id-format']],
  ['duplicate id (also not increasing)', [P, mk(O, { id: 'step-core-001' })], ['id-duplicate', 'id-order']],
  ['id not increasing within its file', [mk(O, { id: 'step-core-005' }), mk(P, { id: 'step-core-004' })], ['id-order']],
  ['id track ≠ file track', [mk(P, { id: 'step-jvm-001' })], ['id-track']],
  ['file not named steps-<track>.js', [P], ['file-name'], 'core.js'],
  ['lesson missing', [mk(P, { lesson: 'lesson-core-999' })], ['lesson-missing']],
  ['lesson not a string', [mk(P, { lesson: undefined })], ['lesson-missing']],
  ['lesson of another track', [mk(P, { lesson: 'lesson-jvm-001', heading: 'X' })], ['lesson-track']],
  ['heading missing', [mk(P, { heading: undefined })], ['heading-type']],
  ['heading not a string', [mk(P, { heading: 3 })], ['heading-type']],
  ['prompt missing', [mk(P, { prompt: undefined })], ['text-empty']],
  ['prompt empty', [mk(P, { prompt: '' })], ['text-empty']],
  ['explain blank', [mk(O, { explain: '   ' })], ['text-empty']],
  ['backtick in prompt', [mk(P, { prompt: 'Gọi `run()` in gì?' })], ['backtick']],
  ['${ in explain', [mk(P, { explain: 'Placeholder ${app.name} của Spring.' })], ['backtick']],
  ['backtick in code', [mk(T, { code: 'int a = 1;\nString s = `x`;\nreturn a;' })], ['backtick']],
  ['${ in options', [mk(P, { options: ['2', '${x}', 'Lỗi biên dịch', '1'] })], ['backtick']],
  ['backtick in lines', [mk(O, { lines: ['a', '`b`', 'c'] })], ['backtick']],
  ['predict: 3 options', [mk(P, { options: ['2', '11', '1'] })], ['predict-options']],
  ['predict: 5 options', [mk(P, { options: ['2', '11', '1', '0', 'x'] })], ['predict-options']],
  ['predict: empty option', [mk(P, { options: ['2', ' ', '1', '0'] })], ['predict-options']],
  ['predict: non-string option', [mk(P, { options: ['2', 11, '1', '0'] })], ['predict-options']],
  ['predict: options missing', [mk(P, { options: undefined })], ['predict-options']],
  ['predict: duplicate options', [mk(P, { options: ['2', '11', '2', '1'] })], ['predict-options-dup']],
  ['predict: duplicate options after trim', [mk(P, { options: ['2', '11', ' 2 ', '1'] })], ['predict-options-dup']],
  ['predict: answer 4', [mk(P, { answer: 4 })], ['predict-answer']],
  ['predict: answer -1', [mk(P, { answer: -1 })], ['predict-answer']],
  ['predict: answer 1.5', [mk(P, { answer: 1.5 })], ['predict-answer']],
  ['predict: answer "0"', [mk(P, { answer: '0' })], ['predict-answer']],
  ['predict: answer missing', [mk(P, { answer: undefined })], ['predict-answer']],
  ['predict: code not a string', [mk(P, { code: 5 })], ['predict-code']],
  ['order: 2 lines', [mk(O, { lines: ['a', 'b'] })], ['order-lines']],
  ['order: 9 lines', [mk(O, { lines: 'abcdefghi'.split('') })], ['order-lines']],
  ['order: empty line', [mk(O, { lines: ['a', '', 'c'] })], ['order-lines']],
  ['order: lines not an array', [mk(O, { lines: 'a\nb\nc' })], ['order-lines']],
  ['tapline: code missing (no line to point at)', [mk(T, { code: undefined })], ['tapline-bad', 'tapline-code']],
  ['tapline: bad empty', [mk(T, { bad: [] })], ['tapline-bad']],
  ['tapline: 3 bad lines', [mk(T, { bad: [1, 2, 3] })], ['tapline-bad']],
  ['tapline: bad repeated', [mk(T, { bad: [2, 2] })], ['tapline-bad']],
  ['tapline: bad line 0', [mk(T, { bad: [0] })], ['tapline-bad']],
  ['tapline: bad past the last line', [mk(T, { bad: [4] })], ['tapline-bad']],
  ['tapline: bad not an integer', [mk(T, { bad: [1.5] })], ['tapline-bad']],
  ['tapline: bad not an array', [mk(T, { bad: 2 })], ['tapline-bad']],
  ['blank: code not a string', [mk(B, { code: 5 })], ['blank-code']],
  ['blank: blanks missing', [mk(B, { blanks: undefined })], ['blank-blanks']],
  ['blank: blanks empty (code without holes)', [mk(B, { code: 'int a;', blanks: [] })], ['blank-blanks']],
  ['blank: a hole with no answer', [mk(B, { blanks: [[]] })], ['blank-blanks']],
  ['blank: empty answer', [mk(B, { blanks: [['']] })], ['blank-blanks']],
  ['blank: whitespace-only answer', [mk(B, { blanks: [['  ']] })], ['blank-blanks']],
  ['blank: non-string answer', [mk(B, { blanks: [[5]] })], ['blank-blanks']],
  ['blank: a hole that is not an array', [mk(B, { blanks: ['try'] })], ['blank-blanks']],
  ['blank: 2 holes, 1 answer list', [mk(B, { code: '___ (var in = ___()) {}' })], ['blank-holes']],
  ['blank: 1 hole, 2 answer lists', [mk(B, { blanks: [['try'], ['x']] })], ['blank-holes']],
  ['blank: ____ (4 underscores, counted as 1 hole + "_")', [mk(B, { code: '____ (var in = open()) {}' })], ['blank-holes']],
  ['blank: ______ (2 holes side by side)', [mk(B, { code: 'int ______ = 1;', blanks: [['a'], ['b']] })], ['blank-holes']],
  ['backtick in a blank answer', [mk(B, { blanks: [['try', '`try`']] })], ['backtick']],
  ['${ in a blank answer', [mk(B, { code: '@Value("___")', blanks: [['${app.name}']] })], ['backtick']],
  ['tapline: bad on the empty line after a trailing newline', [mk(T, { code: 'int a = 1;\nint b = a / 0;\n', bad: [3] })], ['tapline-bad']],
  ['tapline: bad on a blank line inside the code', [mk(T, { code: 'int a = 1;\n   \nint b = a / 0;', bad: [2] })], ['tapline-bad']],
  ['order: two identical lines (graded by position)', [mk(O, { lines: ['a', 'b', ' a'] })], ['order-dup']],
  ['order: two identical closing braces', [mk(O, { lines: ['if (x) {', 'f();', '}', 'g();', '}'] })], ['order-dup']],
  ['not an object: null', [null], ['not-object']],
  ['not an object: string', ['step-core-001'], ['not-object']],
  ['not an object: array', [[P]], ['not-object']],
];
ERRORS.forEach(([name, steps, want, file]) => test('error: ' + name, () => {
  const res = check(steps, file);
  assert.deepStrictEqual(codes(res, 'error'), want.slice().sort(), res.errors.join(' | '));
  assert.deepStrictEqual(res.warnings, [], 'warnings: ' + res.warnings.join(' | '));
}));

// [name, steps, expected warning codes (exact set)]
const WARNINGS = [
  ['heading not a card of the lesson', [mk(P, { heading: 'Mục Z' })], ['heading-orphan']],
  ['heading not exact (leading space)', [mk(P, { heading: ' Mục A' })], ['heading-orphan']],
  ['heading of a section with no text', [mk(P, { heading: 'Mục rỗng' })], ['heading-orphan']],
  ['"### " inside a ~~~ block is no heading', [mk(P, { heading: 'not a heading' })], ['heading-orphan']],
  ["heading '' on a lesson without intro text", [mk(O, { lesson: 'lesson-core-002' })], ['heading-orphan']],
  ['heading = the refs card', [mk(P, { heading: '📚 Tìm hiểu sâu hơn' })], ['heading-extra']],
  ['field of another type (downgraded: existing data)', [mk(O, { answer: [0, 1, 2] }), mk(T, { options: ['a'] })], ['field-not-for-type']],
  ['predict: 5 answers on one index', [0, 1, 2, 3, 4].map(i => mk(P, { id: 'step-core-00' + (i + 1) })), ['predict-spread']],
  ['predict: 4 of 9 answers (44%) on one index', [0, 0, 0, 0, 1, 1, 2, 2, 3].map((a, i) => mk(P, { id: 'step-core-00' + (i + 1), answer: a })), ['predict-spread']],
  ['predict: 3 of 5 answers (60%) on one index', [0, 0, 0, 1, 2].map((a, i) => mk(P, { id: 'step-core-00' + (i + 1), answer: a })), ['predict-spread']],
];
WARNINGS.forEach(([name, steps, want]) => test('warning: ' + name, () => {
  const res = check(steps);
  assert.deepStrictEqual(res.errors, [], 'errors: ' + res.errors.join(' | '));
  assert.deepStrictEqual(codes(res, 'warning'), want, res.warnings.join(' | '));
}));

test('predict spread: 40% on one index, fewer than 5 predicts, or split over files → no warning', () => {
  const at = (n, answer, track) => mk(P, { id: `step-${track || 'core'}-00${n}`, answer,
    lesson: track ? 'lesson-jvm-001' : P.lesson, heading: track ? 'X' : P.heading });
  clean(check([0, 0, 1, 2, 3].map((a, i) => at(i + 1, a))));
  clean(check([0, 0, 0, 0].map((a, i) => at(i + 1, a))));
  const entries = [1, 2, 3].map(n => ({ s: at(n, 0), file: 'steps-core.js' }))
    .concat([1, 2, 3].map(n => ({ s: at(n, 0, 'jvm'), file: 'steps-jvm.js' })));
  clean(CS.checkSteps(entries, LESSONS));
});

test('ids increase per file: two files each starting at 001 → no error, no warning', () => {
  const entries = [
    { s: VALID.predict, file: 'steps-core.js' }, { s: VALID.order, file: 'steps-core.js' },
    { s: mk(P, { id: 'step-jvm-001', lesson: 'lesson-jvm-001', heading: 'X' }), file: 'steps-jvm.js' },
    { s: mk(O, { id: 'step-jvm-002', lesson: 'lesson-jvm-001' }), file: 'steps-jvm.js' },
  ];
  clean(CS.checkSteps(entries, LESSONS));
});

test('ids with gaps are fine; one step out of place is one error', () => {
  const ids = ['001', '002', '010', '003', '011'];
  const res = check(ids.map((n, i) => mk(Object.values(VALID)[i % 4], { id: 'step-core-' + n })));
  assert.deepStrictEqual(res.issues.filter(i => i.code === 'id-order').map(i => i.id), ['step-core-003']);
});

test('the same id in two files is a duplicate (ids are unique across all files)', () => {
  const entries = [
    { s: VALID.predict, file: 'steps-core.js' },
    { s: mk(P, { lesson: 'lesson-jvm-001', heading: 'X' }), file: 'steps-jvm.js' },
  ];
  const res = CS.checkSteps(entries, LESSONS);
  assert.deepStrictEqual(res.issues.filter(i => i.code === 'id-duplicate').map(i => i.file), ['steps-jvm.js'], res.errors.join(' | '));
});

test('tapline: a trailing newline is fine while bad points at code', () => {
  clean(check([mk(T, { code: 'int a = 1;\nint b = a / 0;\n', bad: [2] })]));
});

// run() with an in-memory js/data: the loader rules (file attribution, overwrite, syntax error, manifest)
const lessonsSrc = '(window.LESSONS = window.LESSONS || []).push(' +
  Object.values(LESSONS).map(l => JSON.stringify(l)).join(',\n') + ');';
const stepsSrc = steps => '(window.LESSON_STEPS = window.LESSON_STEPS || []).push(' + steps.map(s => JSON.stringify(s)).join(',\n') + ');';
const J1 = mk(P, { id: 'step-jvm-001', lesson: 'lesson-jvm-001', heading: 'X' });
function load(files, declared, extraList) {
  const all = Object.assign({ 'lessons-x.js': lessonsSrc }, files);
  return CS.run({
    manifest: { groups: { lessons: ['lessons-x.js'], steps: declared || Object.keys(files) } },
    read: f => (Object.prototype.hasOwnProperty.call(all, f) ? all[f] : null),
    list: () => Object.keys(all).concat(extraList || []),
  });
}
const loadErrs = res => res.issues.filter(i => i.code === 'load').map(i => i.msg);

test('loader: valid files → 0 errors, each step checked against its own file', () => {
  const res = load({ 'steps-core.js': stepsSrc([P, O]), 'steps-jvm.js': stepsSrc([J1]) });
  clean(res);
  assert.ok(/steps: 3 mục trong 2 file \(core 2, jvm 1\)/.test(res.info[0]), res.info[0]);
  // the jvm step loaded after the core file is attributed to steps-jvm.js: no id-track error; moved to core it is one
  const bad = load({ 'steps-core.js': stepsSrc([P, mk(J1, { id: 'step-jvm-002' })]) });
  assert.deepStrictEqual(codes(bad, 'error'), ['id-track', 'lesson-track'], bad.errors.join(' | '));
});

test('loader: a file assigning window.LESSON_STEPS is an error, even when longer or first', () => {
  const assign = steps => 'window.LESSON_STEPS = ' + JSON.stringify(steps) + ';';
  [
    [{ 'steps-core.js': stepsSrc([P, O, T]), 'steps-jvm.js': assign([J1]) }, 'core 3, jvm 1'],          // shorter
    [{ 'steps-core.js': stepsSrc([P]), 'steps-jvm.js': assign([J1, mk(J1, { id: 'step-jvm-002' })]) }, 'core 1, jvm 2'],   // longer
    [{ 'steps-core.js': assign([P]), 'steps-jvm.js': stepsSrc([J1]) }, 'core 1, jvm 1'],                // first file
  ].forEach(([files, per]) => {
    const res = load(files);
    assert.ok(res.info[0].indexOf('(' + per + ')') > 0, res.info[0]);
    assert.strictEqual(loadErrs(res).length, 1, res.errors.join(' | '));
    assert.ok(/ghi đè window\.LESSON_STEPS/.test(loadErrs(res)[0]), loadErrs(res)[0]);
    assert.deepStrictEqual(codes(res, 'error'), ['load'], res.errors.join(' | '));   // its steps are still checked, in their file
  });
  const cat = load({ 'steps-core.js': stepsSrc([P]), 'steps-jvm.js': 'window.LESSON_STEPS = window.LESSON_STEPS.concat(' + JSON.stringify([J1]) + ');' });
  assert.ok(/core 1, jvm 1/.test(cat.info[0]), cat.info[0]);
  assert.deepStrictEqual(codes(cat, 'error'), ['load']);
});

test('loader: syntax error, not an array, missing file, file not in the manifest', () => {
  const syn = load({ 'steps-core.js': stepsSrc([P]), 'steps-jvm.js': stepsSrc([J1]).slice(0, -3) });
  assert.ok(loadErrs(syn).length === 1 && /^steps-jvm\.js: lỗi cú pháp/.test(loadErrs(syn)[0]), syn.errors.join(' | '));
  assert.ok(syn.errors.some(m => /^steps-jvm\.js: lỗi cú pháp/.test(m)), 'load errors must be in res.errors (validate.js): ' + syn.errors.join(' | '));
  const obj = load({ 'steps-core.js': 'window.LESSON_STEPS = {};' });
  assert.deepStrictEqual(loadErrs(obj), ['steps-core.js: window.LESSON_STEPS không phải mảng']);
  const miss = load({ 'steps-core.js': stepsSrc([P]) }, ['steps-core.js', 'steps-jvm.js']);
  assert.deepStrictEqual(loadErrs(miss), ['steps-jvm.js: không tồn tại']);
  const undeclared = load({ 'steps-core.js': stepsSrc([P]), 'steps-jvm.js': stepsSrc([J1]) }, ['steps-core.js']);
  assert.deepStrictEqual(loadErrs(undeclared), ['steps-jvm.js: chưa khai báo trong group steps của js/core/data-manifest.js']);
  assert.ok(/core 1, jvm 1/.test(undeclared.info[0]), 'an undeclared file is still checked: ' + undeclared.info[0]);
});

test('CLI report: exit code 1 on any error, 0 with warnings only', () => {
  const out = [];
  const saved = ['log', 'warn', 'error'].map(k => [k, console[k]]);
  saved.forEach(([k]) => { console[k] = m => out.push(k + ' ' + m); });
  let bad, ok;
  try {
    bad = CS.main(check([mk(P, { answer: 9 })]));
    ok = CS.main(check([mk(P, { heading: 'Mục Z' })]));
  } finally { saved.forEach(([k, fn]) => { console[k] = fn; }); }
  assert.strictEqual(bad, 1);
  assert.strictEqual(ok, 0);
  assert.ok(out.some(l => /^error ERROR: .*predict: answer/.test(l)), out.join('\n'));
  assert.strictEqual(out.filter(l => /check-steps: OK/.test(l)).length, 1, out.join('\n'));
});

test('CLI on the real data: exits 0 and prints check-steps: OK', () => {
  const r = require('child_process').spawnSync(process.execPath, [require('path').join(__dirname, 'check-steps.js')], { encoding: 'utf8', timeout: 120000 });
  assert.strictEqual(r.status, 0, (r.stderr || '').split('\n').filter(l => /^ERROR/.test(l)).slice(0, 5).join('\n'));
  assert.ok(/check-steps: OK/.test(r.stdout), r.stdout.slice(-300));
});

test('validate.js runs the checker and reports its errors and warnings', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, 'validate.js'), 'utf8');
  assert.ok(/const cs = require\('\.\/check-steps\.js'\)\(\);/.test(src), 'validate.js no longer calls check-steps');
  assert.ok(/cs\.errors\.forEach\(m => err\(/.test(src) && /cs\.warnings \|\| \[\]\)\.forEach\(m => warn\(/.test(src), 'validate.js drops the check-steps result');
});

test('CLI with a broken step: exits 1 and prints the error', () => {
  const script = require('path').join(__dirname, 'check-steps.js');
  const inject = "const fs = require('fs'), rd = fs.readFileSync; fs.readFileSync = function (p) { const s = rd.apply(this, arguments);" +
    " return /steps-core\\.js$/.test(String(p)) ? s + ';window.LESSON_STEPS.push({ id: \"step-core-999\" });' : s; };" +
    " require('module').runMain();   // node -e code file: argv[1] = file, run as the main module";
  const r = require('child_process').spawnSync(process.execPath, ['-e', inject, script], { encoding: 'utf8', timeout: 120000 });
  assert.strictEqual(r.status, 1, 'exit ' + r.status + ': ' + (r.stderr || '').slice(0, 300));
  assert.ok(/ERROR: steps-core\.js step-core-999: lesson không tồn tại/.test(r.stderr), (r.stderr || '').slice(0, 300));
  assert.ok(!/check-steps: OK/.test(r.stdout));
});

test('normBlank ignores case and every whitespace (the play.js matching rule)', () => {
  assert.strictEqual(CS.normBlank('  Try '), 'try');
  assert.strictEqual(CS.normBlank('? super\tT'), '?supert');
  assert.strictEqual(CS.normBlank('List<String>'), CS.normBlank('list < string >'));
  assert.strictEqual(CS.normBlank(null), '');
  assert.strictEqual(CS.normBlank(undefined), '');
});

test('card headings: intro, ~~~ blocks, empty sections, the refs card', () => {
  assert.deepStrictEqual(CS.cardHeadings(LESSONS['lesson-core-001'].body), ['', 'Mục A', 'Mục B']);
  assert.deepStrictEqual(CS.cardHeadings(LESSONS['lesson-core-002'].body), ['Chỉ có mục']);
  assert.deepStrictEqual(CS.cardHeadings('### A  \r\ntext\r\n### 📚 Tìm hiểu sâu hơn\n- ref\n### After\nx'), ['A']);
  assert.deepStrictEqual(CS.cardHeadings(''), []);
});

test('real data (js/data/steps-*.js): loads, 0 errors', () => {
  const res = CS();
  assert.ok(Array.isArray(res.errors) && Array.isArray(res.warnings) && Array.isArray(res.info));
  assert.deepStrictEqual(res.errors, [], res.errors.slice(0, 10).join('\n    '));
  const n = +((/steps: (\d+) mục/.exec(res.info[0]) || [])[1]);
  assert.ok(n > 0, 'no step loaded: ' + res.info[0]);
  console.log('    ' + res.info.join('; ') + '; cảnh báo: ' + res.warnings.length);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
