'use strict';
// Shared helpers for the content readability pass (tasks "read-*", 2026-12): clearer question stems, ASCII drawings
// turned into ~~~flow/~~~seq diagrams, diagrams for lessons, Vietnamese text without diacritics.
// Agents never edit js/data for this pass: they write proposals to logs/readability/out/<batch>.json; the integrator
// verifies them and applies them with apply.js. See scripts/readability/README.md.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const cp = require('child_process');

const REPO = process.env.READABILITY_REPO || path.resolve(__dirname, '..', '..');
const DATA = path.join(REPO, 'js', 'data');
const WORK = path.join(REPO, 'logs', 'readability');   // in/ = batches, out/ = proposals + verdicts (logs/ is git-ignored)

let cache = null;
function load() {
  if (cache) return cache;
  const MANIFEST = require(path.join(REPO, 'js', 'core', 'data-manifest.js'));
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  for (const f of MANIFEST.allFiles()) {
    if (/index/.test(f)) continue;
    const p = path.join(DATA, f);
    if (!fs.existsSync(p)) continue;
    try { vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox, { filename: f }); }
    catch (e) {   // a running agent's half-written file: use the committed version instead
      try { vm.runInContext(cp.execSync('git -C "' + REPO + '" show HEAD:js/data/' + f, { maxBuffer: 1 << 28 }).toString('utf8'), sandbox, { filename: f + '@HEAD' }); } catch (e2) { /* new file */ }
    }
  }
  const w = sandbox.window;
  const all = new Map();
  const add = (kind, arr) => (arr || []).forEach(o => o && o.id && all.set(o.id, { kind, obj: o }));
  add('q', w.QUESTIONS); add('lesson', w.LESSONS); add('quiz', w.QUIZ); add('lab', w.LABS); add('bug', w.BUGS);
  cache = { Q: w.QUESTIONS || [], L: w.LESSONS || [], Z: w.QUIZ || [], B: w.LABS || [], G: w.BUGS || [], all, w };
  return cache;
}
const Diagram = require(path.join(REPO, 'js', 'core', 'diagram.js'));

const FOREIGN = /[\u4e00-\u9fff\u3040-\u30ff\u0400-\u04ff\u0600-\u06ff\u0e00-\u0e7f]/;
function markupProblems(s, { single = false } = {}) {
  const p = [];
  if (typeof s !== 'string' || !s.trim()) return ['rỗng'];
  if (s.includes('`')) p.push('có backtick (cấm, dùng {{code}})');
  if (s.includes('${')) p.push('có "${" (cấm trong template literal)');
  if (FOREIGN.test(s)) p.push('có ký tự Hán/Nhật/Nga/Ả Rập/Thái: ' + s.match(FOREIGN)[0]);
  if (single && /\n/.test(s)) p.push('đề câu hỏi phải 1 dòng');
  for (const m of s.matchAll(/\{\{([\s\S]*?)\}\}/g)) if (/[{}]/.test(m[1])) p.push('inline code {{' + m[1].slice(0, 30) + '…}} chứa { } lồng nhau');
  const opens = (s.match(/\{\{/g) || []).length, closes = (s.match(/\}\}/g) || []).length;
  if (opens !== closes) p.push('số {{ và }} không khớp');
  for (const m of s.matchAll(/^~~~seq[^\n]*\n([\s\S]*?)^~~~/gm)) { try { Diagram.parseSeq(m[1]); } catch (e) { p.push('~~~seq lỗi: ' + e.message); } }
  for (const m of s.matchAll(/^~~~flow[^\n]*\n([\s\S]*?)^~~~/gm)) { try { Diagram.parseFlow(m[1]); } catch (e) { p.push('~~~flow lỗi: ' + e.message); } }
  if ((s.match(/^~~~/gm) || []).length % 2) p.push('số dòng ~~~ lẻ (khối code/sơ đồ chưa đóng)');
  return p;
}
// Every ~~~ fenced block: {index (1-based), lang, start, end (offsets incl. fences), text}
function blocks(text) {
  const out = []; const re = /^~~~(\w*)[^\n]*\n[\s\S]*?^~~~[^\n]*$/gm; let m, i = 0;
  while ((m = re.exec(text || ''))) out.push({ index: ++i, lang: m[1] || 'text', start: m.index, end: m.index + m[0].length, text: m[0] });
  return out;
}
function count(hay, needle) { let n = 0, i = 0; while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length; } return n; }
// Remove Vietnamese diacritics: a diacritics-only fix must leave strip(new) === strip(old)
const strip = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
// Common Vietnamese words written without diacritics (detector for the diacritics batches)
const NODIA = /\b(khong|duoc|nguoi|neu|cua|mot|thuc|chinh|nhieu|truoc|nghia|cac|viec|cach|giua|phai|nhung|dieu|nhat|voi)\b/gi;   // never valid without diacritics (trang, cung, nay, dung, trong are)
const ART = /[┌┐└┘│─├┤┬┴┼▼▲►◄→←↓↑]|-{2,}>|<-{2,}|={2,}>|\+-{2,}|^\s*\|.*\|\s*$/;
const summary = a => { const m = /\*\*Tóm tắt:\*\*([\s\S]*?)(\n\s*\n|$)/.exec(a || ''); return (m ? m[1] : (a || '').slice(0, 400)).trim().slice(0, 700); };

// Diacritics batches are edited as plain text files: out/<batch>/<id>__<field>.txt (no JSON escaping for long texts)
function readDiaDir(dir, all) {
  const rows = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) {
    const m = /^(.+)__([A-Za-z]+)\.txt$/.exec(f); if (!m) continue;
    const it = all.get(m[1]); const old = it && typeof it.obj[m[2]] === 'string' ? it.obj[m[2]] : null;
    let value = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    if (old !== null && !old.endsWith('\n')) value = value.replace(/\n$/, '');   // editors add a final newline
    rows.push({ id: m[1], field: m[2], value, file: f });
  }
  return rows;
}
module.exports = { readDiaDir, fs, path, vm, cp, REPO, DATA, WORK, load, Diagram, markupProblems, blocks, count, strip, NODIA, ART, FOREIGN, summary };
