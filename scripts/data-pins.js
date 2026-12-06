#!/usr/bin/env node
/*
 * Per-file CDN pins for the heavy data files (docs/PERFORMANCE.md, "Ghim URL theo file").
 * The deployed app loads js/data/* from jsDelivr pinned to a commit. With one DATA_SHA for every file, each push
 * changes every URL, so returning visitors re-download files that did not change. Here each js/data file of at least
 * MIN_BYTES is pinned to the commit that last changed it (as of <sha>); smaller files stay on DATA_SHA.
 *   node scripts/data-pins.js <sha>           # print "path commit" lines (scripts/warm-cdn.sh warms these URLs)
 *   node scripts/data-pins.js <sha> --write   # rewrite the DATA_PINS block of js/core/data-base.js (stamp-data-sha.sh)
 */
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BASE = path.join(ROOT, 'js/core/data-base.js');
const MIN_BYTES = 50 * 1024;
const git = args => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });

function pins(sha) {
  const want = new Map();   // path → commit (null until found)
  for (const line of git(['ls-tree', '-r', '-l', sha, '--', 'js/data']).split('\n')) {
    const m = /^\d+ blob [0-9a-f]+\s+(\d+)\t(.+\.js)$/.exec(line);
    if (m && Number(m[1]) >= MIN_BYTES) want.set(m[2], null);
  }
  // newest first: the first commit that lists a path is the one that last changed it. --first-parent also
  // attributes a change brought in by a merge to the merge commit itself (content at that commit is current).
  let commit = null;
  for (const line of git(['log', '--first-parent', '--format=@%H', '--name-only', sha, '--', 'js/data']).split('\n')) {
    if (line.startsWith('@')) commit = line.slice(1);
    else if (want.get(line) === null) want.set(line, commit);
  }
  return [...want].filter(([, c]) => c).sort(([a], [b]) => (a < b ? -1 : 1));
}

function main() {
  const sha = process.argv[2];
  if (sha === '--clear') { write([]); return; }
  if (!/^[0-9a-f]{40}$/.test(sha || '')) { console.error('usage: node scripts/data-pins.js <40-char sha> [--write]'); process.exit(2); }
  const list = pins(sha);
  if (!process.argv.includes('--write')) { list.forEach(([p, c]) => console.log(p + ' ' + c)); return; }
  write(list);
  console.log('data-pins: ' + list.length + ' files pinned (as of ' + sha.slice(0, 8) + ')');
}

function write(list) {
  const src = fs.readFileSync(BASE, 'utf8');
  const nl = src.includes('\r\n') ? '\r\n' : '\n';
  const body = list.map(([p, c]) => '    \'' + p.replace(/^js\//, '') + '\': \'' + c + '\',').join(nl);
  const re = /(\/\/ BEGIN DATA_PINS[^\n]*\n[\s\S]*?window\.DATA_PINS = \{)[\s\S]*?(\};\s*\r?\n\s*\/\/ END DATA_PINS)/;
  if (!re.test(src)) { console.error('data-pins: no DATA_PINS block in js/core/data-base.js'); process.exit(1); }
  const out = src.replace(re, (all, head, tail) => head + (body ? nl + body + nl + '  ' : '') + tail);
  if (out !== src) fs.writeFileSync(BASE, out);
}

main();
