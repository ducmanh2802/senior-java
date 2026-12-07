#!/usr/bin/env node
/*
 * Generates js/data/search-index.js (window.SEARCH_INDEX): the compact index behind the global search (Ctrl+K,
 * js/core/search.js + search-ui.js). Titles and question text only, never answers/bodies, so the whole site fits
 * in one small file (~200 KB brotli) that loads on the first open of the search box (data group 'search').
 *
 *   node scripts/build-search-index.js               write the file from the working tree (run after adding content)
 *   node scripts/build-search-index.js --check       exit 1 if the checked-in file is stale (validate.js only warns)
 *   node scripts/build-search-index.js --rev HEAD    build from the data COMMITTED at a revision instead of the working
 *                                                    tree (scripts/stamp-data-sha.sh: never index half-written files)
 *   --quiet                                          one-line output
 *
 * Output is deterministic (manifest load order, no timestamps), one row per line so diffs stay small.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'js', 'data');
const OUT_NAME = 'search-index.js';
const OUT = path.join(DATA, OUT_NAME);
const CMD = 'node scripts/build-search-index.js';
// groups whose globals the index reads (QUESTIONS, LESSONS, LABS, ALGOS, BUGS, SD_PROBLEMS, SDLC, PROJECTS, GLOSSARY, COMPANIES)
const SOURCE_GROUPS = ['questions', 'lessons', 'labs', 'algos', 'bugs', 'sd', 'sdlc', 'projects', 'glossary', 'companies'];

const Q_TEXT_MAX = 130;   // question text is cut at a word boundary: enough to recognise it and match its key terms
const Q_TAGS_MAX = 3;     // extra keywords per question (tags not already in its text): "keyset", "ReentrantLock"…
const T_TAGS_MAX = 2;     // same for lessons / labs / algos / bugs (their titles are already descriptive)
const STOP_TAGS = new Set(['core', 'mid', 'senior', 'lead', 'star', 'ai-proof']);   // meta tags, not search terms
const LEVEL = { mid: 0, senior: 1, lead: 2 };
const DIFF = { easy: 0, medium: 1, hard: 2 };

const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/** Markup → plain text: code blocks dropped, {{code}} / **bold** / ### / > / [text](url) unwrapped, one line. */
function plain(s) {
  return String(s || '')
    .replace(/~~~[\s\S]*?(~~~|$)/g, ' ')
    .replace(/\{\{([\s\S]*?)\}\}/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/\[([^\]]+)\]\(https?:\/\/[^\s)]+\)/g, '$1')
    .replace(/^\s*(#{1,6}|>|-|\d+\.)\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Cut at a word boundary (≥ 60% of max), drop trailing punctuation, add an ellipsis. */
function cut(s, max) {
  if (s.length <= max) return s;
  const sp = s.lastIndexOf(' ', max);
  const head = sp >= max * 0.6 ? s.slice(0, sp) : Array.from(s.slice(0, max + 1)).slice(0, max).join('');
  return head.replace(/[\s,.;:(\-–—/]+$/, '') + '…';
}

/** Tags worth adding as search keywords: not meta, not the group key, not already in the visible text. */
function extraTags(tags, text, skip, max) {
  const seen = fold(text);
  const out = [];
  (Array.isArray(tags) ? tags : []).forEach(t => {
    const s = String(t || '').trim();
    const f = fold(s);
    if (!s || STOP_TAGS.has(f) || f === skip || seen.includes(f) || out.length >= max) return;
    out.push(s);
  });
  return out.join(', ');
}

/** 'core-007' with prefix 'core-' → 7 (the runtime pads it back to 3 digits); anything irregular stays a string. */
function compactId(prefix, id) {
  const rest = id.startsWith(prefix) ? id.slice(prefix.length) : '';
  return /^\d{3,}$/.test(rest) && String(Number(rest)).padStart(3, '0') === rest ? Number(rest) : id;
}

const code = (map, v) => (v in map ? map[v] : String(v || ''));
/** Drop trailing empty/zero fields so most rows stay short (the runtime treats missing as ''/0). */
function row(cells) {
  let n = cells.length;
  while (n > 1 && (cells[n - 1] === '' || cells[n - 1] === 0 || cells[n - 1] == null)) n--;
  return cells.slice(0, n);
}
const list = x => (Array.isArray(x) ? x : []).filter(i => i && typeof i.id === 'string');
/** Group rows by key, keeping first-seen key order (= manifest load order). */
function groupBy(items, key, toRow) {
  const out = {};
  items.forEach(it => { const k = key(it); (out[k] = out[k] || []).push(toRow(it)); });
  return out;
}

/** Build the index object from loaded globals (validate.js passes its sandbox window). */
function buildIndex(w) {
  return {
    // q[topic]: [num|id, level, text, tags, flags]   flags: 1 = core set, 2 = English question (lang 'en')
    q: groupBy(list(w.QUESTIONS), q => q.topic, q => {
      const text = cut(plain(q.q), Q_TEXT_MAX);
      const flags = (Array.isArray(q.tags) && q.tags.includes('core') ? 1 : 0) | (q.lang === 'en' ? 2 : 0);
      return row([compactId(q.topic + '-', q.id), code(LEVEL, q.level), text, extraTags(q.tags, text, q.topic, Q_TAGS_MAX), flags]);
    }),
    // lesson[track]: [num|id, level, title, tags]           id = 'lesson-<track>-NNN'
    lesson: groupBy(list(w.LESSONS), l => l.track, l => {
      const title = plain(l.title);
      return row([compactId('lesson-' + l.track + '-', l.id), code(LEVEL, l.level), title, extraTags(l.tags, title, l.track, T_TAGS_MAX)]);
    }),
    // lab[category]: [num|id, level, title, tags]           id = 'lab-<category>-NNN'
    lab: groupBy(list(w.LABS), l => l.category, l => {
      const title = plain(l.title);
      return row([compactId('lab-' + l.category + '-', l.id), code(LEVEL, l.level), title, extraTags(l.tags, title, l.category, T_TAGS_MAX)]);
    }),
    // algo: [num|id, difficulty (0 easy, 1 medium, 2 hard), pattern, title, tags]
    algo: list(w.ALGOS).map(a => {
      const title = plain(a.title);
      return row([compactId('algo-', a.id), code(DIFF, a.difficulty), plain(a.pattern), title, extraTags(a.tags, title + ' ' + a.pattern, '', T_TAGS_MAX)]);
    }),
    // bug: [num|id, level, severity, title, domain, tags]
    bug: list(w.BUGS).map(b => {
      const title = plain(b.title);
      return row([compactId('bug-', b.id), code(LEVEL, b.level), String(b.severity || ''), title, plain(b.domain), extraTags(b.tags, title + ' ' + b.domain, '', T_TAGS_MAX)]);
    }),
    // sd: [num|id, level, kind ('bank' | 'bigtech' | 'enterprise'), title]
    sd: list(w.SD_PROBLEMS).map(p => row([compactId('sd-', p.id), code(LEVEL, p.level), String(p.kind || ''), plain(p.title)])),
    // sdlc: [num|id, level, title, domain]
    sdlc: list(w.SDLC).map(p => row([compactId('sdlc-', p.id), code(LEVEL, p.level), plain(p.title), plain(p.domain)])),
    // project: [id, level, title, skills]
    project: list(w.PROJECTS).map(p => row([p.id, code(LEVEL, p.level), plain(p.title), (p.skills || []).slice(0, 6).join(', ')])),
    // glossary: [id, term, aliases, short definition]
    glossary: list(w.GLOSSARY).map(g => row([g.id, plain(g.term || g.id), (g.aliases || []).filter(a => fold(a) !== fold(g.term)).join(', '), plain(g.short)])),
    // company: [id, name, type, icon]
    company: list(w.COMPANIES).map(c => row([c.id, plain(c.name), String(c.type || ''), String(c.icon || '')])),
  };
}

/** Build the file text (deterministic). */
function build(w) {
  const idx = buildIndex(w);
  const J = x => JSON.stringify(x);
  const lines = ['/*',
    ' * GENERATED — do not edit. Built by ' + CMD + ' (scripts/stamp-data-sha.sh refreshes it before each push;',
    ' * node scripts/validate.js warns when it is stale). Global search index (Ctrl+K, js/core/search-ui.js): titles and',
    ' * question text only, no answers. level: 0 mid, 1 senior, 2 lead. A numeric id n means <prefix> + n padded to 3',
    ' * digits (q: "<topic>-", lesson: "lesson-<track>-", lab: "lab-<category>-", algo/bug/sd/sdlc: "<kind>-").',
    ' * q[topic]: [id, level, text, tags, flags (1 core, 2 English)]  lesson[track] / lab[category]: [id, level, title, tags]',
    ' * algo: [id, difficulty 0-2, pattern, title, tags]  bug: [id, level, severity, title, domain, tags]',
    ' * sd: [id, level, kind, title]  sdlc: [id, level, title, domain]  project: [id, level, title, skills]',
    ' * glossary: [id, term, aliases, short]  company: [id, name, type, icon]. Missing trailing cells = "" / 0.',
    ' */',
    'window.SEARCH_INDEX = {',
    '  v: 1,'];
  const keys = Object.keys(idx);
  keys.forEach((k, i) => {
    const end = i < keys.length - 1 ? ',' : '';
    const v = idx[k];
    if (Array.isArray(v)) {
      lines.push('  ' + k + ': [');
      v.forEach(r => lines.push('    ' + J(r) + ','));
      lines.push('  ]' + end);
    } else {
      lines.push('  ' + k + ': {');
      Object.keys(v).forEach(g => {
        lines.push('    ' + J(g) + ': [');
        v[g].forEach(r => lines.push('      ' + J(r) + ','));
        lines.push('    ],');
      });
      lines.push('  }' + end);
    }
  });
  lines.push('};', '');
  return lines.join('\n');
}

/** Rows per kind (for the size report). */
function counts(w) {
  const idx = buildIndex(w);
  const out = {};
  Object.keys(idx).forEach(k => {
    const v = idx[k];
    out[k] = Array.isArray(v) ? v.length : Object.keys(v).reduce((n, g) => n + v[g].length, 0);
  });
  return out;
}

/** Run the source groups' files (manifest order) in a fresh sandbox; read(rel) returns a file's text. */
function loadWith(read, manifest) {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  const seen = new Set();
  for (const g of SOURCE_GROUPS) for (const f of manifest.groups[g] || []) {
    if (seen.has(f)) continue;
    seen.add(f);
    const src = read('js/data/' + f);
    if (src == null) throw new Error('missing js/data/' + f);
    vm.runInContext(src, sandbox, { filename: f });
  }
  return sandbox.window;
}

/** Working-tree data. */
function loadSources() {
  const M = require(path.join(ROOT, 'js', 'core', 'data-manifest.js'));
  return loadWith(rel => { try { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch (e) { return null; } }, M);
}

/** Data as committed at `rev` (manifest included), read in one `git cat-file --batch` call per step. */
function loadSourcesAt(rev) {
  if (!/^[\w./@^~-]+$/.test(rev)) throw new Error('bad revision: ' + rev);
  const cat = rels => {
    const out = execFileSync('git', ['cat-file', '--batch'], {
      cwd: ROOT, input: rels.map(r => rev + ':' + r).join('\n') + '\n', maxBuffer: 1024 * 1024 * 1024,
    });
    const res = {};
    let pos = 0;
    for (const r of rels) {
      const nl = out.indexOf(10, pos);
      const head = out.toString('utf8', pos, nl).split(' ');
      pos = nl + 1;
      if (head[1] !== 'blob') { res[r] = null; continue; }   // "<object> missing"
      const size = Number(head[2]);
      res[r] = out.toString('utf8', pos, pos + size);
      pos += size + 1;
    }
    return res;
  };
  const mf = cat(['js/core/data-manifest.js'])['js/core/data-manifest.js'];
  if (mf == null) throw new Error('js/core/data-manifest.js not found at ' + rev);
  const box = { window: {} };
  vm.createContext(box);
  vm.runInContext(mf, box, { filename: 'data-manifest.js' });
  const M = box.window.DATA_MANIFEST;
  const rels = [];
  for (const g of SOURCE_GROUPS) for (const f of M.groups[g] || []) if (rels.indexOf('js/data/' + f) < 0) rels.push('js/data/' + f);
  const files = cat(rels);
  return loadWith(rel => files[rel], M);
}

const current = () => { try { return fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'); } catch (e) { return null; } };

module.exports = { build, buildIndex, loadSources, loadSourcesAt, current, fold, plain, OUT_NAME, CMD, SOURCE_GROUPS };

if (require.main === module) {
  const argv = process.argv.slice(2);
  const quiet = argv.includes('--quiet');
  const r = argv.indexOf('--rev');
  const rev = r >= 0 ? argv[r + 1] : null;
  if (r >= 0 && !rev) { console.error('usage: ' + CMD + ' [--check] [--rev <commit>] [--quiet]'); process.exit(2); }
  const w = rev ? loadSourcesAt(rev) : loadSources();
  const text = build(w);
  const raw = Buffer.byteLength(text);
  const kb = n => (n / 1024).toFixed(1) + ' KB';
  if (argv.includes('--check')) {
    if (current() !== text) { console.error(OUT_NAME + ' đã cũ (stale). Chạy: ' + CMD); process.exit(1); }
    console.log(OUT_NAME + ' OK (' + kb(raw) + ').');
    process.exit(0);
  }
  const changed = current() !== text;
  if (changed) {
    const tmp = OUT + '.tmp';
    try { fs.writeFileSync(tmp, text); fs.renameSync(tmp, OUT); }
    catch (e) { try { fs.unlinkSync(tmp); } catch (e2) { /* not created */ } fs.writeFileSync(OUT, text); }
  }
  const verb = changed ? 'Đã ghi' : 'Không đổi';
  if (quiet) { console.log(verb + ' js/data/' + OUT_NAME + ' (' + kb(raw) + ')' + (rev ? ' từ ' + rev : '') + '.'); process.exit(0); }
  const br = zlib.brotliCompressSync(Buffer.from(text), {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw },
  }).length;
  const c = counts(w);
  console.log(verb + ' js/data/' + OUT_NAME + (rev ? ' (dữ liệu tại ' + rev + ')' : '') + ': ' + kb(raw) + ' raw, ' + kb(br) + ' brotli (q11).');
  console.log('  ' + Object.keys(c).map(k => k + ' ' + c[k]).join(', ') + ' — tổng ' + Object.values(c).reduce((a, b) => a + b, 0) + ' mục.');
}
