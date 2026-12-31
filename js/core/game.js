// App.game: spec 5.1 of docs/superpowers/specs/2026-12-31-game-learning-design.md. Eager, <= 12 KB, no UI strings.
(function () {
  'use strict';
  const A = window.App;
  if (!A || !A.store || A.game) return;

  const START = '2027-01-01', OUT = 60, BACK = 150, GOALS = [50, 100, 150, 200];
  const XP = { card: 2, cardQ: 5, reviewQ: 5, newLesson: 20, boss: 20, star: 15, chapterBoss: 40, chapterBossStar: 10, goal: 20, noHeart: 15 };
  const IDS = 'first-play streak-3 streak-7 streak-30 lessons-10 lessons-50 lessons-100 clean-queue stars3-10 boss-1 chapter-1 track-1'.split(' ');
  const LOAD = Date.now(), SEEN = 'sjp.game.seen', { max, min, round, floor } = Math;
  const obj = v => !!v && typeof v === 'object', daily = () => A.store.data.daily, today = () => A.dayKey(G._now());
  const back = (k, n) => A.dayKey(Date.parse(k + 'T12:00') - n * A.DAY);   // local noon: DST-safe
  const frozen = k => !isGoalDay(k) && (daily()[k] || {}).freeze > 0;   // goal day: card refunded
  const counts = k => isGoalDay(k) || frozen(k);
  function bump(kind, n) { const D = daily(), k = today(), d = D[k] || (D[k] = {}); d[kind] = (+d[kind] || 0) + n; }
  function log(kind, n) { bump(kind, n); A.store.save(); }

  function dayXp(k) {
    const d = daily()[k] || {}, n = x => max(0, +d[x] || 0), net = (a, b) => max(0, n(a) - n(b)), qm = 10 * n('quiz') + 15 * n('mock');
    if (k < START) return min(BACK, 2 * n('known') + n('review') + qm + 10 * n('algo'));
    return n('xp') + min(OUT, 2 * net('known', 'gk') + net('review', 'gr') + qm + 10 * net('algo', 'ga'));
  }
  const keys = () => Object.keys(daily()).filter(k => /^\d{4}(-\d\d){2}$/.test(k)).sort();
  const xp = () => keys().reduce((s, k) => s + dayXp(k), 0);
  function level(x) {   // level n needs 50*n*(n+1) XP (closed form, exact)
    x = x == null ? xp() : max(0, +x || 0);
    const L = floor((Math.sqrt(1 + x / 12.5) - 1) / 2);
    return { level: L, into: x - 50 * L * (L + 1), need: 100 * (L + 1) };
  }
  function goal() { const g = +(A.store.data.prefs || {}).gameGoal; return GOALS.includes(g) ? g : 100; }
  function setGoal(n) { const d = A.store.data; if (GOALS.includes(n)) { if (!obj(d.prefs)) d.prefs = {}; d.prefs.gameGoal = n; A.store.save(); } }
  function isGoalDay(k) {
    const d = daily()[k];
    return !!d && (k < START ? (d.review || d.known || d.quiz || d.mock || d.algo) > 0 || d.minutes >= 10 : d.goal > 0);
  }

  let busy = false;   // its save re-enters via the hook
  function checkGoal() {
    const k = today();
    if (busy || k < START || isGoalDay(k) || dayXp(k) < goal()) return false;
    busy = true;
    try { bump('goal', 1); log('xp', XP.goal); } finally { busy = false; }
    return true;
  }
  function award(n) { n = round(+n); if (n > 0 && today() >= START) log('xp', n); }   // save hook checks the goal

  function streak() {
    let k = today(), n = 0;
    if (!counts(k)) k = back(k, 1);
    for (; counts(k); n++) k = back(k, 1);
    return n;
  }
  function scan() {   // cards to yesterday, best run to today
    const t = today();
    let cards = 0, run = 0, cur = 0, best = 0;
    for (let k = keys()[0]; k && k <= t; k = back(k, -1)) {
      const g = isGoalDay(k), f = frozen(k);
      if (k < t) { if (g) { if (++run % 7 === 0) cards = min(2, cards + 1); } else if (f) cards = max(0, cards - 1); else run = 0; }
      best = max(best, cur = g || f ? cur + 1 : 0);
    }
    return { cards, best };
  }
  const freezes = () => scan().cards;
  // freeze is final (merge = max): needs current data
  function current() {
    const au = A.auth || {}, sy = A.sync || {};
    if (!au.enabled) return true;
    // signed out, or a session (auth.js storageKey) not restored yet?
    if (!au.user) try { return !localStorage.getItem('sjp.auth'); } catch (e) { return true; }
    return sy.status === 'idle' && sy.lastSyncAt >= LOAD;
  }
  // 1-2 missed days to yesterday after a goal day; <= 2 frozen in a row
  function maybeApplyFreeze() {
    const t = today(), D = daily();
    if (t < START || !current()) return 0;
    let k = 0, f = 0;
    while (k < 3 && !counts(back(t, k + 1))) k++;
    if (!k || k > 2) return 0;
    while (k + f < 2 && frozen(back(t, k + f + 1))) f++;
    if (!isGoalDay(back(t, k + f + 1)) || freezes() < k) return 0;
    for (let i = 1; i <= k; i++) { const d = back(t, i); (D[d] = D[d] || {}).freeze = 1; }
    A.store.save();
    return k;
  }

  // tagged before the SRS save
  function setStatus(id, s) { bump('gr', 1); if (s === 'known') bump('gk', 1); A.store.setStatus(id, s); }
  const noteAlgo = () => log('ga', 1);   // call before App.store.log('algo')

  function starMap() { const d = A.store.data, g = obj(d.game) ? d.game : (d.game = {}); return obj(g.stars) ? g.stars : (g.stars = {}); }
  const stars = id => starMap()[id] || null;
  // auth.js starCmp order: more stars, verified over pasted (self), faster
  function setStars(id, s, ms, self) {
    s = min(3, max(0, round(+s) || 0));
    ms = max(0, round(+ms) || 0);
    const o = stars(id) || { s: 0, ms: 1 / 0 };
    if (!s || !((o.s - s || !!self - !!o.self || ms - o.ms) < 0)) return 0;
    starMap()[id] = Object.assign({ s, ms, at: G._now() }, self && { self: 1 });
    A.store.save();
    return s - o.s;
  }

  function chunk(ids) {   // 5-8 lesson chapters, as in #/play/map
    const n = ids.length, g = Math.ceil(n / 8);
    return Array.from({ length: g }, (_, i) => ids.slice(floor(i * n / g), floor((i + 1) * n / g)));
  }
  function derived() {   // IDS order; chapters need PATH, tracks the index
    const p = A.store.data.progress, days = Object.values(daily()), st = Object.entries(starMap()), best = scan().best;
    const any = x => days.some(d => d && d[x] > 0), has = id => !!p[id];
    const les = Object.keys(p).filter(id => /^lesson-[^#]+$/.test(id)).length;
    const by = {}, P = window.PATH, L = A.lite('lessons') || [], on = new Set((P || []).flatMap(s => s.lessons || []));
    L.forEach(l => (by[l.track] = by[l.track] || []).push(l.id));
    const tracks = Object.values(by), ch = P ? P.map(s => s.lessons || []).concat(tracks.map(a => a.filter(id => !on.has(id)))).flatMap(chunk) : [];
    return [any('play'), best >= 3, best >= 7, best >= 30, les >= 10, les >= 50, les >= 100, any('qclean'),
      st.filter(([, v]) => v && v.s > 2).length > 9, st.some(([id, v]) => /^(bug|clean)-/.test(id) && v && v.s > 0),
      ch.some(c => c.every(has)), tracks.some(a => a.every(has))];
  }
  // celebrated ids (per device); first call marks all earned
  let mem = null, fresh = null;
  function put(s) { mem = s; try { localStorage.setItem(SEEN, JSON.stringify(s)); } catch (e) { /* blocked */ } return s; }
  function seen() {
    let s;
    try { s = JSON.parse(localStorage.getItem(SEEN)); } catch (e) { s = mem; }
    if (Array.isArray(s)) return s;
    const d = derived(), all = IDS.filter((id, i) => d[i]);
    if (!current()) return all;   // before sync: no welcome yet, no burst later
    const x = xp();
    fresh = { level: level(x).level, xp: x };
    return put(all);
  }
  function badges() { const s = seen(), d = derived(); return IDS.map((id, i) => ({ id, got: !!d[i] || s.includes(id) })); }
  function newBadges() { const s = seen(), d = derived(); return IDS.filter((id, i) => d[i] && !s.includes(id)); }
  function markSeen(ids) { const s = seen(), a = (ids || []).filter(id => !s.includes(id)); if (a.length) put(s.concat(a)); }
  function firstRun() { seen(); const r = fresh; fresh = null; return r; }

  // first lesson with no progress entry (never finished; review/unknown ones are due reviews, not new):
  // pinned track (PATH order, then order) → #/assess plan order → PATH stages → index order. Not provisional once PATH is loaded.
  function nextLesson(o) {
    const d = A.store.data, p = d.progress, P = Array.isArray(window.PATH) ? window.PATH : null, L = A.lite('lessons') || [], by = {};
    L.forEach(l => { by[l.id] = l; });
    const path = P ? P.slice().sort((a, b) => (a.order || 0) - (b.order || 0)).flatMap(s => s.lessons || []) : [];
    const W = obj(d.assess) && obj(d.assess.plan) && Array.isArray(d.assess.plan.weeks) ? d.assess.plan.weeks : [];
    const plan = W.flatMap(w => (obj(w) && Array.isArray(w.items) ? w.items : [])).filter(it => obj(it) && it.k === 'lesson').map(it => it.id);
    const t = (o && o.track) || (d.prefs || {}).playTrack, mine = L.filter(l => l.track === t).sort((a, b) => a.order - b.order);
    const first = ids => ids.map(id => by[id]).find(l => l && !p[l.id]);
    const l = (t && first(path.filter(id => (by[id] || {}).track === t).concat(mine.map(x => x.id))))
      || first(plan) || first(path) || first(L.map(x => x.id));
    return l ? { lesson: l, provisional: !P } : null;
  }

  const G = {
    GAME_START: START, XP, OUTSIDE_CAP: OUT, BACKFILL_CAP: BACK, GOALS, _now: () => Date.now(),
    dayXp, xp, xpToday: () => dayXp(today()), level, award, checkGoal, goal, setGoal, isGoalDay, streak, freezes,
    maybeApplyFreeze, setStatus, noteAlgo, badges, newBadges, markSeen, firstRun, stars, setStars, chunk, nextLesson,
  };
  A.game = G;

  // goal check after each save (as review.js); retry freeze after sync
  const save = A.store.save;
  A.store.save = function () { try { return save.apply(this, arguments); } finally { try { checkGoal(); } catch (e) { console.error(e); } } };
  if (A.sync && A.sync.onStatus) A.sync.onStatus(s => { if (s.status === 'idle') maybeApplyFreeze(); });
})();
