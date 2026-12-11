#!/usr/bin/env node
/*
 * Acceptance gate for refactoring katas (window.CLEAN, js/data/clean.js; AGENTS.md section 18). For each kata:
 *   - starter + tests AND reference + tests compile and pass every case (RESULT n/n, n >= 4): a refactor keeps behaviour;
 *   - the clean-code checker (js/core/cleancode.js) finds every smell listed in `smells` in the starter;
 *   - the reference scores >= 85 with no high-severity finding, and at least 15 points above the starter.
 *   node scripts/test-clean.js             # every kata
 *   node scripts/test-clean.js clean-003   # one kata, prints both outputs and both checker reports
 * Needs javac/java on PATH (JDK 17, --release 17).
 */
'use strict';
const App = require('./browser-shim.js');
const Clean = require('../js/core/cleancode.js');
global.window.CLEAN = [];
App.loadData(['clean']);   // file list: js/core/data-manifest.js
const only = process.argv[2];
const katas = window.CLEAN.filter(k => !only || k.id === only);
const { compileAndRun, pool, openCache, tempRoot, cleanup } = require('./java-runner.js');

(async () => {
  const tmpRoot = tempRoot('clean-');
  const cache = openCache('clean');
  let ok = 0, cached = 0;
  const failures = [];

  const staticCheck = k => {
    const st = Clean.check(k.starter, { lang: 'vi' }), ref = Clean.check(k.reference, { lang: 'vi' });
    const found = new Set(st.findings.map(f => f.rule)), errs = [];
    (k.smells || []).forEach(s => { if (!found.has(s)) errs.push(`starter không có smell "${s}" (checker thấy: ${[...found].join(', ') || 'không gì'})`); });
    const high = ref.findings.filter(f => f.sev === 'high');
    if (high.length) errs.push('reference còn lỗi nặng: ' + high.map(f => 'L' + f.line + ' ' + f.msg).join('; '));
    if (ref.score < 85) errs.push(`reference chỉ ${ref.score}/100 (cần ≥ 85): ` + ref.findings.map(f => 'L' + f.line + ' ' + f.rule).join(', '));
    if (ref.score - st.score < 15) errs.push(`reference (${ref.score}) phải hơn starter (${st.score}) ít nhất 15 điểm`);
    if (only) console.log(`--- checker: starter ${st.score}/100, reference ${ref.score}/100 ---\n` +
      st.findings.map(f => '  starter   L' + f.line + ' [' + f.sev + '] ' + f.rule + ': ' + f.msg).join('\n') + '\n' +
      ref.findings.map(f => '  reference L' + f.line + ' [' + f.sev + '] ' + f.rule + ': ' + f.msg).join('\n'));
    return errs;
  };

  const check = async k => {
    const errs = staticCheck(k);
    const ref = App.code.assemble(k.reference, k.tests), start = App.code.assemble(k.starter, k.tests);
    const key = cache.key(ref, start);
    if (!only && cache.has(key)) { cached++; }
    else {
      const [r1, r2] = await Promise.all([compileAndRun(tmpRoot, k.id, ref), compileAndRun(tmpRoot, k.id + '-starter', start)]);
      if (r1.compileError) errs.push('reference + tests COMPILE ERROR\n' + r1.compileError);
      if (r2.compileError) errs.push('starter + tests COMPILE ERROR\n' + r2.compileError);
      if (!r1.compileError && !r2.compileError) {
        const r = App.code.parse(r1.out), s = App.code.parse(r2.out);
        if (only) console.log('--- reference ---\n' + r1.out + '\n--- starter ---\n' + r2.out);
        if (!(r.allPassed && r.total >= 4)) errs.push(`reference ${r.passed}/${r.total} pass` + (r.total < 4 ? ' (cần ≥ 4 test)' : '') + '\n' + r.cases.filter(c => !c.ok).map(c => '  FAIL ' + c.name + ': ' + c.detail).join('\n'));
        if (!s.allPassed) errs.push(`starter ${s.passed}/${s.total} pass: refactor kata phải có starter ĐÚNG hành vi (test đặc tả xanh cả hai bản)\n` + s.cases.filter(c => !c.ok).map(c => '  FAIL ' + c.name + ': ' + c.detail).join('\n'));
        if (!errs.length) cache.add(key);
      }
    }
    if (errs.length) failures.push(k.id + ':\n  ' + errs.join('\n  '));
    else ok++;
  };
  await pool(katas, check);

  cache.save();
  cleanup(tmpRoot);
  console.log(`Clean katas OK: ${ok}/${katas.length}${cached ? ` (${cached} lần chạy Java từ cache)` : ''}`);
  if (failures.length) { console.log('\n' + failures.join('\n\n')); process.exit(1); }
})();
