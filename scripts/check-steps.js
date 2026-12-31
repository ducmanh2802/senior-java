#!/usr/bin/env node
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
  const errors = [], warnings = [], info = [];
  const ctx = { window: {} };
  vm.createContext(ctx);
  load(['topics.js'], ctx, errors);
  const lessonFiles = M.groups.lessons || [];
  load(lessonFiles, ctx, errors);
  // steps files
  const stepFiles = (M.groups.steps || []);
  // if not declared, scan
  const files = stepFiles.length ? stepFiles : fs.readdirSync(DATA).filter(f => /^steps-.*\.js$/.test(f));
  load(files, ctx, errors);
  const steps = ctx.window.LESSON_STEPS || [];
  if (!Array.isArray(steps)) { errors.push('LESSON_STEPS không phải mảng'); return { errors, warnings, info }; }
  // lesson map
  const lessons = ctx.window.LESSONS || [];
  const lessonById = {};
  lessons.forEach(l => { lessonById[l.id] = l; });
  // heading check
  const headingsOf = (l) => {
    const m = (l.body || '').match(/^### .+$/gm) || [];
    return m.map(x => x.replace(/^### /, '').trim());
  };
  const seenIds = new Set();
  let prevNum = 0;
  steps.forEach((s, i) => {
    const at = `steps[${i}]`;
    if (!s || typeof s !== 'object') { errors.push(`${at}: không phải object`); return; }
    const allowed = ['id','lesson','heading','type','prompt','explain','code','options','answer','lines','bad','blanks'];
    Object.keys(s).forEach(k => { if (allowed.indexOf(k) < 0) errors.push(`${at}: field lạ "${k}"`); });
    if (!/^step-[a-z]+-\d{3}$/.test(s.id || '')) errors.push(`${at}: id sai format`);
    if (seenIds.has(s.id)) errors.push(`${at}: id trùng ${s.id}`);
    seenIds.add(s.id);
    // track increasing
    const num = parseInt((s.id || '').split('-').pop(), 10);
    if (num <= prevNum && i > 0) warnings.push(`${at}: id không tăng (${s.id})`);
    prevNum = Math.max(prevNum, num);
    if (!lessonById[s.lesson]) errors.push(`${at}: lesson không tồn tại ${s.lesson}`);
    if (typeof s.heading !== 'string') errors.push(`${at}: heading phải string`);
    if (['predict','order','tapline','blank'].indexOf(s.type) < 0) errors.push(`${at}: type lạ ${s.type}`);
    if (typeof s.prompt !== 'string') errors.push(`${at}: prompt thiếu`);
    if (typeof s.explain !== 'string') errors.push(`${at}: explain thiếu`);
    // backtick / ${ check
    ['prompt','explain','code'].forEach(f => {
      if (typeof s[f] === 'string' && (s[f].indexOf('`') >= 0 || s[f].indexOf('${') >= 0)) errors.push(`${at}: ${f} chứa backtick hoặc \${`);
    });
    const lesson = lessonById[s.lesson];
    if (lesson && s.heading !== '' && headingsOf(lesson).indexOf(s.heading) < 0) warnings.push(`${at}: heading không có trong body (${s.heading})`);
    // type specifics
    if (s.type === 'predict') {
      if (!Array.isArray(s.options) || s.options.length !== 4) errors.push(`${at}: predict options phải 4`);
      if (typeof s.answer !== 'number' || s.answer < 0 || s.answer > 3) errors.push(`${at}: predict answer ngoài phạm vi`);
      // unique options
      if (Array.isArray(s.options)) {
        const set = new Set(s.options);
        if (set.size !== s.options.length) errors.push(`${at}: options trùng`);
      }
    }
    if (s.type === 'order') {
      if (!Array.isArray(s.lines) || s.lines.length < 3 || s.lines.length > 8) errors.push(`${at}: order lines 3..8`);
    }
    if (s.type === 'tapline') {
      if (typeof s.code !== 'string') errors.push(`${at}: tapline thiếu code`);
      if (!Array.isArray(s.bad) || s.bad.length < 1 || s.bad.length > 2) errors.push(`${at}: tapline bad 1..2`);
      if (Array.isArray(s.bad) && typeof s.code === 'string') {
        const nlines = s.code.split('\n').length;
        s.bad.forEach(b => { if (!Number.isInteger(b) || b < 1 || b > nlines) errors.push(`${at}: bad ngoài số dòng`); });
      }
    }
    if (s.type === 'blank') {
      if (typeof s.code !== 'string') errors.push(`${at}: blank thiếu code`);
      if (!Array.isArray(s.blanks)) errors.push(`${at}: blank thiếu blanks`);
      // count ___
      if (typeof s.code === 'string') {
        const holes = (s.code.match(/___/g) || []).length;
        if (Array.isArray(s.blanks) && holes !== s.blanks.length) errors.push(`${at}: số ___ (${holes}) ≠ blanks.length (${s.blanks.length})`);
      }
    }
  });
  // predict answer distribution warning >40% same index in a file
  const byFile = {};
  files.forEach(f => { byFile[f] = []; });
  // approximate: group by file not tracked; skip detailed
  info.push(`steps: ${steps.length} mục`);
  return { errors, warnings, info };
}

const res = check();
res.errors.forEach(m => console.error('ERROR:', m));
res.warnings.forEach(m => console.warn('WARN:', m));
if (res.errors.length) process.exit(1);
console.log('check-steps: OK');
module.exports = check;
module.exports.check = check;
// support validate.js require('./check-steps.js')() 
module.exports = function () { return check(); };
