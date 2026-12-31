#!/usr/bin/env node
/*
 * Unit tests for the game core (js/core/game.js → App.game): XP, levels, daily goal, streak, freeze cards,
 * backfill before GAME_START, badges, code-level stars. No browser, no network.
 *   node scripts/test-game.js
 * "Today" is pinned through App.game._now; App.store.setStatus reads Date.now, so tests that call it pin both.
 */
'use strict';

const assert = require('assert');
const App = require('./browser-shim.js');

let failed = 0, passed = 0;
function test(name, fn) {
  try { reset(); fn(); passed++; console.log('  ✔ ' + name); }
  catch (e) { failed++; console.log('  ✘ ' + name + '\n    ' + (e && e.message)); }
}

const G = App.game;
if (!G) { console.log('  ✘ App.game is missing (js/core/game.js not loaded by scripts/browser-shim.js)'); process.exit(1); }

const DAY = App.DAY;
const T = new Date(2027, 1, 10, 12).getTime();            // "today" = 2027-02-10, well after GAME_START
const key = (off, base) => App.dayKey((base || T) + off * DAY);
const realAuth = App.auth, realSync = App.sync, realNow = Date.now;
const daily = () => App.store.data.daily;
// supabase-js keeps the signed-in session under auth.js's storageKey: read it from the source so a rename fails here
const SESSION_KEY = (/storageKey:\s*'([^']+)'/.exec(require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'core', 'auth.js'), 'utf8')) || [])[1];
const SEEN = 'sjp.game.seen';
function reset() {
  const d = App.store.data;
  d.daily = {}; d.progress = {}; d.prefs = {}; d.game = { stars: {} };
  G._now = () => T;
  App.auth = realAuth; App.sync = realSync;
  Date.now = realNow;
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SEEN);                                  // every test starts as a first run
  G.firstRun();                                                   // drop a welcome left by an earlier test
  localStorage.removeItem(SEEN);
}
function goalDays(from, to) { for (let i = from; i <= to; i++) daily()[key(i)] = { goal: 1 }; }

console.log('App.game');

test('constants match the spec', () => {
  assert.strictEqual(G.GAME_START, '2026-12-31');
  assert.strictEqual(G.OUTSIDE_CAP, 60);
  assert.strictEqual(G.BACKFILL_CAP, 150);
  assert.deepStrictEqual(G.XP, { card: 2, cardQ: 5, reviewQ: 5, newLesson: 20, boss: 20, star: 15, chapterBoss: 40, chapterBossStar: 10, goal: 20, noHeart: 15 });
});

test('level: level n needs 50·n·(n+1) XP', () => {
  assert.deepStrictEqual(G.level(0), { level: 0, into: 0, need: 100 });
  assert.strictEqual(G.level(99).level, 0);
  assert.strictEqual(G.level(100).level, 1);
  assert.deepStrictEqual(G.level(150), { level: 1, into: 50, need: 200 });
  assert.strictEqual(G.level(1500).level, 5);
  assert.strictEqual(G.level(5499).level, 9);
  assert.strictEqual(G.level(5500).level, 10);
  assert.strictEqual(G.level(21000).level, 20);
  daily()[key(0)] = { xp: 150 };
  assert.deepStrictEqual(G.level(), { level: 1, into: 50, need: 200 });
});

test('outside xp: derived, game-caused counters excluded, capped at 60', () => {
  daily()[key(0)] = { review: 10, known: 5, quiz: 1, algo: 2, gr: 4, gk: 2, ga: 1 };
  assert.strictEqual(G.dayXp(key(0)), 32);
  daily()[key(0)].xp = 50;
  assert.strictEqual(G.dayXp(key(0)), 82);
  assert.strictEqual(G.xpToday(), 82);
  daily()[key(-1)] = { review: 500 };
  assert.strictEqual(G.dayXp(key(-1)), 60);
  daily()[key(-2)] = { review: 1, gr: 5, note: 'roadmap note' };   // game counters never push it negative
  assert.strictEqual(G.dayXp(key(-2)), 0);
  assert.strictEqual(G.dayXp('2027-03-01'), 0);                   // no entry
  assert.strictEqual(G.xp(), 142);
});

