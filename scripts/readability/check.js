#!/usr/bin/env node
'use strict';
// Validate a proposals file (or a verdict file) of the readability pass. Exit 1 on any problem.
//   node scripts/readability/check.js logs/readability/out/stems-04.json      rows {id, q_new, why}
//   node scripts/readability/check.js logs/readability/out/lesson-07.json     rows {id, field, op, old|block, new, why}
//   node scripts/readability/check.js logs/readability/out/dia-q-03.json      rows {id, field, value}  (diacritics only)
//   node scripts/readability/check.js logs/readability/out/stems-04.verdict.json   rows {id, verdict, q_final?|new_final?|old_final?, reason}
const { load, fs, path, markupProblems, count, blocks, strip, readDiaDir } = require('./lib.js');
const file = process.argv[2];
if (!file) { console.error('usage: check.js <file.json>'); process.exit(2); }
{ // batch already reviewed + applied: re-doing it only produces duplicates (2026-12-12: lesson-02..05 re-run)
  const m = String(file).replace(/[\\/]+$/, '').replace(/(\.verdict)?\.json$/, '') + '.applied';
  if (!/\.verdict\.json$/.test(file) && fs.existsSync(m)) { console.error('Batch này đã được duyệt và áp vào js/data (' + m + '). Không làm lại: ghi Status: DONE với ghi chú "batch đã áp".'); process.exit(1); }
}
const { all } = load();
let rows, unchanged = 0;
if (fs.statSync(file).isDirectory()) {   // diacritics batch edited as text files
  rows = readDiaDir(file, all).filter(r => { const it = all.get(r.id); if (it && it.obj[r.field] === r.value) { unchanged++; return false; } return true; });
} else {
  try { rows = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error('JSON lỗi: ' + e.message); process.exit(1); }
}
if (!Array.isArray(rows)) { console.error('file phải là một mảng JSON'); process.exit(1); }
const isVerdict = /\.verdict\.json$/.test(file);
const propById = isVerdict ? new Map(JSON.parse(fs.readFileSync(file.replace(/\.verdict\.json$/, '.json'), 'utf8')).map(p => [p.id + '|' + (p.field || ''), p])) : null;
const errs = [];
const seen = new Set();
const VI = /[ăâđêôơưáàảãạéèẻẽẹíìỉĩịóòỏõọúùủũụýỳỷỹỵ]/i;

