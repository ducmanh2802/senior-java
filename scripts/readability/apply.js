#!/usr/bin/env node
'use strict';
// Apply verified proposals of the readability pass to js/data. Idempotent (an edit already present is skipped).
//   node scripts/readability/apply.js --batches stems-03,dia-q-01 --target worktree          patch js/data in place
//   node scripts/readability/apply.js --batches stems-03,dia-q-01 --target head --outdir X   HEAD version + edits into X/<file>
// stems/ascii/lesson batches need out/<batch>.verdict.json (approve|fix rows); dia-* batches are applied when the
// diacritics-only check passes (strip(new) === strip(old)). Prints a JSON report.
const { fs, path, vm, cp, REPO, DATA, WORK, blocks, strip, markupProblems, readDiaDir, load } = require('./lib.js');
const SCRATCH = WORK;

const argv = process.argv.slice(2);
const opt = k => { const i = argv.indexOf('--' + k); return i === -1 ? null : argv[i + 1]; };
const batches = (opt('batches') || '').split(',').filter(Boolean);
const target = opt('target') || 'worktree';
const outdir = opt('outdir');
if (!batches.length || (target === 'head' && !outdir)) { console.error('usage: apply.js --batches a,b --target worktree|head [--outdir dir]'); process.exit(2); }

const { ART } = require('./lib.js');

// ---------- collect final edits ----------
const edits = [];
for (const b of batches) {
  const pf = path.join(SCRATCH, 'out', b + '.json'), vf = path.join(SCRATCH, 'out', b + '.verdict.json');
  if (/^dia-/.test(b)) {   // diacritics-only: no LLM verdict needed, the strip check below is exact
    const dir = path.join(SCRATCH, 'out', b);
    if (!fs.existsSync(pf) && !fs.existsSync(dir)) { console.error('missing ' + dir); continue; }
    for (const p of (fs.existsSync(dir) ? readDiaDir(dir, load().all) : JSON.parse(fs.readFileSync(pf, 'utf8')))) edits.push({ batch: b, id: p.id, field: p.field, op: 'set', value: p.value, diaOnly: true });
    continue;
  }
  if (!fs.existsSync(pf) || !fs.existsSync(vf)) { console.error('missing ' + (fs.existsSync(pf) ? vf : pf)); continue; }
  const props = new Map(JSON.parse(fs.readFileSync(pf, 'utf8')).map(p => [p.id, p]));
  for (const v of JSON.parse(fs.readFileSync(vf, 'utf8'))) {
    if (v.verdict !== 'approve' && v.verdict !== 'fix') continue;
    const p = props.get(v.id); if (!p) continue;
    if ('q_new' in p) edits.push({ batch: b, id: p.id, field: 'q', op: 'set', value: v.verdict === 'fix' && v.q_final ? v.q_final : p.q_new });
    else edits.push({ batch: b, id: p.id, field: p.field, op: p.op, block: p.block,
      old: v.verdict === 'fix' && v.old_final ? v.old_final : p.old,
      value: v.verdict === 'fix' && v.new_final ? v.new_final : p.new });
  }
}

