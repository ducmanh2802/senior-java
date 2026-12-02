#!/usr/bin/env node
/*
 * Suggest a difficulty level (mid | senior | lead) for quiz items (window.QUIZ), see AGENTS.md section 4 and
 * docs/ASSESS.md. Deterministic heuristic: same input always gives the same suggestion. It is only a starting
 * point: a human/agent must review each item's real difficulty before applying.
 *
 *   node scripts/tag-quiz-level.js                         -> suggestions for every quiz file (data-manifest group "quiz")
 *   node scripts/tag-quiz-level.js --file js/data/quiz-x.js -> suggestions for one file
 *   node scripts/tag-quiz-level.js --summary               -> only counts per file
 *   node scripts/tag-quiz-level.js --file js/data/quiz-x.js --apply
 *       rewrites ONLY that file: adds `level: '…'` right after `topic: '…'` for items that have no level yet.
 *       Pure text insertion; everything else stays byte-for-byte. Refuses when the file does not run, when an
 *       item cannot be located unambiguously, or when the rewritten file does not load back to the same items + level.
 *
 * Signals (score → level: < 0 mid, 0 with explain < 800 chars mid, otherwise senior up to 2, >= 3 lead):
 *   multi-answer +2 · long q (scenario/code) +1 · long options +1 · long explain +1/+2
 *   lead keywords in q (trade-off, kiến trúc, thiết kế, chọn phương án, migration, SLO, chi phí…) +2 first, +1 more
 *   senior keywords in q (production, sự cố, p99, deadlock, tuning, idempotent, in ra gì…) +1 each (max +2)
 *   definitional wording (là gì, what is, mặc định, cú pháp, định nghĩa…) −2
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const LEVELS = ['mid', 'senior', 'lead'];

const LEAD_KW = [
  'trade-off', 'tradeoff', 'đánh đổi', 'kiến trúc', 'architect', 'thiết kế', 'system design', 'chiến lược', 'strategy',
  'chọn phương án', 'phương án nào', 'cách tiếp cận nào', 'best approach', 'most appropriate', 'nên chọn', 'quyết định',
  'migration', 'migrate', 'di chuyển', 'multi-region', 'đa vùng', 'slo', 'sla', 'chi phí', 'cost', 'tổ chức', 'organization',
  'team', 'lead', 'roadmap', 'governance', 'quy mô lớn', 'at scale', 'rollout', 'blast radius', 'capacity',
];
const SENIOR_KW = [
  'production', 'sự cố', 'incident', 'p99', 'p95', 'latency', 'độ trễ', 'throughput', 'deadlock', 'race',
  'tuning', 'tối ưu', 'optimi', 'memory leak', 'rò rỉ', 'idempoten', 'consistency', 'nhất quán', 'retry', 'timeout',
  'in ra gì', 'kết quả là gì', 'what does', 'output', 'debug', 'nguyên nhân', 'root cause', 'vì sao', 'why',
  'concurren', 'đồng thời', 'transaction', 'isolation', 'lock', 'scale', 'cache', 'bottleneck', 'nghẽn',
];
const MID_KW = [
  'là gì', 'what is', 'what are', 'định nghĩa', 'nghĩa là', 'mặc định', 'default', 'cú pháp', 'syntax', 'keyword',
  'từ khoá', 'từ khóa', 'viết tắt', 'stands for', 'which command', 'lệnh nào', 'câu lệnh nào', 'phát biểu nào đúng',
  'which statement is true', 'mô tả đúng', 'dùng để làm gì', 'is used to',
];

const norm = s => String(s == null ? '' : s).toLowerCase();
// ASCII keywords match at a word start (so 'slo' does not hit 'slow', 'race' not 'trace'); short ones (<= 5 chars)
// also need a word end. Vietnamese keywords (diacritics) match as plain substrings.
const kwRe = new Map();
function reOf(k) {
  if (!kwRe.has(k)) {
    kwRe.set(k, /^[a-z0-9 -]+$/.test(k)
      ? new RegExp('(^|[^a-z0-9])' + escRe(k) + (k.length <= 5 ? '($|[^a-z0-9])' : '')) : null);
  }
  return kwRe.get(k);
}
const hits = (text, list) => list.filter(k => { const r = reOf(k); return r ? r.test(text) : text.indexOf(k) >= 0; });

/** { level, score, why[] } for one quiz item. */
function suggest(z) {
  const q = norm(z.q), why = [];
  let s = 0;
  if (z.multi === true) { s += 2; why.push('multi'); }
  if (String(z.q || '').length > 350) { s += 1; why.push('long q'); }
  const opts = Array.isArray(z.options) ? z.options : [];
  const avgOpt = opts.length ? opts.reduce((n, o) => n + String(o).length, 0) / opts.length : 0;
  if (avgOpt > 90) { s += 1; why.push('long options'); }
  const ex = String(z.explain || '').length;
  if (ex > 4000) { s += 2; why.push('explain>4000'); } else if (ex > 2500) { s += 1; why.push('explain>2500'); }
  const lead = hits(q, LEAD_KW);
  if (lead.length) { s += lead.length > 1 ? 3 : 2; why.push('lead:' + lead.slice(0, 3).join('|')); }
  const sen = hits(q, SENIOR_KW);
  if (sen.length) { s += Math.min(2, sen.length); why.push('senior:' + sen.slice(0, 3).join('|')); }
  const mid = hits(q, MID_KW);
  if (mid.length) { s -= 2; why.push('mid:' + mid.slice(0, 2).join('|')); }
  // thresholds calibrated on the whole bank (12/2026: ~31% mid · 53% senior · 16% lead)
  const shortEx = ex < 800;
  if (s === 0 && shortEx) why.push('no signal + explain<800');
  const level = s < 0 || (s === 0 && shortEx) ? 'mid' : s >= 3 ? 'lead' : 'senior';
  return { level, score: s, why };
}

