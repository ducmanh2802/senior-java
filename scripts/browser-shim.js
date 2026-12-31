/*
 * Minimal browser globals so core scripts can be exercised from Node:
 *   const App = require('./scripts/browser-shim.js');   // loads js/core/app.js, i18n.js, ai.js, auth.js, game.js
 * Use it from a .js file. With `node -e`, a top-level `const App = …` is a global lexical binding
 * that shadows the global App the core scripts need ("App is not defined"); name it differently there:
 *   node -e "const A = require('./scripts/browser-shim.js'); console.log(A.md('**x**'))"
 */
'use strict';
const path = require('path');
global.window = { addEventListener() {} };
global.document = { 
  addEventListener() {}, 
  querySelectorAll() { return []; },
  documentElement: { lang: '' },
  getElementById() { return null; },
  createElement() { return { src: '', onload: null, onerror: null }; },
  head: { appendChild() {} },
};
// in-memory Storage: code that reads back what it wrote (js/core/game.js 'sjp.game.seen') behaves as in a browser.
// Items are own enumerable properties like a real Storage, so Object.keys(localStorage) lists them.
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
global.localStorage = Object.defineProperties({}, {
  getItem: { value(k) { return own(this, k) ? this[k] : null; } },
  setItem: { value(k, v) { this[k] = String(v); } },
  removeItem: { value(k) { delete this[k]; } },
  clear: { value() { Object.keys(this).forEach(k => { delete this[k]; }); } },
  key: { value(i) { const k = Object.keys(this)[i]; return k === undefined ? null : k; } },
  length: { get() { return Object.keys(this).length; } },
});
global.location = { hash: '', protocol: 'http:' };
global.addEventListener = () => {};
global.setInterval = () => {};

const MANIFEST = require(path.join(__dirname, '..', 'js', 'core', 'data-manifest.js'));   // sets window.DATA_MANIFEST
require(path.join(__dirname, '..', 'js', 'core', 'app.js'));
// In browser, window.App is also accessible as global App; replicate for i18n.js
global.App = global.window.App;
require(path.join(__dirname, '..', 'js', 'core', 'i18n.js'));
require(path.join(__dirname, '..', 'js', 'core', 'ai.js'));
require(path.join(__dirname, '..', 'js', 'core', 'auth.js'));
// Merge global.App (from ai.js/auth.js) into window.App (from app.js)
Object.assign(global.window.App, global.App);
// game core (index.html loads it after review.js; it needs only app.js + auth.js)
require(path.join(__dirname, '..', 'js', 'core', 'game.js'));
// Data in Node: App.loadData(['lessons']) requires the group's files synchronously (manifest order);
// App.need/hasData behave like the browser loader but never inject <script> tags.
const loaded = new Set();
function loadData(groups) {
  for (const g of groups || Object.keys(MANIFEST.groups)) {
    if (loaded.has(g)) continue;
    if (!MANIFEST.groups[g]) throw new Error('unknown data group ' + g);
    for (const f of MANIFEST.groups[g]) require(path.join(__dirname, '..', 'js', 'data', f));
    loaded.add(g);
  }
}
Object.assign(global.window.App, {
  loadData,
  need(groups) { loadData(groups); return Promise.resolve(); },
  hasData(groups) { return (groups || []).every(g => loaded.has(g)); },
  dataFiles: MANIFEST.allFiles,
});
module.exports = global.window.App;