for (const r of rows) {
  const id = r && r.id;
  const E = m => errs.push(id + (r && r.field ? '.' + r.field : '') + ': ' + m);
  if (!id) { errs.push('dòng thiếu id: ' + JSON.stringify(r).slice(0, 80)); continue; }
  const key = id + '|' + (r.field || '');
  if (seen.has(key)) E('lặp lại trong file (mỗi id/field một dòng)'); seen.add(key);
  let p = r;
  if (isVerdict) {
    if (!['approve', 'reject', 'fix'].includes(r.verdict)) E('verdict phải là approve | reject | fix');
    p = propById.get(key) || propById.get(id + '|');
    if (!p) { E('không có trong file đề xuất'); continue; }
    if (r.verdict === 'reject') continue;
    if (r.verdict === 'fix') p = Object.assign({}, p, r.q_final !== undefined ? { q_new: r.q_final } : {}, r.new_final !== undefined ? { new: r.new_final } : {}, r.old_final !== undefined ? { old: r.old_final } : {});
  }
  const it = all.get(id);
  if (!it) { E('id không tồn tại'); continue; }
  const o = it.obj;
  if ('q_new' in p) {                                   // ---- clearer question stem
    if (it.kind !== 'q') { E('q_new chỉ dùng cho câu hỏi ngân hàng'); continue; }
    markupProblems(p.q_new, { single: true }).forEach(E);
    if (p.q_new && p.q_new.length > 300) E('đề dài ' + p.q_new.length + ' ký tự (tối đa 300, mục tiêu ≤ 220)');
    if (p.q_new === o.q) E('đề mới giống hệt đề cũ: bỏ dòng này');
    if (p.q_new && !VI.test(p.q_new)) E('không thấy dấu tiếng Việt');
  } else if ('value' in p) {                            // ---- diacritics-only rewrite of a whole field
    const old = o[p.field];
    if (typeof old !== 'string') { E('field ' + p.field + ' không phải chuỗi cấp ngoài cùng của mục'); continue; }
    if (p.value === old) { E('không có thay đổi: bỏ dòng này'); continue; }
    if (strip(p.value) !== strip(old)) {
      const a = strip(old), b = strip(p.value); let i = 0; while (i < a.length && a[i] === b[i]) i++;
      E('bỏ dấu đi thì phải TRÙNG KHÍT bản cũ (chỉ được thêm dấu). Lệch từ ký tự ' + i + ': cũ "…' + a.slice(Math.max(0, i - 30), i + 40) + '…" / mới "…' + b.slice(Math.max(0, i - 30), i + 40) + '…"');
    }
    const before = new Set(markupProblems(old));
    markupProblems(p.value).filter(m => !before.has(m)).forEach(m => E('lỗi markup mới: ' + m));
  } else {                                              // ---- diagram edit on an answer (a) or lesson body (body)
    const field = p.field;
    if (!['a', 'body'].includes(field)) { E('field phải là "a" (câu hỏi) hoặc "body" (bài học)'); continue; }
    if (!['replace', 'insert_after', 'replace_block'].includes(p.op)) E('op phải là replace_block | insert_after | replace');
    const text = o[field] || '';
    if (p.op === 'replace_block') {
      const b = blocks(text)[(p.block | 0) - 1];
      if (!b) { E('block ' + p.block + ' không tồn tại'); continue; }
      if (/^(flow|seq)$/.test(b.lang)) { E('block ' + p.block + ' đã là sơ đồ'); continue; }
      p = Object.assign({}, p, { op: 'replace', old: b.text });
    }
    const n = p.old ? count(text, p.old) : 0;
    if (!p.old) E('thiếu old (hoặc block)');
    else if (n !== 1) E('old xuất hiện ' + n + ' lần trong ' + field + ' (phải đúng 1 lần: chép CHÍNH XÁC từ show.js)');
    if (p.op === 'insert_after' && p.old && n === 1) {
      if (p.old.includes('\n')) E('insert_after: old phải là MỘT dòng');
      const i = text.indexOf(p.old), ls = text.lastIndexOf('\n', i - 1) + 1, le = text.indexOf('\n', i);
      if (text.slice(ls, le === -1 ? text.length : le) !== p.old) E('insert_after: old phải trùng NGUYÊN một dòng');
      if ((text.slice(0, ls).match(/^~~~/gm) || []).length % 2) E('insert_after: dòng old nằm trong khối ~~~');
    }
    markupProblems(p.new || '').forEach(m => E('new: ' + m));
    if (p.new && !/^~~~(flow|seq)\s*$/m.test(p.new)) E('new phải chứa một khối ~~~flow hoặc ~~~seq');
    if (p.new && p.new.length > 2500) E('new dài ' + p.new.length + ' ký tự (tối đa 2500)');
    if (p.old && n === 1) {
      let res;
      if (p.op === 'replace') res = text.replace(p.old, () => p.new);
      else { const i = text.indexOf(p.old) + p.old.length; res = text.slice(0, i) + '\n\n' + p.new + '\n' + text.slice(i); }
      const before = new Set(markupProblems(text));
      markupProblems(res).filter(m => !before.has(m)).forEach(m => E('kết quả sau khi sửa: ' + m));
    }
  }
}
if (errs.length) { console.log('LỖI (' + errs.length + '):\n  ' + errs.join('\n  ')); process.exit(1); }
console.log('OK — ' + rows.length + ' dòng hợp lệ (' + path.basename(file) + ')' + (unchanged ? ', ' + unchanged + ' file chưa đổi gì' : ''));
