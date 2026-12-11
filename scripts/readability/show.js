#!/usr/bin/env node
'use strict';
// Print content for a readability batch (plain text, so markup line breaks can be copied exactly).
//   node scripts/readability/show.js batch logs/readability/in/lesson-03.json   every item in full
//   node scripts/readability/show.js brief logs/readability/in/stems-04.json    stems: stem + Tóm tắt + headings
//                                                                              ascii: each ASCII block with context
//   node scripts/readability/show.js q core-001 [id...]     question in full
//   node scripts/readability/show.js lesson lesson-core-001 lesson in full
//   node scripts/readability/show.js item <id> [field]      any item (question, lesson, quiz, lab, bug), one field
//   node scripts/readability/show.js dump logs/readability/in/dia-q-03.json  write each field to edit into
//                                    logs/readability/out/dia-q-03/<id>__<field>.txt (existing files are kept)
const { load, fs, path, WORK, blocks, summary, ART } = require('./lib.js');
const [mode, ...rest] = process.argv.slice(2);
const { all } = load();
const get = id => all.get(id);

function printFields(id, o) {
  console.log('==================== ' + id + ' ====================');
  const bl = blocks(o.a || o.body || '');
  if (bl.length) console.log('blocks (số dùng cho op replace_block): ' + bl.map(b => '[block ' + b.index + ' ~~~' + b.lang + ', ' + b.text.split('\n').length + ' dòng]').join(' '));
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'string' && v.includes('\n')) console.log('--- ' + k + ' ---\n' + v + '\n--- end ' + k + ' ---');
    else console.log(k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
  }
}
function full(id) {
  const it = get(id); if (!it) { console.log('== ' + id + ': không tìm thấy'); return; }
  const o = it.obj;
  if (it.kind === 'lesson') printFields(id, { track: o.track, level: o.level, title: o.title, goals: o.goals, body: o.body });
  else if (it.kind === 'q') printFields(id, { topic: o.topic, level: o.level, q: o.q, a: o.a, follow: o.follow || [] });
  else printFields(id, o);
}
function brief(item) {
  const it = get(item.id); if (!it) { console.log('== ' + item.id + ': không tìm thấy'); return; }
  const o = it.obj;
  console.log('==================== ' + item.id + ' (' + (o.level || '') + ', ' + (o.topic || o.track || '') + ') ====================');
  if (it.kind === 'lesson') { full(item.id); return; }
  console.log('q: ' + o.q);
  console.log('Tóm tắt đáp án: ' + summary(o.a));
  if (item.blocks) {   // ascii batch: show each ASCII-art block with its surroundings
    for (const b of blocks(o.a)) {
      if (/^(flow|seq|java|sql|yaml|json|bash|kotlin|xml|python|ts|js)$/.test(b.lang)) continue;
      if (b.text.split('\n').filter(l => ART.test(l)).length < 2) continue;
      console.log('--- [block ' + b.index + '] ngữ cảnh trước ---\n…' + o.a.slice(Math.max(0, b.start - 700), b.start));
      console.log('--- [block ' + b.index + '] ---\n' + b.text);
      console.log('--- [block ' + b.index + '] ngữ cảnh sau ---\n' + o.a.slice(b.end, b.end + 400) + '…\n--- end ---');
    }
  } else {
    console.log('Các mục trong đáp án: ' + ((o.a || '').match(/^### .*/gm) || []).map(h => h.slice(4)).join(' | '));
    if (o.follow && o.follow.length) console.log('follow: ' + o.follow.join(' | '));
  }
}

if (mode === 'batch' || mode === 'brief') {
  const items = JSON.parse(fs.readFileSync(rest[0], 'utf8'));
  for (const it of items) {
    if (mode === 'brief') brief(it);
    else if (it.fields) { const o = (get(it.id) || {}).obj || {}; for (const f of it.fields) printFields(it.id + ' · field ' + f, { [f]: o[f] }); }
    else full(it.id);
  }
} else if (mode === 'dump') {
  const items = JSON.parse(fs.readFileSync(rest[0], 'utf8'));
  const dir = path.join(WORK, 'out', path.basename(rest[0], '.json'));
  fs.mkdirSync(dir, { recursive: true });
  let n = 0, kept = 0;
  for (const it of items) for (const f of it.fields || []) {
    const o = (get(it.id) || {}).obj; if (!o || typeof o[f] !== 'string') continue;
    const p = path.join(dir, it.id + '__' + f + '.txt');
    if (fs.existsSync(p)) { kept++; continue; }
    fs.writeFileSync(p, o[f]); n++;
  }
  console.log('Đã ghi ' + n + ' file vào ' + dir + (kept ? ' (giữ nguyên ' + kept + ' file đã có)' : '') + '. Sửa từng file: chỉ THÊM DẤU, rồi chạy check.js ' + dir);
} else if (mode === 'q' || mode === 'lesson') rest.forEach(full);
else if (mode === 'item') { const o = (get(rest[0]) || {}).obj; if (!o) console.log('không tìm thấy'); else if (rest[1]) printFields(rest[0], { [rest[1]]: o[rest[1]] }); else printFields(rest[0], o); }
else { console.error('usage: show.js batch|brief <file.json> | q <id..> | lesson <id> | item <id> [field]'); process.exit(2); }
