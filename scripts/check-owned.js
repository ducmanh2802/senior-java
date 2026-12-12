#!/usr/bin/env node
// Quick self-check of the files ONE task owns, run by scripts/agent-cli.sh right after the agent marks the task DONE,
// so the agent fixes its own mistakes before autopilot's verify (2026-12-12: T3455/T3465/T3477 sat as Verify-failed
// for a day over an unclosed template literal, stray CJK characters and broken ~~~flow syntax).
//   node scripts/check-owned.js tasks/T123-foo.md        -> prints the errors, exit 1 when there are any
// Checks (js/data files only):
//   1. the file parses (node --check)
//   2. lines added vs HEAD contain no CJK / kana / hangul (free models leak them); "CJK-ok" in the task file disables it
//   3. scripts/validate.js errors (LỖI section) that name this file
//   4. lessons-*.js / clean.js: every lesson/kata new vs HEAD passes its Java test RUNS times in a row (default 3), so a
//      flaky test is caught here and not in CI
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
process.chdir(ROOT);
const taskFile = process.argv[2];
if (!taskFile || !fs.existsSync(taskFile)) { console.error('usage: node scripts/check-owned.js tasks/T123-foo.md'); process.exit(2); }
const task = fs.readFileSync(taskFile, 'utf8');
const ownsLine = (task.match(/^Owns:.*$/m) || [''])[0];
const owned = [...ownsLine.matchAll(/`([^`]+)`/g)].map(m => m[1]).filter(f => /^js\/data\/[^/]+\.js$/.test(f) && fs.existsSync(f));
if (!owned.length) { console.log('check-owned: no js/data file owned, nothing to check'); process.exit(0); }
const RUNS = +(process.env.RUNS || 3);
const errors = [];
const sh = (cmd, timeout = 600000) => {
  try { return { ok: true, out: cp.execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout, maxBuffer: 1 << 26 }) }; }
  catch (e) { return { ok: false, out: String(e.stdout || '') + String(e.stderr || '') }; }
};
const ids = (src, re) => new Set([...src.matchAll(re)].map(m => m[1]));

let parsed = true;
for (const f of owned) {
  const r = sh(`node --check "${f}"`, 60000);
  if (!r.ok) { parsed = false; errors.push(`${f}: lỗi cú pháp JS:\n${r.out.split('\n').slice(0, 6).join('\n')}`); }
  if (!/CJK-ok/.test(task)) {
    const diff = sh(`git diff -U0 HEAD -- "${f}"`).out;
    const bad = diff.split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++') && /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(l));
    for (const l of bad.slice(0, 5)) errors.push(`${f}: có ký tự Trung/Nhật/Hàn lẫn vào (viết lại bằng tiếng Việt/Anh): ${l.slice(1, 160).trim()}`);
  }
}

if (parsed) {
  sh('node scripts/build-light-index.js', 300000);
  const v = sh('node scripts/validate.js', 600000);
  if (!v.ok) {
    const sect = v.out.split(/\nLỖI:\n/)[1] || '';
    const names = owned.map(f => path.basename(f));
    for (const l of sect.split('\n')) if (names.some(n => l.trim().startsWith(n + ':'))) errors.push(l.trim());
  }
  for (const f of owned) {
    const base = path.basename(f);
    let re, test;
    if (/^lessons-.*\.js$/.test(base)) { re = /id:\s*'(lesson-[a-z0-9-]+)'/g; test = 'scripts/test-lessons.js'; }
    else if (base === 'clean.js') { re = /id:\s*'(clean-\d+)'/g; test = 'scripts/test-clean.js'; }
    else continue;
    const head = sh(`git show HEAD:"${f}"`);
    const fresh = [...ids(fs.readFileSync(f, 'utf8'), re)].filter(id => !(head.ok ? ids(head.out, re) : new Set()).has(id));
    for (const id of fresh) {
      for (let i = 1; i <= RUNS; i++) {
        const r = sh(`node ${test} ${id}`, 600000);
        if (!r.ok) { errors.push(`${id}: test Java FAIL (lần ${i}/${RUNS}${i > 1 ? ', test không ổn định — phải xác định, không phụ thuộc lập lịch thread/thời gian' : ''}):\n${r.out.trim().split('\n').slice(-12).join('\n')}`); break; }
      }
    }
  }
}

if (errors.length) { console.log('check-owned: ' + errors.length + ' lỗi\n' + errors.join('\n')); process.exit(1); }
console.log('check-owned: OK (' + owned.join(', ') + ')');
