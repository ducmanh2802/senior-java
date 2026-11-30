#!/usr/bin/env node
/*
 * Check the curated media on every learning-path stage (js/data/path.js: window.PATH + window.PATH_PLATFORM).
 *   - videos: 2–4 per stage, url 'https://www.youtube.com/watch?v=<11 chars>' (optional '&t=Ns'),
 *     id listed in scripts/videos-verified.js, title/channel/note non-empty strings, note ≤ 160 chars
 *   - reads: 2–4 per stage, https url, title/source non-empty
 *   - no '[' or ']' in any title; no duplicate video/read inside one stage
 * Usage: node scripts/check-path-media.js   (exit 1 on errors)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const verified = require('./videos-verified.js');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data/path.js'), 'utf8'), ctx, { filename: 'js/data/path.js' });

const stages = [].concat(ctx.window.PATH || [], ctx.window.PATH_PLATFORM || []);
const errors = [];
const err = (id, msg) => errors.push(id + ': ' + msg);
const str = v => typeof v === 'string' && v.trim().length > 0;
const YT = /^https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})(&t=\d+s)?$/;
let nVideos = 0, nReads = 0;

if (!stages.length) errors.push('js/data/path.js: no stages found');

stages.forEach(s => {
  const id = s && s.id || '(no id)';
  const videos = s.videos, reads = s.reads;

  if (!Array.isArray(videos)) err(id, 'missing videos[]');
  else {
    if (videos.length < 2 || videos.length > 4) err(id, `videos must have 2–4 items (has ${videos.length})`);
    const seen = new Set();
    videos.forEach((v, i) => {
      const at = `videos[${i}]`;
      if (!v || typeof v !== 'object') { err(id, at + ' is not an object'); return; }
      Object.keys(v).forEach(k => { if (!['url', 'title', 'channel', 'note'].includes(k)) err(id, `${at} unknown field "${k}"`); });
      const m = typeof v.url === 'string' ? v.url.match(YT) : null;
      if (!m) err(id, `${at} url must be https://www.youtube.com/watch?v=<11 chars> (optional &t=Ns): ${v.url}`);
      else {
        if (!Object.prototype.hasOwnProperty.call(verified, m[1])) err(id, `${at} id ${m[1]} is not in scripts/videos-verified.js`);
        if (seen.has(m[1])) err(id, `${at} duplicate video ${m[1]}`);
        seen.add(m[1]);
      }
      ['title', 'channel', 'note'].forEach(k => { if (!str(v[k])) err(id, `${at} missing ${k}`); });
      if (str(v.title) && /[\[\]]/.test(v.title)) err(id, `${at} title must not contain [ or ]`);
      if (str(v.note) && v.note.length > 160) err(id, `${at} note longer than 160 chars (${v.note.length})`);
      nVideos++;
    });
  }

  if (!Array.isArray(reads)) err(id, 'missing reads[]');
  else {
    if (reads.length < 2 || reads.length > 4) err(id, `reads must have 2–4 items (has ${reads.length})`);
    const seen = new Set();
    reads.forEach((r, i) => {
      const at = `reads[${i}]`;
      if (!r || typeof r !== 'object') { err(id, at + ' is not an object'); return; }
      Object.keys(r).forEach(k => { if (!['title', 'url', 'source'].includes(k)) err(id, `${at} unknown field "${k}"`); });
      if (typeof r.url !== 'string' || !/^https:\/\/[^\s"'<>]+$/.test(r.url)) err(id, `${at} url must be https: ${r.url}`);
      else if (seen.has(r.url)) err(id, `${at} duplicate url`);
      else seen.add(r.url);
      ['title', 'source'].forEach(k => { if (!str(r[k])) err(id, `${at} missing ${k}`); });
      if (str(r.title) && /[\[\]]/.test(r.title)) err(id, `${at} title must not contain [ or ]`);
      nReads++;
    });
  }
});

if (errors.length) {
  console.error(errors.map(e => '✗ ' + e).join('\n'));
  console.error(`\n${errors.length} lỗi.`);
  process.exit(1);
}
console.log(`OK — ${stages.length} chặng, ${nVideos} video, ${nReads} bài đọc.`);