test('backfill keeps streak', () => {
  const start = new Date(2026, 11, 31, 12).getTime();
  G._now = () => start;                                           // launch day, nothing done yet
  for (let i = -5; i <= -1; i++) daily()[key(i, start)] = { minutes: 12 };
  assert.strictEqual(G.streak(), 5);
  assert.strictEqual(G.isGoalDay('2026-12-30'), true);
  daily()['2026-12-20'] = { review: 200 };
  assert.strictEqual(G.dayXp('2026-12-20'), 150);
  daily()['2026-12-21'] = { minutes: 9 };
  assert.strictEqual(G.isGoalDay('2026-12-21'), false);
  daily()['2026-12-22'] = { quiz: 1 };
  assert.strictEqual(G.isGoalDay('2026-12-22'), true);
  daily()['2026-12-23'] = { xp: 500, goal: 1 };                   // pre-launch: game counters are ignored
  assert.strictEqual(G.dayXp('2026-12-23'), 0);
  assert.strictEqual(G.isGoalDay('2026-12-23'), false);
});

test('goal once', () => {
  assert.strictEqual(G.goal(), 100);
  G.award(90);
  assert.strictEqual(daily()[key(0)].goal, undefined);
  G.award(20);
  assert.strictEqual(daily()[key(0)].goal, 1);
  assert.strictEqual(G.xpToday(), 130);
  assert.strictEqual(G.isGoalDay(key(0)), true);
  G.award(5);
  assert.strictEqual(G.xpToday(), 135);
  assert.strictEqual(G.checkGoal(), false);
  G.award(0); G.award(-3); G.award('x');
  assert.strictEqual(G.xpToday(), 135);
  G.award(7.5);                                                   // combo multipliers give halves
  assert.strictEqual(daily()[key(0)].xp, 143);
});

test('save hook checks the goal once, without recursion', () => {
  daily()[key(0)] = { xp: 100 };
  App.store.save();
  assert.strictEqual(daily()[key(0)].goal, 1);
  assert.strictEqual(daily()[key(0)].xp, 120);
  App.store.save();
  assert.strictEqual(daily()[key(0)].xp, 120);
  daily()[key(0)] = { review: 60 };                               // outside XP alone (60) reaches a 50 goal
  G.setGoal(50);
  assert.strictEqual(daily()[key(0)].goal, 1);
  assert.strictEqual(G.xpToday(), 80);
});

test('setGoal keeps only 50/100/150/200', () => {
  G.setGoal(150);
  assert.strictEqual(G.goal(), 150);
  assert.strictEqual(App.store.data.prefs.gameGoal, 150);
  G.setGoal(70);
  assert.strictEqual(G.goal(), 150);
  App.store.data.prefs.gameGoal = 'junk';
  assert.strictEqual(G.goal(), 100);
});

test('nothing is written before GAME_START', () => {
  G._now = () => new Date(2026, 11, 30, 12).getTime();
  G.award(300);
  assert.strictEqual(daily()['2026-12-30'], undefined);           // no xp, no goal: pre-launch days are derived
  assert.strictEqual(G.checkGoal(), false);
  for (let i = 2; i <= 9; i++) daily()[App.dayKey(new Date(2026, 11, 30 - i, 12).getTime())] = { review: 3 };
  assert.strictEqual(G.maybeApplyFreeze(), 0);
  assert.strictEqual(daily()['2026-12-29'], undefined);
});

test('streak counts goal and freeze days, from yesterday when today is not done yet', () => {
  goalDays(-3, -1);
  daily()[key(-2)] = { freeze: 1 };
  assert.strictEqual(G.streak(), 3);
  daily()[key(0)] = { goal: 1 };
  assert.strictEqual(G.streak(), 4);
  daily()[key(-1)] = { review: 3 };                               // after launch activity alone is not a goal day
  assert.strictEqual(G.streak(), 1);
  assert.strictEqual(G.isGoalDay('2027-09-09'), false);
});

