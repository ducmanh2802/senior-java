#!/usr/bin/env node
'use strict';
// Build the work-list of the readability pass into logs/readability/in/ (refuses to overwrite: --force).
//   stems-NN.json      40 hard-to-read question stems (long, or several asks)
//   ascii-NN.json      12 answers that still draw a diagram with ASCII art
//   lesson-NN.json      8 lessons without any ~~~flow/~~~seq diagram (foundations first)
//   dia-<kind>-NN.json  items whose Vietnamese text has no diacritics (whole fields, ~18k chars per batch)
const { load, fs, path, WORK, summary, NODIA, ART } = require('./lib.js');
const IN = path.join(WORK, 'in');
fs.mkdirSync(IN, { recursive: true });
fs.mkdirSync(path.join(WORK, 'out'), { recursive: true });
if (fs.readdirSync(IN).length && !process.argv.includes('--force')) { console.error(IN + ' không rỗng (dùng --force để tạo lại: tên lô sẽ đổi!)'); process.exit(1); }
for (const f of fs.readdirSync(IN)) fs.unlinkSync(path.join(IN, f));
const { Q, L, Z, B, G } = load();
const hasDiagram = s => /^~~~(flow|seq)/m.test(s || '');
const qmarks = s => (s.match(/\?/g) || []).length;
const nodia = s => (String(s || '').match(NODIA) || []).length;

const stems = Q.filter(q => q.topic !== 'english' && q.lang !== 'en')
  .filter(q => q.q.length >= 250 || qmarks(q.q) >= 3 || (qmarks(q.q) >= 2 && q.q.length >= 180))
  .map(q => ({ kind: 'q', id: q.id, topic: q.topic, level: q.level, score: q.q.length + 60 * Math.max(0, qmarks(q.q) - 1) }))
  .sort((a, b) => b.score - a.score);

const ascii = [];
for (const q of Q) {
  if (q.lang === 'en' || hasDiagram(q.a)) continue;
  let n = 0;
  for (const m of (q.a || '').matchAll(/^~~~(\w*)[^\n]*\n([\s\S]*?)^~~~/gm)) {
    if (/^(java|sql|yaml|json|bash|flow|seq|kotlin|xml|python|ts|js)$/.test(m[1])) continue;
    if (m[2].split('\n').filter(l => ART.test(l)).length >= 2) n++;
  }
  if (n) ascii.push({ kind: 'q', id: q.id, topic: q.topic, level: q.level, blocks: n });
}

const ORDER = ['core', 'collections', 'modern', 'concurrency', 'jvm', 'spring', 'jpa', 'db', 'sql', 'api', 'testing', 'security', 'microservices', 'design', 'architecture', 'devops', 'osnet', 'aws', 'banking', 'ai', 'claude', 'autotest', 'frontend'];
const rank = t => { const i = ORDER.indexOf(t); return i === -1 ? 99 : i; };
const lessons = L.filter(l => !hasDiagram(l.body))
  .sort((a, b) => rank(a.track) - rank(b.track) || (a.order || 0) - (b.order || 0))
  .map(l => ({ kind: 'lesson', id: l.id, track: l.track, level: l.level, title: l.title }));

// diacritics: top-level string fields with >= 3 unaccented common words, items with >= 8 in total
const DIA_FIELDS = { q: ['q', 'a'], lesson: ['title', 'body'], quiz: ['q', 'explain'], lab: ['title', 'scenario', 'answer'], bug: ['title', 'story', 'rootCause', 'fix'] };
const dia = { q: [], lesson: [], quiz: [], lab: [], bug: [] };
const scan = (kind, arr) => arr.forEach(o => {
  const fields = DIA_FIELDS[kind].filter(f => typeof o[f] === 'string' && nodia(o[f]) >= 3);
  const total = DIA_FIELDS[kind].reduce((n, f) => n + nodia(o[f]), 0);
  if (fields.length && total >= 8) dia[kind].push({ kind: 'dia', id: o.id, fields, chars: fields.reduce((n, f) => n + o[f].length, 0) });
});
scan('q', Q); scan('lesson', L); scan('quiz', Z); scan('lab', B); scan('bug', G);

function write(prefix, items, size) {
  const files = [];
  for (let i = 0, n = 1; i < items.length; i += size, n++) {
    const f = prefix + '-' + String(n).padStart(2, '0') + '.json';
    fs.writeFileSync(path.join(IN, f), JSON.stringify(items.slice(i, i + size), null, 1));
    files.push(f);
  }
  return files;
}
function writeByChars(prefix, items, budget) {   // pack whole items until ~budget chars of field text
  const files = []; let cur = [], chars = 0, n = 1;
  const flush = () => { if (!cur.length) return; const f = prefix + '-' + String(n++).padStart(2, '0') + '.json'; fs.writeFileSync(path.join(IN, f), JSON.stringify(cur, null, 1)); files.push(f); cur = []; chars = 0; };
  for (const it of items) { if (cur.length && chars + it.chars > budget) flush(); cur.push(it); chars += it.chars; }
  flush();
  return files;
}
const out = {
  stems: write('stems', stems, 40), ascii: write('ascii', ascii, 12), lesson: write('lesson', lessons, 8),
  dia: [].concat(...Object.keys(dia).map(k => writeByChars('dia-' + k, dia[k], 18000))),
  counts: { stems: stems.length, ascii: ascii.length, lessons: lessons.length, dia: Object.fromEntries(Object.entries(dia).map(([k, v]) => [k, v.length])) },
};
fs.writeFileSync(path.join(IN, '_index.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.counts), 'batches: stems', out.stems.length, 'ascii', out.ascii.length, 'lesson', out.lesson.length, 'dia', out.dia.length);