// ---------- locate objects/fields in source ----------
const dataFiles = fs.readdirSync(DATA).filter(f => f.endsWith('.js') && !/index/.test(f));
function readSource(f) {
  if (target === 'head') return cp.execSync('git -C "' + REPO + '" show HEAD:js/data/' + f, { maxBuffer: 1 << 28 }).toString('utf8');
  return fs.readFileSync(path.join(DATA, f), 'utf8');
}
const sources = new Map();
function src(f) { if (!sources.has(f)) sources.set(f, readSource(f)); return sources.get(f); }
const wtCache = new Map();
const wt = f => { if (!wtCache.has(f)) wtCache.set(f, fs.readFileSync(path.join(DATA, f), 'utf8')); return wtCache.get(f); };
const fileOf = new Map();
// ids are written id: 'x' almost everywhere, a few files use id: "x" (7 stems rows were skipped, 2026-12-12)
const idNeedles = id => ["id: '" + id + "'", 'id: "' + id + '"', '"id": "' + id + '"'];
function findFile(id) {
  if (fileOf.has(id)) return fileOf.get(id);
  const hits = dataFiles.filter(f => idNeedles(id).some(n => wt(f).includes(n)));   // lookup on the worktree copy (fast); ids never move between files
  fileOf.set(id, hits.length === 1 ? hits[0] : null);
  return fileOf.get(id);
}
function scanLiteral(s, i) {             // s[i] is ' " or `; returns index after the closing quote
  const qch = s[i]; let j = i + 1;
  while (j < s.length) { const c = s[j]; if (c === '\\') { j += 2; continue; } if (c === qch) return j + 1; j++; }
  throw new Error('literal chưa đóng');
}
function locate(text, id, field) {
  const needle = idNeedles(id).find(n => text.includes(n)) || '';
  const at = needle ? text.indexOf(needle) : -1;
  if (at === -1 || text.indexOf(needle, at + 1) !== -1) throw new Error('id không duy nhất trong file');
  // walk the object's top-level properties from the id on, skipping literals, comments and nested values
  let i = at, depth = 0, key = null;
  while (i < text.length) {
    const c = text[i];
    if (c === '"' || c === "'" || c === '`') {
      const j = scanLiteral(text, i);
      if (depth === 0 && key === field) return { start: i, end: j, quote: c };
      let k = j; while (k < text.length && /[ \t]/.test(text[k])) k++;
      if (depth === 0 && c !== '`' && text[k] === ':') { key = text.slice(i + 1, j - 1); i = k + 1; continue; }   // JSON-style "key":
      key = null; i = j; continue;
    }
    if (c === '/' && text[i + 1] === '/') { i = text.indexOf('\n', i); if (i === -1) break; continue; }
    if (c === '/' && text[i + 1] === '*') { i = text.indexOf('*/', i) + 2; continue; }
    if (c === '{' || c === '[' || c === '(') { depth++; key = null; i++; continue; }
    if (c === '}' || c === ']' || c === ')') { depth--; if (depth < 0) break; i++; continue; }
    if (depth === 0 && /[A-Za-z_]/.test(c)) {
      let j = i; while (j < text.length && /[A-Za-z0-9_]/.test(text[j])) j++;
      let k = j; while (k < text.length && /[ \t]/.test(text[k])) k++;
      if (text[k] === ':') { key = text.slice(i, j); i = k + 1; continue; }
      key = null; i = j; continue;
    }
    i++;
  }
  throw new Error('không thấy field ' + field);
}
const evalLit = lit => new Function('return ' + lit)();
const toTpl = s => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
function serialize(value, quote) {
  if (quote === '`') return '`' + toTpl(value) + '`';
  const esc = value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').split(quote).join('\\' + quote);
  return quote + esc + quote;
}