test('streak and freeze cards across a DST change (run with TZ=America/New_York or Europe/Berlin)', () => {
  const now = new Date(2027, 2, 30, 12).getTime();                // US DST began 2027-03-14, EU 2027-03-28
  G._now = () => now;
  for (let i = 1; i <= 30; i++) daily()[App.dayKey(new Date(2027, 2, 30 - i, 12).getTime())] = { goal: 1 };
  assert.strictEqual(G.streak(), 30);
  assert.strictEqual(G.freezes(), 2);
  delete daily()['2027-03-29'];
  App.auth = { enabled: false };
  assert.strictEqual(G.maybeApplyFreeze(), 1);
  assert.strictEqual(daily()['2027-03-29'].freeze, 1);
  assert.strictEqual(G.streak(), 30);
});

test('freeze cap', () => {
  goalDays(-28, -1);
  assert.strictEqual(G.freezes(), 2);
  reset();
  goalDays(-8, -2);
  daily()[key(-1)] = { freeze: 1 };
  assert.strictEqual(G.freezes(), 0);
  reset();
  goalDays(-6, -1);
  assert.strictEqual(G.freezes(), 0);                             // 6 days: no card yet
  goalDays(0, 0);
  assert.strictEqual(G.freezes(), 0);                             // today does not count until it is over
});

test('freeze applies when sync disabled', () => {
  goalDays(-8, -2);
  App.auth = { enabled: false, user: null };
  assert.strictEqual(G.maybeApplyFreeze(), 1);
  assert.strictEqual(daily()[key(-1)].freeze, 1);
  assert.strictEqual(G.streak(), 8);
  assert.strictEqual(G.freezes(), 0);
  assert.strictEqual(G.maybeApplyFreeze(), 0);                    // idempotent
});

test('freeze works without App.auth / App.sync (file://)', () => {
  goalDays(-8, -2);
  App.auth = undefined; App.sync = undefined;
  assert.strictEqual(G.maybeApplyFreeze(), 1);
  assert.strictEqual(G.streak(), 8);
});

test('freeze deferred until synced', () => {
  goalDays(-8, -2);
  App.auth = { enabled: true, user: {} };
  App.sync = { status: 'syncing', lastSyncAt: null };
  assert.strictEqual(G.maybeApplyFreeze(), 0);
  assert.strictEqual('freeze' in (daily()[key(-1)] || {}), false);
  App.sync = { status: 'idle', lastSyncAt: 1 };                   // synced, but before this page loaded
  assert.strictEqual(G.maybeApplyFreeze(), 0);
  App.sync = { status: 'idle', lastSyncAt: Date.now() };
  assert.strictEqual(G.maybeApplyFreeze(), 1);
});

test('signed-in session not restored yet: freeze deferred', () => {
  assert.strictEqual(SESSION_KEY, 'sjp.auth');                    // auth.js createClient({auth: {storageKey}})
  goalDays(-8, -2);
  App.auth = { enabled: true, user: null };
  App.sync = { status: 'off', lastSyncAt: null };
  localStorage.setItem('sb-other-auth-token', '{}');              // another app's default key: not ours
  localStorage.setItem(SESSION_KEY, '{"access_token":"x"}');      // supabase-js keeps our session here
  assert.strictEqual(G.maybeApplyFreeze(), 0);
  localStorage.removeItem(SESSION_KEY);                           // really signed out
  assert.strictEqual(G.maybeApplyFreeze(), 1);
  localStorage.removeItem('sb-other-auth-token');
});

test('no freeze for 3 missed days', () => {
  goalDays(-17, -4);
  App.auth = { enabled: false };
  assert.strictEqual(G.maybeApplyFreeze(), 0);
  assert.strictEqual(G.streak(), 0);
});