/** Run a quiz file in a sandbox; returns the items it pushed. Throws on syntax/runtime error. */
function loadFile(text, name) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(text, ctx, { filename: name });
  return ctx.window.QUIZ || [];
}

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Insert level after topic for each item lacking one. Returns { text, added } or throws with a reason. */
function applyLevels(text, items, levelOf) {
  const edits = [];   // { at, str }
  items.forEach(z => {
    if (z.level !== undefined) return;
    // keys may be bare (id:) or JSON-quoted ("id":); the inserted level copies the topic key's style
    const idRe = new RegExp('(?:\\bid|"id"|\'id\')\\s*:\\s*([\'"`])' + escRe(z.id) + '\\1', 'g');
    const idHits = [...text.matchAll(idRe)];
    if (idHits.length !== 1) throw new Error(`${z.id}: tìm thấy ${idHits.length} chỗ "id: '${z.id}'" (cần đúng 1)`);
    const idAt = idHits[0].index;
    // object start = last "{" before the id; property area = from there up to the first template literal / q:
    const objStart = text.lastIndexOf('{', idAt);
    const tick = text.indexOf('`', idAt);
    const qm = /(^|[\s{,])(q|"q"|'q')\s*:/m.exec(text.slice(idAt));
    const areaEnd = Math.min(tick < 0 ? text.length : tick, qm ? idAt + qm.index + qm[0].length : text.length);
    const area = text.slice(objStart, areaEnd);
    const tRe = new RegExp('(\\btopic|"topic"|\'topic\')\\s*:\\s*([\'"])' + escRe(String(z.topic)) + '\\2', 'g');
    const tHits = [...area.matchAll(tRe)];
    if (tHits.length !== 1) throw new Error(`${z.id}: không xác định được "topic: '${z.topic}'" trong phần thuộc tính (thấy ${tHits.length})`);
    if (/(\blevel|"level"|'level')\s*:/.test(area)) throw new Error(`${z.id}: đã có "level:" trong text nhưng object không có level`);
    let at = objStart + tHits[0].index + tHits[0][0].length;
    const rest = text.slice(at);
    const m = rest.match(/^[ \t]*,/);
    const json = tHits[0][1] === '"topic"', qt = tHits[0][2];
    const prop = (json ? '"level"' : 'level') + ': ' + qt + levelOf(z) + qt;
    let str;
    if (m) { at += m[0].length; str = ' ' + prop + ','; }
    else str = ', ' + prop;
    edits.push({ at, str });
  });
  edits.sort((a, b) => b.at - a.at);
  let out = text;
  edits.forEach(e => { out = out.slice(0, e.at) + e.str + out.slice(e.at); });
  return { text: out, added: edits.length };
}

function rel(p) { return path.relative(ROOT, p).split(path.sep).join('/'); }

function main() {
  const args = process.argv.slice(2);
  const fi = args.indexOf('--file');
  const apply = args.indexOf('--apply') >= 0, summaryOnly = args.indexOf('--summary') >= 0;
  if (apply && fi < 0) { console.error('--apply cần --file <js/data/quiz-x.js> (chỉ ghi 1 file mỗi lần)'); process.exit(2); }
  let files;
  if (fi >= 0) {
    const f = args[fi + 1];
    if (!f) { console.error('Thiếu đường dẫn sau --file'); process.exit(2); }
    files = [path.resolve(ROOT, f)];
  } else {
    const M = require(path.join(ROOT, 'js', 'core', 'data-manifest.js'));
    files = (M.groups.quiz || []).map(f => path.join(ROOT, 'js', 'data', f));
  }
  const total = { mid: 0, senior: 0, lead: 0 };
  let failed = false;
  for (const file of files) {
    const name = rel(file);
    if (!fs.existsSync(file)) { console.error(`${name}: không tồn tại`); failed = true; continue; }
    const text = fs.readFileSync(file, 'utf8');
    let items;
    try { items = loadFile(text, name); }
    catch (e) { console.error(`${name}: lỗi cú pháp/chạy, từ chối: ${e.message}`); failed = true; continue; }
    const cnt = { mid: 0, senior: 0, lead: 0 }, tagged = { mid: 0, senior: 0, lead: 0 };
    const sug = new Map();
    if (!summaryOnly) console.log(`\n# ${name} (${items.length} câu)`);
    items.forEach(z => {
      const r = suggest(z);
      sug.set(z.id, r.level);
      cnt[r.level]++;
      if (LEVELS.indexOf(z.level) >= 0) tagged[z.level]++;
      if (!summaryOnly) {
        console.log(`${String(z.id).padEnd(18)} ${r.level.padEnd(6)} score ${String(r.score).padStart(2)}  ${r.why.join(', ') || '-'}` +
          (z.level !== undefined ? `  [đang có: ${z.level}]` : ''));
      }
    });
    LEVELS.forEach(l => { total[l] += cnt[l]; });
    const pct = l => items.length ? Math.round(cnt[l] * 100 / items.length) : 0;
    const nTagged = tagged.mid + tagged.senior + tagged.lead;
    console.log(`${summaryOnly ? name.padEnd(28) : '= gợi ý'} mid ${cnt.mid} (${pct('mid')}%) · senior ${cnt.senior} (${pct('senior')}%) · lead ${cnt.lead} (${pct('lead')}%)` +
      ` · đã gắn level: ${nTagged}/${items.length}` + (nTagged ? ` (mid ${tagged.mid} · senior ${tagged.senior} · lead ${tagged.lead})` : ''));
    if (apply) {
      let res;
      try { res = applyLevels(text, items, z => sug.get(z.id)); }
      catch (e) { console.error(`${name}: từ chối --apply: ${e.message}`); process.exit(1); }
      // verify: same items, only `level` added, equal to the suggestion
      let back;
      try { back = loadFile(res.text, name); }
      catch (e) { console.error(`${name}: file sau khi sửa không chạy được, KHÔNG ghi: ${e.message}`); process.exit(1); }
      const bad = back.length !== items.length ? ['số câu khác'] : back.map((b, i) => {
        const a = items[i];
        const want = Object.assign({}, a, a.level === undefined ? { level: sug.get(a.id) } : {});
        return JSON.stringify(Object.keys(want).sort().map(k => [k, want[k]])) === JSON.stringify(Object.keys(b).sort().map(k => [k, b[k]])) ? null : a.id;
      }).filter(Boolean);
      if (bad.length) { console.error(`${name}: kiểm tra lại thất bại (${bad.slice(0, 5).join(', ')}), KHÔNG ghi`); process.exit(1); }
      if (res.added) fs.writeFileSync(file, res.text, 'utf8');
      console.log(`${name}: đã thêm level cho ${res.added} câu (câu đã có level giữ nguyên).`);
    }
  }
  if (files.length > 1) {
    const n = total.mid + total.senior + total.lead;
    console.log(`\nTổng: ${n} câu · mid ${total.mid} (${Math.round(total.mid * 100 / (n || 1))}%) · senior ${total.senior} (${Math.round(total.senior * 100 / (n || 1))}%) · lead ${total.lead} (${Math.round(total.lead * 100 / (n || 1))}%)`);
  }
  if (failed) process.exit(1);
}

module.exports = { suggest, applyLevels };
if (require.main === module) main();