// ---------- apply ----------
const report = {};
const R = f => (report[f] = report[f] || { applied: 0, already: 0, failed: [] });
for (const e of edits) {
  const f = findFile(e.id);
  if (!f) { R('(unknown)').failed.push(e.id + ': không tìm thấy file (hoặc id trùng)'); continue; }
  try {
    let text = src(f);
    const loc = locate(text, e.id, e.field);
    const lit = text.slice(loc.start, loc.end);
    const cur = evalLit(lit);
    let want;
    if (e.op === 'set') {
      if (cur === e.value) { R(f).already++; continue; }
      if (e.diaOnly && strip(cur) !== strip(e.value)) throw new Error('không chỉ thêm dấu (strip khác bản hiện tại)');
      if (e.diaOnly) { const before = new Set(markupProblems(cur)); const bad = markupProblems(e.value).filter(m => !before.has(m)); if (bad.length) throw new Error('markup: ' + bad[0]); }
      want = e.value;
    } else if (e.op === 'replace_block') {
      if (cur.includes(e.value.trim())) { R(f).already++; continue; }
      const b = blocks(cur)[(e.block | 0) - 1];
      if (!b || /^(flow|seq|java|sql|yaml|json|bash|kotlin|xml)$/.test(b.lang) || b.text.split('\n').filter(l => ART.test(l)).length < 2) throw new Error('block ' + e.block + ' không còn là sơ đồ ASCII');
      want = cur.slice(0, b.start) + e.value.trim() + cur.slice(b.end);
    } else if (e.op === 'insert_after' || e.op === 'replace') {
      if (cur.includes(e.value.trim())) { R(f).already++; continue; }
      const n = cur.split(e.old).length - 1;
      if (n !== 1) throw new Error('old xuất hiện ' + n + ' lần');
      if (e.op === 'replace') want = cur.replace(e.old, () => e.value);
      else {
        const i = cur.indexOf(e.old), lineEnd = cur.indexOf('\n', i + e.old.length);
        const before = lineEnd === -1 ? cur : cur.slice(0, lineEnd), after = lineEnd === -1 ? '' : cur.slice(lineEnd);
        want = before + '\n\n' + e.value.trim() + '\n' + (after ? after.replace(/^\n+/, '\n') : '');
      }
    } else throw new Error('op lạ ' + e.op);
    // minimal-diff splice for template literals, full re-serialization otherwise
    let newLit = null;
    if (loc.quote === '`' && e.op !== 'set') {
      // find the changed region at runtime level and map it to source via toTpl (valid when that region had no exotic escapes)
      let p = 0; while (p < cur.length && p < want.length && cur[p] === want[p]) p++;
      let s1 = cur.length, s2 = want.length; while (s1 > p && s2 > p && cur[s1 - 1] === want[s2 - 1]) { s1--; s2--; }
      const srcPrefix = toTpl(cur.slice(0, p)), srcSuffix = toTpl(cur.slice(s1));
      const body = lit.slice(1, -1);
      if (body.startsWith(srcPrefix) && body.endsWith(srcSuffix) && srcPrefix.length + srcSuffix.length <= body.length)
        newLit = '`' + srcPrefix + toTpl(want.slice(p, s2)) + body.slice(body.length - srcSuffix.length) + '`';
    }
    if (!newLit) newLit = serialize(want, loc.quote === '`' && e.op === 'set' ? '`' : loc.quote);
    if (evalLit(newLit) !== want) throw new Error('kiểm tra literal mới thất bại');
    text = text.slice(0, loc.start) + newLit + text.slice(loc.end);
    sources.set(f, text);
    R(f).applied++;
  } catch (err) { R(f).failed.push(e.id + ': ' + err.message); }
}

// ---------- write + syntax-check ----------
for (const f of Object.keys(report)) {
  if (f === '(unknown)' || !report[f].applied) continue;
  const text = sources.get(f);
  try { vm.runInNewContext(text, { window: {} }, { filename: f }); }
  catch (e) {
    // a running agent's WIP may already be broken: our literal-level edits are still safe to write then
    let origBroken = false; try { vm.runInNewContext(readSource(f), { window: {} }); } catch (e2) { origBroken = true; }
    if (!origBroken) { report[f].failed.push('FILE SYNTAX: ' + e.message); continue; }
    report[f].note = 'file đã lỗi cú pháp từ trước (WIP của agent khác): vẫn ghi edit';
  }
  const dest = target === 'head' ? path.join(outdir, f) : path.join(DATA, f);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, text);
  report[f].written = dest;
}
console.log(JSON.stringify({ edits: edits.length, files: report }, null, 1));
// worktree apply is the last step (after the HEAD commit): mark each batch so its task is never re-run
// (agent-cli.sh closes a task whose out/<batch>.json has a .applied marker; check.js refuses it).
if (target === 'worktree') for (const b of batches) {
  fs.writeFileSync(path.join(SCRATCH, 'out', b + '.applied'), JSON.stringify({ at: new Date().toISOString(), edits: edits.filter(e => e.batch === b).length }) + '\n');
}