test('two missed days use two cards; never more than 2 frozen days in a row', () => {
  goalDays(-16, -3);
  App.auth = { enabled: false };
  assert.strictEqual(G.maybeApplyFreeze(), 2);
  assert.strictEqual(G.streak(), 16);
  reset();
  goalDays(-16, -3);                                              // froze day -2 on an earlier visit
  daily()[key(-2)] = { freeze: 1 };
  App.auth = { enabled: false };
  assert.strictEqual(G.maybeApplyFreeze(), 1);
  assert.strictEqual(G.streak(), 16);
  reset();
  goalDays(-24, -4);
  daily()[key(-3)] = { freeze: 1 }; daily()[key(-2)] = { freeze: 1 };
  App.auth = { enabled: false };
  assert.strictEqual(G.maybeApplyFreeze(), 0);
  reset();
  goalDays(-8, -3);                                               // 6 goal days: no card
  App.auth = { enabled: false };
  assert.strictEqual(G.maybeApplyFreeze(), 0);
});

test('freeze: a day with goal and freeze (two devices merged) is a goal day', () => {
  goalDays(-12, -4);                                              // 9 goal days: 1 card
  daily()[key(-2)] = { goal: 1, freeze: 1 };                      // -3 missed, -2 reached (card refunded), -1 missed
  App.auth = { enabled: false };
  assert.strictEqual(G.freezes(), 1);
  assert.strictEqual(G.maybeApplyFreeze(), 1);
  assert.strictEqual(daily()[key(-1)].freeze, 1);
  assert.strictEqual(G.streak(), 2);
  reset();
  goalDays(-24, -5);                                              // 20 goal days: 2 cards
  daily()[key(-4)] = { freeze: 1 }; daily()[key(-3)] = { goal: 1, freeze: 1 }; daily()[key(-2)] = { freeze: 1 };
  App.auth = { enabled: false };                                  // frozen-in-a-row counting restarts at the goal day
  assert.strictEqual(G.freezes(), 1);                             // -4 used one, run 21 on -3 earned one, -2 used one
  assert.strictEqual(G.maybeApplyFreeze(), 1);
  assert.strictEqual(G.streak(), 24);
});

test('stars keep best', () => {
  const id = 'lesson-a-001#1';
  assert.strictEqual(G.stars(id), null);
  assert.strictEqual(G.setStars(id, 1, 900000), 1);
  assert.strictEqual(G.setStars(id, 3, 500000), 2);
  assert.strictEqual(G.setStars(id, 2, 100), 0);
  assert.strictEqual(G.stars(id).s, 3);
  assert.strictEqual(G.setStars(id, 3, 400000), 0);
  assert.strictEqual(G.stars(id).ms, 400000);
  assert.strictEqual(G.stars(id).at, T);
  assert.strictEqual(G.setStars(id, 3, 450000), 0);
  assert.strictEqual(G.stars(id).ms, 400000);
  assert.strictEqual(G.setStars('lesson-a-001#2', 0, 1), 0);
  assert.strictEqual(G.stars('lesson-a-001#2'), null);
});

test('stars: pasted (self) results never replace a verified tie', () => {
  assert.strictEqual(G.setStars('bug-001', 1, 1000, true), 1);
  assert.strictEqual(G.stars('bug-001').self, 1);
  assert.strictEqual(G.setStars('bug-001', 1, 900), 0);           // verified, faster: replaces, self dropped
  assert.strictEqual(G.stars('bug-001').self, undefined);
  assert.strictEqual(G.setStars('bug-001', 1, 10, true), 0);
  assert.strictEqual(G.stars('bug-001').ms, 900);
  delete App.store.data.game;                                     // old save without the game key
  assert.strictEqual(G.stars('bug-001'), null);
  assert.strictEqual(G.setStars('bug-001', 2, 5), 2);
  assert.strictEqual(App.store.data.game.stars['bug-001'].s, 2);
});

