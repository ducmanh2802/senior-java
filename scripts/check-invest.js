#!/usr/bin/env node
/*
 * Check js/data/invest.js (window.INVEST, #/invest admin-only "Học đầu tư", docs/INVEST.md):
 * id/order unique + sorted, level/minutes/goals in range, body markup sane (no backtick / ${ / HTML, fences closed,
 * ≥ 1500 chars, ends with the education-only disclaimer), check questions well-formed (4 distinct options, answer 0..3).
 * Runnable alone or from scripts/validate.js:
 *   node scripts/check-invest.js   -> prints module list, exits 1 on errors
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'js', 'data', 'invest.js');
const DISCLAIMER = '> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.';
const LEVELS = new Set(['basic', 'intermediate', 'advanced']);
const FIELDS = new Set(['id', 'order', 'title', 'level', 'minutes', 'goals', 'body', 'check', 'tags']);

function markupErrors(where, text, errors) {
  if (typeof text !== 'string' || !text.trim()) { errors.push(`${where}: rỗng`); return; }
  if (text.indexOf('`') >= 0) errors.push(`${where}: có backtick — inline code viết {{code}}`);
  if (text.indexOf('${') >= 0) errors.push(`${where}: có \${ (template literal sẽ nội suy)`);
  if (/<\/?[a-z][a-z0-9]*[\s>]/i.test(text.replace(/~~~[\s\S]*?~~~/g, ''))) errors.push(`${where}: có thẻ HTML — dùng markup App.md`);
  const fences = (text.match(/^~~~/gm) || []).length;
  if (fences % 2) errors.push(`${where}: code fence ~~~ chưa đóng`);
}

function check() {
  const errors = [], info = [];
  if (!fs.existsSync(FILE)) { errors.push('invest.js: không tồn tại'); return { errors, info }; }
  const ctx = { window: {} };
  vm.createContext(ctx);
  try { vm.runInContext(fs.readFileSync(FILE, 'utf8'), ctx, { filename: 'invest.js' }); }
  catch (e) { errors.push('invest.js: lỗi cú pháp/chạy: ' + e.message); return { errors, info }; }
  const list = ctx.window.INVEST;
  if (!Array.isArray(list) || !list.length) { errors.push('invest.js: thiếu window.INVEST (mảng)'); return { errors, info }; }
  if (list.length < 8 || list.length > 12) errors.push(`invest.js: cần 8–12 module (đang có ${list.length})`);
  const ids = new Set(), orders = new Set();
  let prevOrder = 0;
  list.forEach((m, idx) => {
    const id = (m && m.id) || '#' + idx;
    const E = msg => errors.push(`${id}: ${msg}`);
    if (!m || typeof m !== 'object') { E('không phải object'); return; }
    Object.keys(m).forEach(k => { if (!FIELDS.has(k)) E(`field lạ "${k}"`); });
    if (!/^inv-\d{2}$/.test(m.id || '')) E('id phải dạng inv-NN');
    if (ids.has(m.id)) E('id trùng'); ids.add(m.id);
    if (!Number.isInteger(m.order) || m.order < 1) E('order phải là số nguyên ≥ 1');
    if (orders.has(m.order)) E('order trùng'); orders.add(m.order);
    if (m.order <= prevOrder) E('order phải tăng dần theo thứ tự trong file'); prevOrder = m.order;
    if (typeof m.title !== 'string' || m.title.length < 5) E('thiếu title');
    if (!LEVELS.has(m.level)) E('level phải là basic | intermediate | advanced');
    if (!Number.isInteger(m.minutes) || m.minutes < 5 || m.minutes > 90) E('minutes phải 5..90');
    if (!Array.isArray(m.goals) || m.goals.length < 2 || m.goals.length > 5 || m.goals.some(g => typeof g !== 'string' || !g.trim())) E('goals cần 2–5 chuỗi');
    markupErrors(id + '.body', m.body, errors);
    if (typeof m.body === 'string') {
      if (m.body.length < 1500) E(`body quá ngắn (${m.body.length} < 1500 ký tự)`);
      if (!m.body.startsWith('**Tóm tắt:**')) E('body phải mở đầu bằng **Tóm tắt:**');
      if (!m.body.trim().endsWith(DISCLAIMER)) E(`body phải kết thúc bằng dòng "${DISCLAIMER}"`);
    }
    if (!Array.isArray(m.check) || m.check.length < 2 || m.check.length > 3) E('check cần 2–3 câu');
    (m.check || []).forEach((c, i) => {
      const w = `${id}.check[${i}]`;
      if (!c || typeof c.q !== 'string' || !c.q.trim()) errors.push(`${w}: thiếu q`);
      if (!Array.isArray(c.options) || c.options.length !== 4) errors.push(`${w}: cần đúng 4 options`);
      else if (new Set(c.options).size !== 4 || c.options.some(o => typeof o !== 'string' || !o.trim())) errors.push(`${w}: options rỗng hoặc trùng`);
      if (!Number.isInteger(c.answer) || c.answer < 0 || c.answer > 3) errors.push(`${w}: answer phải 0..3`);
      markupErrors(w + '.explain', c.explain, errors);
      Object.keys(c || {}).forEach(k => { if (!['q', 'options', 'answer', 'explain'].includes(k)) errors.push(`${w}: field lạ "${k}"`); });
    });
    if (m.tags != null && (!Array.isArray(m.tags) || m.tags.some(t => typeof t !== 'string'))) E('tags phải là mảng chuỗi');
    info.push(`${m.id} [${m.level}] ${String(m.title).slice(0, 60)} — ${String(m.body || '').length} ký tự, ${(m.check || []).length} câu hỏi`);
  });
  return { errors, info };
}

module.exports = check;

if (require.main === module) {
  const r = check();
  r.info.forEach(l => console.log('  ' + l));
  if (r.errors.length) { console.error('\nLỖI:\n  ' + r.errors.join('\n  ')); process.exit(1); }
  console.log('\nOK — invest.js hợp lệ.');
}