test('stars: same order as the sync merge (auth.js starCmp), whatever the call order', () => {
  const runs = [[1, 10, true], [1, 900, false], [1, 500, false], [2, 9000, true], [2, 9000, false], [3, 7, false]];
  const pick = r => r && { s: r.s, ms: r.ms, self: r.self };
  runs.forEach(x => runs.forEach(y => {
    if (x === y) return;
    reset();
    G.setStars('a', x[0], x[1], x[2]); G.setStars('a', y[0], y[1], y[2]);
    const got = pick(App.store.data.game.stars.a);
    reset();
    G.setStars('a', y[0], y[1], y[2]); G.setStars('a', x[0], x[1], x[2]);
    assert.deepStrictEqual(pick(App.store.data.game.stars.a), got, 'order: ' + x + ' / ' + y);
    reset();                                                      // each run on its own device, then merged
    G.setStars('a', x[0], x[1], x[2]); const one = App.store.data.game.stars.a;
    reset();
    G.setStars('a', y[0], y[1], y[2]); const two = App.store.data.game.stars.a;
    const m = App.sync.merge({ game: { stars: { a: one } } }, { game: { stars: { a: two } } });
    assert.deepStrictEqual(pick(m.game.stars.a), got, 'merge: ' + x + ' / ' + y);
  }));
  reset();
  assert.strictEqual(G.setStars('b', 1, 10, true), 1);
  assert.strictEqual(G.setStars('b', 1, 900), 0);                 // verified beats pasted even when slower: no new star
  assert.strictEqual(G.stars('b').self, undefined);
});

test('game setStatus counts', () => {
  Date.now = () => T;                                             // App.store.setStatus logs on Date.now's day
  G.setStatus('x', 'known');
  const d = daily()[key(0)];
  assert.strictEqual(d.gr, 1); assert.strictEqual(d.gk, 1);
  assert.strictEqual(d.review, 1); assert.strictEqual(d.known, 1);
  assert.strictEqual(App.store.getStatus('x'), 'known');
  assert.strictEqual(G.dayXp(key(0)), 0);
  G.setStatus('y', 'review');
  assert.strictEqual(d.gr, 2); assert.strictEqual(d.gk, 1);
  assert.strictEqual(G.dayXp(key(0)), 0);
  G.noteAlgo(); App.store.log('algo');
  assert.strictEqual(d.ga, 1);
  assert.strictEqual(G.dayXp(key(0)), 0);
  App.store.setStatus('z', 'known');                              // outside the game: counts
  assert.strictEqual(G.dayXp(key(0)), 3);
});

test('first run marks badges seen', () => {
  const p = App.store.data.progress;
  for (let i = 1; i <= 12; i++) p['lesson-core-' + String(i).padStart(3, '0')] = { s: 'known', t: 1 };
  for (let i = 1; i <= 40; i++) p['lesson-core-001#' + i] = { s: 'known', t: 1 };   // exercises are not lessons
  daily()[key(0)] = { xp: 150 };
  assert.deepStrictEqual(G.firstRun(), { level: 1, xp: 150 });
  assert.strictEqual(G.firstRun(), null);
  assert.deepStrictEqual(G.newBadges(), []);
  const got = id => G.badges().find(b => b.id === id).got;
  assert.strictEqual(G.badges().length, 12);
  assert.strictEqual(got('lessons-10'), true);
  assert.strictEqual(got('lessons-50'), false);
  daily()[key(0)].play = 1;
  assert.deepStrictEqual(G.newBadges(), ['first-play']);
  G.markSeen(['first-play']);
  assert.deepStrictEqual(G.newBadges(), []);
  assert.strictEqual(got('first-play'), true);
  delete daily()[key(0)].play;
  assert.strictEqual(got('first-play'), true);                    // celebrated once = kept
});

test('badges derive from streaks, stars and counters', () => {
  localStorage.setItem(SEEN, '[]');                               // not a first run: everything earned is new
  goalDays(-9, -3);                                               // best run 7, current streak 0
  daily()[key(-1)] = { qclean: 1 };
  const st = App.store.data.game.stars;
  for (let i = 1; i <= 10; i++) st['lesson-x-001#' + i] = { s: 3, ms: 1, at: 1 };
  st['clean-002'] = { s: 1, ms: 1, at: 1 };
  const nb = G.newBadges();
  ['streak-3', 'streak-7', 'clean-queue', 'stars3-10', 'boss-1'].forEach(id => assert.ok(nb.includes(id), id + ' in ' + nb));
  ['streak-30', 'chapter-1', 'track-1', 'lessons-100'].forEach(id => assert.ok(!nb.includes(id), id + ' not in ' + nb));
});

test('chapter and track badges', () => {
  const saved = [window.PATH, window.LESSONS], p = App.store.data.progress;
  const L = (t, n) => Array.from({ length: n }, (_, i) => ({ id: 'lesson-' + t + '-00' + (i + 1), track: t, order: i + 1 }));
  try {
    window.LESSONS = L('t', 7).concat(L('u', 3));
    window.PATH = [{ id: 'path-01', lessons: L('t', 5).map(l => l.id) }];
    localStorage.setItem(SEEN, '[]');
    const got = id => G.badges().find(b => b.id === id).got;
    L('t', 4).forEach(l => { p[l.id] = { s: 'known', t: 1 }; });
    assert.strictEqual(got('chapter-1'), false);
    p['lesson-t-006'] = p['lesson-t-007'] = { s: 'known', t: 1 };  // off-path rest of track t: a chapter of 2
    assert.strictEqual(got('chapter-1'), true);
    assert.strictEqual(got('track-1'), false);
    p['lesson-t-005'] = { s: 'review', t: 1 };                     // ever finished counts
    assert.strictEqual(got('track-1'), true);
    assert.deepStrictEqual(G.newBadges().filter(id => /chapter|track/.test(id)), ['chapter-1', 'track-1']);
    window.LESSONS = undefined;                                     // no lessons index: path stages still make chapters
    assert.strictEqual(got('chapter-1'), true);
    window.PATH = undefined;                                        // route without pathdata: no chapters derived
    G.markSeen(['track-1']);
    assert.deepStrictEqual(G.newBadges().filter(id => /chapter|track/.test(id)), []);
  } finally { window.PATH = saved[0]; window.LESSONS = saved[1]; }
});

test('first run waits for synced data (signed in, fresh device)', () => {
  App.auth = { enabled: true, user: { id: 'u' } };
  App.sync = { status: 'syncing', lastSyncAt: null };
  daily()[key(-1)] = { xp: 150 };
  assert.strictEqual(G.firstRun(), null);                         // local copy may be empty or stale
  assert.deepStrictEqual(G.newBadges(), []);
  G.markSeen([]);
  assert.strictEqual(localStorage.getItem(SEEN), null);
  goalDays(-9, -3);                                               // the first sync brings the history
  App.sync = { status: 'idle', lastSyncAt: realNow() };
  assert.deepStrictEqual(G.newBadges(), []);                      // no burst of old badges
  assert.deepStrictEqual(G.firstRun(), { level: 1, xp: 150 });
  assert.ok(JSON.parse(localStorage.getItem(SEEN)).includes('streak-7'));
});

test('chapters: stages cut into 5–8 lessons', () => {
  const ids = n => Array.from({ length: n }, (_, i) => 'l' + i);
  const sizes = n => G.chunk(ids(n)).map(c => c.length);
  assert.deepStrictEqual(sizes(45).reduce((a, b) => a + b, 0), 45);
  assert.ok(sizes(45).length === 6 && sizes(45).every(s => s >= 7 && s <= 8), String(sizes(45)));
  assert.deepStrictEqual(sizes(8), [8]);
  assert.deepStrictEqual(sizes(3), [3]);
  assert.deepStrictEqual(sizes(11), [5, 6]);
  assert.deepStrictEqual(sizes(0), []);
  assert.deepStrictEqual(G.chunk(ids(9)).flat(), ids(9));         // order kept
});

// nextLesson: App.lite('lessons') faked with 4 rows of two tracks, window.PATH with one stage
function withLessons(path, fn) {
  const realLite = App.lite, saved = window.PATH, d = App.store.data, assess = d.assess;
  const rows = [['a', 1], ['a', 2], ['b', 1], ['b', 2]].map(([t, n]) => ({ id: 'lesson-' + t + '-00' + n, track: t, order: n, title: t + n }));
  App.lite = k => (k === 'lessons' ? rows : realLite(k));
  window.PATH = path;
  try { fn(id => { d.progress[id] = { s: 'review', t: 1 }; }); } finally { App.lite = realLite; window.PATH = saved; d.assess = assess; }
}
const next = o => { const r = G.nextLesson(o); return r && r.lesson.id; };
const STAGE = [{ id: 'path-01', order: 1, lessons: ['lesson-x-404', 'lesson-b-002', 'lesson-a-002'] }];   // unknown id skipped

test('nextLesson: PATH stage first, then index order; any progress entry = learned', () => withLessons(STAGE, learn => {
  assert.deepStrictEqual(G.nextLesson(), { lesson: App.lite('lessons')[3], provisional: false });
  learn('lesson-b-002');                                           // 'review' still counts as learned
  assert.strictEqual(next(), 'lesson-a-002');
  learn('lesson-a-002');                                           // stage done: index order
  assert.strictEqual(next(), 'lesson-a-001');
  learn('lesson-a-001'); learn('lesson-b-001');
  assert.strictEqual(G.nextLesson(), null);
}));

test('nextLesson: PATH stages by their order field, not array order', () => withLessons(
  [{ id: 'path-02', order: 2, lessons: ['lesson-a-001'] }, { id: 'path-01', order: 1, lessons: ['lesson-b-001'] }], learn => {
    assert.strictEqual(next(), 'lesson-b-001');
    learn('lesson-b-001');
    assert.strictEqual(next(), 'lesson-a-001');
  }));

test('nextLesson: pinned track (opts.track over prefs.playTrack), PATH order then order', () => withLessons(STAGE, learn => {
  App.store.data.prefs.playTrack = 'b';
  assert.strictEqual(next(), 'lesson-b-002');
  learn('lesson-b-002');
  assert.strictEqual(next(), 'lesson-b-001');
  assert.strictEqual(next({ track: 'a' }), 'lesson-a-002');
  learn('lesson-b-001');                                           // pinned track done: the usual order
  assert.strictEqual(next(), 'lesson-a-002');
}));

test('nextLesson: #/assess plan order before PATH', () => withLessons(STAGE, learn => {
  App.store.data.assess = { plan: { weeks: [{ n: 1, items: [{ k: 'quiz', id: 'core' }, { k: 'lesson', id: 'lesson-b-001' }] },
    { n: 2, items: [{ k: 'lesson', id: 'lesson-a-001' }] }] } };
  assert.strictEqual(next(), 'lesson-b-001');
  learn('lesson-b-001');
  assert.strictEqual(next(), 'lesson-a-001');
  learn('lesson-a-001');                                           // plan done: PATH stage
  assert.strictEqual(next(), 'lesson-b-002');
}));

test('nextLesson: without PATH (pathdata not loaded) index order, provisional', () => withLessons(undefined, learn => {
  assert.deepStrictEqual(G.nextLesson(), { lesson: App.lite('lessons')[0], provisional: true });
  App.store.data.prefs.playTrack = 'b';
  assert.strictEqual(next(), 'lesson-b-001');
  delete App.store.data.prefs.playTrack;
  ['a-001', 'a-002', 'b-001', 'b-002'].forEach(s => learn('lesson-' + s));
  assert.strictEqual(G.nextLesson(), null);
}));

Date.now = realNow;
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
