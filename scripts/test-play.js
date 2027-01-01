#!/usr/bin/env node
/*
 * Unit tests for the pure helpers of the Trận tối view (js/views/play.js → App.play): today's session from
 * localStorage, game quiz items (shuffle + answer remap, quizKeepOrder), the .ics reminder, part 1 (Ôn nhanh): the
 * review queue, the grade of a lesson and its 2 rotating check questions; part 2 (Màn mới theo thẻ): lesson body →
 * cards, check questions → cards, the play order, the combo multiplier; part 3 (Boss): the question, the self-grade,
 * the "Tóm tắt:" reference and the "Liên hệ phỏng vấn" fallback; "Học lại theo thẻ" XP, nights this week; the hands-on
 * steps (spec 5.5): schema guard, steps to cards, the deck with steps, blank / order / tapline grading. Last, the view
 * itself on a minimal fake DOM with real lessons: home (week line, badges), part 1's relearn (XP, reload, leave midway,
 * session untouched), part 2's steps on a made-up lesson (pay, hearts, reload, saved sp, no steps file, relearn, focus
 * and Enter after keys, wrong answers and their summary, skipped saved steps, escaping), the track map. No browser, no
 * network.
 *   node scripts/test-play.js
 */
'use strict';

const assert = require('assert');
const path = require('path');
const App = require('./browser-shim.js');
let playView = null;   // the registered view, for the fake-DOM tests at the end
const register = App.registerView;
App.registerView = (name, def) => { if (name === 'play') playView = def; return register(name, def); };
require(path.join(__dirname, '..', 'js', 'views', 'play.js'));   // top level only registers the view + App.play
App.registerView = register;

let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✔ ' + name); }
  catch (e) { failed++; console.log('  ✘ ' + name + '\n    ' + (e && e.message)); }
}

const P = App.play;
if (!P) { console.log('  ✘ App.play is missing (js/views/play.js)'); process.exit(1); }

// Dữ liệu thật cho các test bản đồ (không cần trình duyệt, không cần mạng)
App.loadData(['index', 'pathdata', 'related']);
const PATH = window.PATH, RELATED = window.RELATED, lite = App.lite('lessons');
const liteBugs = ((window.DATA_INDEX || {}).bugs || []);
const inPath = new Set(); PATH.forEach(st => (st.lessons || []).forEach(id => inPath.add(id)));

console.log('App.play');

test('session: same day keeps its part and part state', () => {
  const raw = JSON.stringify({ day: '2026-12-31', part: 2, review: { done: ['lesson-a-001'] }, lesson: { id: 'lesson-a-002' }, boss: {}, xp: 35 });
  const s = P.sessionFrom(raw, '2026-12-31');
  assert.strictEqual(s.day, '2026-12-31');
  assert.strictEqual(s.part, 2);
  assert.deepStrictEqual(s.review, { done: ['lesson-a-001'] });
  assert.strictEqual(s.lesson.id, 'lesson-a-002');
  assert.strictEqual(s.xp, 35);
});

test('session: another day starts fresh (day rollover)', () => {
  const s = P.sessionFrom(JSON.stringify({ day: '2026-12-30', part: 4, lesson: { id: 'x' }, xp: 120 }), '2026-12-31');
  assert.deepStrictEqual(s, { day: '2026-12-31', part: 0, review: {}, lesson: {}, boss: {}, xp: 0 });
});

test('session: missing, unreadable or odd data gives a valid session', () => {
  const fresh = { day: '2026-12-31', part: 0, review: {}, lesson: {}, boss: {}, xp: 0 };
  assert.deepStrictEqual(P.sessionFrom(null, '2026-12-31'), fresh);
  assert.deepStrictEqual(P.sessionFrom('{not json', '2026-12-31'), fresh);
  assert.deepStrictEqual(P.sessionFrom('[1,2]', '2026-12-31'), fresh);
  const odd = P.sessionFrom({ day: '2026-12-31', part: 9, review: [1], lesson: 'x', boss: null, xp: -5 }, '2026-12-31');
  assert.deepStrictEqual(odd, fresh);                                 // part out of 0..4, wrong container types
  assert.strictEqual(P.sessionFrom({ day: '2026-12-31', part: '3' }, '2026-12-31').part, 3);
});

test('quizItem: shuffled options keep the right answer', () => {
  const q = { q: 'Which collection keeps insertion order?', options: ['HashMap', 'LinkedHashMap', 'HashSet', 'PriorityQueue'], answer: 1, explain: 'x' };
  let moved = false;
  for (let i = 0; i < 60; i++) {
    const it = P.quizItem(q);
    assert.strictEqual(it.options[it.answer], 'LinkedHashMap');
    assert.deepStrictEqual(it.options.slice().sort(), q.options.slice().sort());
    assert.strictEqual(it.q, q.q);
    assert.strictEqual(it.explain, 'x');
    if (it.options.join() !== q.options.join()) moved = true;
  }
  assert.ok(moved, 'options never shuffled in 60 tries');
  assert.deepStrictEqual(q.options, ['HashMap', 'LinkedHashMap', 'HashSet', 'PriorityQueue']);   // input untouched
});

test('quizItem: quizKeepOrder questions keep the authored order', () => {
  const q = { q: 'Pick the true statements', options: ['Only A', 'Only B', 'Cả A và B', 'None'], answer: 2, explain: 'Phương án C đúng' };
  assert.ok(App.quizKeepOrder(q));
  for (let i = 0; i < 20; i++) {
    const it = P.quizItem(q);
    assert.deepStrictEqual(it.options, q.options);
    assert.strictEqual(it.answer, 2);
  }
});

test('ics: daily event with alarm, URL only when given', () => {
  const now = new Date(2026, 11, 31, 9, 30).getTime();
  const a = P.ics({ time: '21:15', now, url: 'https://example.test/#/play', title: 'Trận tối, mỗi ngày', desc: 'line1\nline2; ok' });
  const lines = a.split('\r\n');
  assert.ok(a.endsWith('\r\n') && !/[^\r]\n/.test(a), 'CRLF line ends only');
  ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'RRULE:FREQ=DAILY', 'DTSTART:20261231T211500', 'BEGIN:VALARM', 'TRIGGER:PT0S',
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', 'URL:https://example.test/#/play'].forEach(l => assert.ok(lines.includes(l), 'missing ' + l));
  assert.ok(lines.includes('SUMMARY:Trận tối\\, mỗi ngày'));            // TEXT escaping (RFC 5545 3.3.11)
  assert.ok(lines.includes('DESCRIPTION:line1\\nline2\\; ok'));
  assert.ok(/^DTSTAMP:\d{8}T\d{6}Z$/m.test(a.replace(/\r/g, '')));
  const b = P.ics({ time: 'bad', now, url: '', title: 'x', desc: 'y' });
  assert.ok(!/^URL:/m.test(b.replace(/\r/g, '')), 'no URL on file://');
  assert.ok(b.split('\r\n').includes('DTSTART:20261231T200000'), 'bad time falls back to 20:00');
});

test('ics: long lines fold at 75 octets', () => {
  const desc = 'Đến giờ Trận tối: ôn nhanh, học một bài mới, đánh boss phỏng vấn (khoảng 30 phút). '.repeat(3);
  const a = P.ics({ time: '20:00', now: Date.now(), url: '', title: 'x', desc });
  a.split('\r\n').forEach(l => assert.ok(Buffer.byteLength(l, 'utf8') <= 75, 'line over 75 octets: ' + l));
  const unfolded = a.replace(/\r\n /g, '');
  assert.ok(unfolded.includes('DESCRIPTION:' + desc.replace(/,/g, '\\,')));
});

// ---------- part 1: Ôn nhanh (plan Task 6) ----------
const D = App.DAY, T0 = Date.UTC(2026, 11, 31);
const due = (id, track, daysLate) => ({ id, track, kind: 'lesson', due: T0 - daysLate * D });

test('pickReview: at most 4 lessons from at most 3 tracks, most overdue first', () => {
  const list = [due('lesson-a-001', 'a', 1), due('lesson-b-001', 'b', 9), due('lesson-c-001', 'c', 3),
    due('lesson-d-001', 'd', 7), due('lesson-a-002', 'a', 5), due('lesson-b-002', 'b', 2)];
  const got = P.pickReview(list);
  assert.deepStrictEqual(got.map(x => x.id), ['lesson-b-001', 'lesson-d-001', 'lesson-a-002', 'lesson-b-002']);
  assert.ok(new Set(got.map(x => x.track)).size <= 3);
  assert.strictEqual(list[0].id, 'lesson-a-001', 'input untouched');
});

test('pickReview: limits, ties keep input order, empty queue', () => {
  const list = [due('lesson-a-001', 'a', 2), due('lesson-b-001', 'b', 2), due('lesson-c-001', 'c', 2), due('lesson-a-002', 'a', 2)];
  assert.deepStrictEqual(P.pickReview(list).map(x => x.id), ['lesson-a-001', 'lesson-b-001', 'lesson-c-001', 'lesson-a-002']);
  assert.deepStrictEqual(P.pickReview(list, 2).map(x => x.id), ['lesson-a-001', 'lesson-b-001']);
  assert.deepStrictEqual(P.pickReview(list, 4, 1).map(x => x.id), ['lesson-a-001', 'lesson-a-002']);
  assert.deepStrictEqual(P.pickReview([]), []);
  assert.deepStrictEqual(P.pickReview(null), []);
});

test('gradeReview: 2/2 known, 1/2 review, 0/2 unknown', () => {
  assert.strictEqual(P.gradeReview(2), 'known');
  assert.strictEqual(P.gradeReview(1), 'review');
  assert.strictEqual(P.gradeReview(0), 'unknown');
  assert.strictEqual(P.gradeReview(1, 1), 'known');                  // a lesson with a single check question
  assert.strictEqual(P.gradeReview(0, 1), 'unknown');
});

test('pickChecks: 2 of the lesson check questions, rotating with progress n', () => {
  assert.deepStrictEqual(P.pickChecks(2, 1), [0, 1]);
  assert.deepStrictEqual(P.pickChecks(2, 5), [0, 1]);
  assert.deepStrictEqual(P.pickChecks(4, 0), [0, 1]);
  assert.deepStrictEqual(P.pickChecks(4, 1), [2, 3]);
  assert.deepStrictEqual(P.pickChecks(4, 2), [0, 1]);
  const seen = new Set();
  [1, 2, 3].forEach(n => {
    const p = P.pickChecks(3, n);
    assert.strictEqual(p.length, 2);
    assert.notStrictEqual(p[0], p[1]);
    p.forEach(i => { assert.ok(i >= 0 && i < 3); seen.add(i); });
  });
  assert.strictEqual(seen.size, 3, '3 reviews in a row cover all 3 questions');
  assert.notDeepStrictEqual(P.pickChecks(3, 1), P.pickChecks(3, 2));
  assert.deepStrictEqual(P.pickChecks(1, 3), [0]);
  assert.deepStrictEqual(P.pickChecks(0, 3), []);
  assert.deepStrictEqual(P.pickChecks(4, undefined), [0, 1]);
});

// ---------- part 2: Màn mới theo thẻ (plan Task 7) ----------
const SECTIONS = '### Transaction là gì\nMột {{@Transactional}} mở transaction khi vào method.\n\n' +
  '### Propagation\nREQUIRED dùng lại transaction đang có.\n\n### Liên hệ phỏng vấn\nKể lỗi self-invocation.';
const MORE = '\n\n### 📚 Tìm hiểu sâu hơn\n- 📘 [Spring transactions](https://docs.spring.io/spring-framework/reference/data-access/transaction.html)';

test('splitCards: intro + 3 sections → 4 cards in the authored order, the intro has heading ""', () => {
  const cards = P.splitCards('Mở đầu: vì sao cần transaction.\n\n' + SECTIONS);
  assert.deepStrictEqual(cards.map(c => c.heading), ['', 'Transaction là gì', 'Propagation', 'Liên hệ phỏng vấn']);
  assert.strictEqual(cards[0].md, 'Mở đầu: vì sao cần transaction.');
  assert.strictEqual(cards[2].md, 'REQUIRED dùng lại transaction đang có.');
  assert.ok(cards.every(c => !c.extra));
});

test('splitCards: no intro → 3 cards; a blank intro is no card', () => {
  assert.strictEqual(P.splitCards(SECTIONS).length, 3);
  assert.deepStrictEqual(P.splitCards('\n  \n' + SECTIONS).map(c => c.heading), ['Transaction là gì', 'Propagation', 'Liên hệ phỏng vấn']);
  assert.deepStrictEqual(P.splitCards(''), []);
  assert.deepStrictEqual(P.splitCards(null), []);
});

test('splitCards: a heading with no text under it is no card', () => {
  const cards = P.splitCards('### Cơ chế từng bước\n\n### Cơ chế từng bước\nBước 1.\n\n### Liên hệ phỏng vấn\n  ');
  assert.deepStrictEqual(cards, [{ heading: 'Cơ chế từng bước', md: 'Bước 1.' }]);
});

test('splitCards: "### 📚 Tìm hiểu sâu hơn" onwards is one extra card at the end', () => {
  const cards = P.splitCards('Mở đầu.\n\n' + SECTIONS + MORE + '\n### Không phải mục của tác giả\n- x');
  assert.strictEqual(cards.length, 5);
  const last = cards[4];
  assert.strictEqual(last.extra, true);
  assert.strictEqual(last.heading, '📚 Tìm hiểu sâu hơn');
  assert.ok(last.md.startsWith('- 📘 [Spring transactions]') && last.md.includes('### Không phải mục của tác giả'));
  assert.ok(cards.slice(0, 4).every(c => !c.extra));
});

test('splitCards: a "### " line inside a ~~~ block stays code', () => {
  const body = '### Cấu hình\nVí dụ:\n~~~yaml\n### comment trong yaml\nspring:\n  jpa: {}\n~~~\nHết.\n\n### Tiếp\nx';
  const cards = P.splitCards(body);
  assert.deepStrictEqual(cards.map(c => c.heading), ['Cấu hình', 'Tiếp']);
  assert.ok(cards[0].md.includes('### comment trong yaml') && cards[0].md.endsWith('Hết.'));
});

const CARDS = [
  { heading: '', md: 'Bài này nói về cơ sở dữ liệu.' },
  { heading: 'Transaction', md: 'Commit, rollback và ACID.' },
  { heading: 'Phân vùng dữ liệu', md: 'Chọn partition key đều tay.' },
  { heading: 'Index', md: 'B-tree giúp tìm nhanh.' },
];
const chk = (q, options) => ({ q, options: options || ['A1', 'B2', 'C3', 'D4'], answer: 0, explain: 'x' });

test('assignChecks: accent-insensitive match on words of 4+ letters', () => {
  const r = P.assignChecks(CARDS, [chk('Khi nào một transaction bị rollback?'), chk('Phan vung theo khoa nao la tot?')]);
  assert.deepStrictEqual(r, { byCard: { 1: [0], 2: [1] }, tail: [] });
});

test('assignChecks: no shared word → tail; words under 4 letters do not count', () => {
  const r = P.assignChecks(CARDS, [chk('SQL và JPA khác gì?', ['ORM', 'DB', 'API', 'JVM']), chk('Index B-tree tìm theo prefix?')]);
  assert.deepStrictEqual(r, { byCard: { 3: [1] }, tail: [0] });
});

test('assignChecks: each card takes at most 1 question, best score first, ties to the earlier question', () => {
  const cards = [{ heading: 'Rollback', md: 'transaction rollback commit' }, { heading: 'Isolation', md: 'isolation level transaction' }];
  const r = P.assignChecks(cards, [chk('transaction isolation level?'), chk('transaction rollback commit?'), chk('rollback transaction?')]);
  assert.deepStrictEqual(r, { byCard: { 0: [1], 1: [0] }, tail: [2] });
  const tie = P.assignChecks(cards.slice(0, 1), [chk('rollback là gì?'), chk('rollback là gì?')]);
  assert.deepStrictEqual(tie, { byCard: { 0: [0] }, tail: [1] });
});

test('assignChecks: the extra card never gets a question; same input → same result', () => {
  const cards = P.splitCards('### Propagation\nREQUIRED, REQUIRES_NEW.' + MORE);
  const checks = [chk('Đọc thêm spring transactions ở đâu?'), chk('REQUIRES_NEW tạo propagation mới?')];
  const a = P.assignChecks(cards, checks), b = P.assignChecks(cards, checks);
  assert.deepStrictEqual(a, { byCard: { 0: [1] }, tail: [0] });
  assert.deepStrictEqual(a, b);
  assert.deepStrictEqual(P.assignChecks(cards, []), { byCard: {}, tail: [] });
});

test('deck: each card then its question, re-read cards, the tail questions, the extra card last', () => {
  const cards = P.splitCards('Mở đầu.\n\n' + SECTIONS + MORE);
  const as = { byCard: { 1: [0], 3: [2] }, tail: [1] };
  assert.deepStrictEqual(P.deck(cards, as), [{ c: 0 }, { c: 1 }, { q: 0 }, { c: 2 }, { c: 3 }, { q: 2 }, { q: 1 }, { c: 4 }]);
  assert.deepStrictEqual(P.deck(cards, as, [2, 0]).slice(6), [{ c: 2, again: true }, { c: 0, again: true }, { q: 1 }, { c: 4 }]);
});

test('deck: a 2-check lesson asks 2 questions, a 0-check lesson is cards only (each card still has its recall)', () => {
  const cards = P.splitCards('Mở đầu.\n\n' + SECTIONS + MORE);
  const two = P.deck(cards, { byCard: { 1: [0] }, tail: [1] });
  assert.deepStrictEqual(two.filter(s => s.q != null).map(s => s.q), [0, 1]);
  assert.deepStrictEqual(two.filter(s => s.c != null).map(s => s.c), [0, 1, 2, 3, 4]);   // every card once, extra last
  assert.deepStrictEqual(P.deck(cards, P.assignChecks(cards, [])), [{ c: 0 }, { c: 1 }, { c: 2 }, { c: 3 }, { c: 4 }]);
});

test('comboMult: ×1, ×1.5 from 3 right in a row, ×2 from 5', () => {
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 9].map(P.comboMult), [1, 1, 1, 1.5, 1.5, 2, 2]);
});

test('levelEnd: new lesson +newLesson once; noHeart only with all hearts and a real status change (A2)', () => {
  const XP = App.game.XP, end = o => P.levelEnd(Object.assign({ fresh: true, progress: false, status: null, due: false, hearts: 3 }, o), XP);
  assert.deepStrictEqual(end({}), { known: true, n: XP.newLesson, h: XP.noHeart });
  assert.deepStrictEqual(end({ hearts: 2 }), { known: true, n: XP.newLesson, h: 0 });
  assert.deepStrictEqual(end({ hearts: 0 }), { known: true, n: XP.newLesson, h: 0 });
  // learned elsewhere after the part began (known, not due): nothing changes, nothing paid
  assert.deepStrictEqual(end({ progress: true, status: 'known' }), { known: false, n: 0, h: 0 });
  // not new (relearn of a review/unknown or due lesson): marked known again, never +newLesson
  assert.deepStrictEqual(end({ fresh: false, progress: true, status: 'unknown' }), { known: true, n: 0, h: XP.noHeart });
  assert.deepStrictEqual(end({ fresh: false, progress: true, status: 'known', due: true, hearts: 1 }), { known: true, n: 0, h: 0 });
  assert.deepStrictEqual(end({ fresh: true, progress: true, status: 'review' }).n, 0, 'progress since the part began: not new');
});

test('levelEnd relearn (T4811): marked known again, never +newLesson or +noHeart, even with 3 hearts', () => {
  const XP = App.game.XP, end = o => P.levelEnd(Object.assign({ fresh: false, relearn: true, progress: true, status: 'unknown', due: false, hearts: 3 }, o), XP);
  assert.deepStrictEqual(end({}), { known: true, n: 0, h: 0 });                        // review 0/2 → unknown → relearn → known
  assert.deepStrictEqual(end({ fresh: true, progress: false }), { known: true, n: 0, h: 0 }, 'relearn is never a new lesson');
  assert.deepStrictEqual(end({ status: 'known', due: true }), { known: true, n: 0, h: 0 });
  // known again elsewhere meanwhile (not due): no real state change, no second SRS write
  assert.deepStrictEqual(end({ status: 'known', due: false }), { known: false, n: 0, h: 0 });
});

test('relearnGain (T4811): a right answer pays part 2\'s gain, capped by what a clean review pays (A2)', () => {
  const XP = App.game.XP, g = o => P.relearnGain(Object.assign({ gain: XP.cardQ, paid: 0, asked: 2, reviewX: 0, status: 'unknown', due: false }, o), XP);
  assert.strictEqual(g({}), XP.cardQ);
  assert.strictEqual(g({ gain: 0 }), 0, 'wrong answer');
  assert.strictEqual(g({ paid: XP.cardQ }), XP.reviewQ * 2 - XP.cardQ);
  assert.strictEqual(g({ paid: XP.reviewQ * 2 }), 0, 'cap reached');
  assert.strictEqual(g({ gain: 10, paid: 7 }), XP.reviewQ * 2 - 7, 'a combo gain is cut at the cap');
  assert.strictEqual(g({ asked: 1 }), Math.min(XP.cardQ, XP.reviewQ));
  assert.strictEqual(g({ asked: 0 }), 0);
  assert.strictEqual(g({ reviewX: XP.reviewQ * 2 }), 0, 'the review paid its maximum already');
  assert.strictEqual(g({ status: 'known' }), 0, 'known again elsewhere: no state change left');
  assert.strictEqual(g({ status: 'known', due: true }), XP.cardQ, 'known but due: the relearn still changes it');
  assert.strictEqual(g({ status: null }), XP.cardQ);
});

test('relearnGain (T4811): failing a review then relearning never beats a clean review, whatever the answers', () => {
  const XP = App.game.XP, clean = XP.reviewQ * 2;
  // every answer pattern of a 4-question lesson, with part 2's combo gains
  for (let mask = 0; mask < 16; mask++) {
    let paid = 0, combo = 0;
    for (let i = 0; i < 4; i++) {
      const ok = !!(mask & (1 << i));
      const gain = ok ? Math.round(XP.cardQ * P.comboMult(++combo)) : (combo = 0);
      paid += P.relearnGain({ gain, paid, asked: 2, reviewX: 0, status: 'unknown', due: false }, XP);
    }
    assert.ok(paid <= clean, 'mask ' + mask + ': relearn paid ' + paid + ' > ' + clean);
    if (mask === 15) assert.strictEqual(paid, clean, 'all right: exactly what a clean review pays');
  }
});

// ---------- hands-on steps (spec 5.5, AGENTS.md section 19): schema guard, cards, deck, grading ----------
const ST = {
  predict: { id: 'step-t-001', lesson: 'lesson-t-001', heading: 'A', type: 'predict', prompt: 'In ra gì?', code: 'System.out.println(1 + 1);',
    options: ['2', '11', 'lỗi biên dịch', '1'], answer: 0, explain: 'x' },
  order: { id: 'step-t-002', lesson: 'lesson-t-001', heading: 'B', type: 'order', prompt: 'Sắp xếp', lines: ['a', 'b', 'c'], explain: 'x' },
  tapline: { id: 'step-t-003', lesson: 'lesson-t-001', heading: '', type: 'tapline', prompt: 'Dòng lỗi?', code: 'a\nb\nc\nd', bad: [2, 4], explain: 'x' },
  blank: { id: 'step-t-004', lesson: 'lesson-t-001', heading: 'A', type: 'blank', prompt: 'Điền', code: 'map.___(k, v); map.___(k);',
    blanks: [['put', 'PUT'], ['get', 'getOrDefault']], explain: 'x' },
};
const mod = (s, o) => Object.assign({}, s, o);

test('stepOk: a valid step of each type (predict with or without code)', () => {
  Object.keys(ST).forEach(k => assert.ok(P.stepOk(ST[k]), k));
  const noCode = mod(ST.predict, {});
  delete noCode.code;
  assert.ok(P.stepOk(noCode), 'predict code is optional');
  assert.ok(P.stepOk(mod(ST.order, { lines: ['1', '2', '3', '4', '5', '6', '7', '8'] })), '8 lines');
  assert.ok(P.stepOk(mod(ST.tapline, { bad: [4] })), 'bad = the last line');
});

test('stepOk: broken steps are rejected (never shown)', () => {
  const bad = {
    'not an object': null, 'no id': mod(ST.order, { id: '' }), 'no prompt': mod(ST.order, { prompt: undefined }), 'unknown type': mod(ST.order, { type: 'quiz' }),
    'predict 3 options': mod(ST.predict, { options: ['a', 'b', 'c'] }), 'predict empty option': mod(ST.predict, { options: ['a', ' ', 'c', 'd'] }),
    'predict answer 4': mod(ST.predict, { answer: 4 }), 'predict answer 1.5': mod(ST.predict, { answer: 1.5 }),
    'predict answer "1"': mod(ST.predict, { answer: '1' }), 'predict code not a string': mod(ST.predict, { code: 5 }),
    'order 2 lines': mod(ST.order, { lines: ['a', 'b'] }), 'order 9 lines': mod(ST.order, { lines: '123456789'.split('') }),
    'order empty line': mod(ST.order, { lines: ['a', '', 'c'] }), 'order no lines': mod(ST.order, { lines: 'a\nb\nc' }),
    'tapline bad 0': mod(ST.tapline, { bad: [0] }), 'tapline bad past the code': mod(ST.tapline, { bad: [5] }),
    'tapline bad twice the same': mod(ST.tapline, { bad: [2, 2] }), 'tapline no bad': mod(ST.tapline, { bad: [] }),
    'tapline 3 bad': mod(ST.tapline, { bad: [1, 2, 3] }), 'tapline bad "2"': mod(ST.tapline, { bad: ['2'] }), 'tapline no code': mod(ST.tapline, { code: null }),
    'blank 2 holes, 1 entry': mod(ST.blank, { blanks: [['put']] }), 'blank no hole': mod(ST.blank, { code: 'map.put(k, v);', blanks: [] }),
    'blank empty entry': mod(ST.blank, { blanks: [['put'], []] }), 'blank entry not strings': mod(ST.blank, { blanks: [['put'], ['get', 3]] }),
    'blank no code': mod(ST.blank, { code: undefined }),
  };
  Object.keys(bad).forEach(k => assert.strictEqual(P.stepOk(bad[k]), false, k));
});

const SCARDS = [{ heading: '', md: 'mở đầu' }, { heading: 'A', md: 'x' }, { heading: 'B', md: 'y' }, { heading: 'A', md: 'lặp tiêu đề' },
  { heading: '📚 Tìm hiểu sâu hơn', md: '- link', extra: true }];
const sAt = (id, heading, o) => mod(ST.order, Object.assign({ id, heading }, o));

test('attachSteps: exact heading to the first such card, "" = intro, orphans and the refs card → tail, file order kept', () => {
  const list = [sAt('s1', 'A'), sAt('s2', ''), sAt('s3', 'C'), sAt('s4', '📚 Tìm hiểu sâu hơn'), sAt('s5', 'B', { lines: ['x'] }),
    sAt('s6', 'A'), sAt('s7', 'B '), sAt('s1', 'B'), sAt('s8', 'b')];
  assert.deepStrictEqual(P.attachSteps(SCARDS, list), { byCard: { 0: ['s2'], 1: ['s1', 's6'] }, tail: ['s3', 's4', 's7', 's8'] });
  // no intro card: a '' step is an orphan; nothing in → nothing out
  assert.deepStrictEqual(P.attachSteps(SCARDS.slice(1), [sAt('s2', ''), sAt('s9', 'B')]), { byCard: { 1: ['s9'] }, tail: ['s2'] });
  assert.deepStrictEqual(P.attachSteps(SCARDS, []), { byCard: {}, tail: [] });
  assert.deepStrictEqual(P.attachSteps(null, null), { byCard: {}, tail: [] });
});

test('deck with steps: card, its steps, its question; re-read cards; orphan steps; tail questions; refs card last', () => {
  const cards = P.splitCards('Mở đầu.\n\n' + SECTIONS + MORE);
  const as = { byCard: { 1: [0], 3: [2] }, tail: [1] }, sp = { byCard: { 1: ['s-a', 's-b'], 2: ['s-c'], 4: ['s-x'] }, tail: ['s-t'] };
  assert.deepStrictEqual(P.deck(cards, as, [2], sp), [{ c: 0 }, { c: 1 }, { s: 's-a' }, { s: 's-b' }, { q: 0 }, { c: 2 }, { s: 's-c' }, { c: 3 }, { q: 2 },
    { c: 2, again: true }, { s: 's-t' }, { q: 1 }, { c: 4 }], 'a step on the refs card (4) is never played');
  // without steps (or none attached): exactly the deck of today
  assert.deepStrictEqual(P.deck(cards, as, [2], undefined), P.deck(cards, as, [2]));
  assert.deepStrictEqual(P.deck(cards, as, [2], { byCard: {}, tail: [] }), P.deck(cards, as, [2]));
  assert.deepStrictEqual(P.deck(cards, as, null, null), [{ c: 0 }, { c: 1 }, { q: 0 }, { c: 2 }, { c: 3 }, { q: 2 }, { q: 1 }, { c: 4 }]);
});

test('normBlank / blankRight: spaces and case ignored, any accepted answer, an empty hole is wrong', () => {
  assert.strictEqual(P.normBlank(' Map . of ( ) '), 'map.of()');
  assert.strictEqual(P.normBlank('\tPUT\n'), 'put');
  assert.strictEqual(P.normBlank(null), '');
  assert.strictEqual(P.normBlank(undefined), '');
  assert.deepStrictEqual(P.blankRight(ST.blank, [' P u T', 'getordefault']), [true, true]);
  assert.deepStrictEqual(P.blankRight(ST.blank, ['put', 'post']), [true, false]);
  assert.deepStrictEqual(P.blankRight(ST.blank, ['', 'get']), [false, true]);
  assert.deepStrictEqual(P.blankRight(ST.blank, ['post']), [false, false], 'a missing value is wrong');
  assert.deepStrictEqual(P.blankRight(mod(ST.blank, { blanks: [[''], ['get']] }), ['  ', 'get']), [false, true], 'an empty accepted answer never matches');
  assert.deepStrictEqual(P.blankRight(null, ['x']), []);
});

test('orderShuffle: a permutation, the same for the same seed, never the identity (n = 2..8, 250 seeds each)', () => {
  for (let n = 2; n <= 8; n++) {
    const seen = new Set();
    for (let i = 0; i < 250; i++) {
      const seed = 'step-core-' + String(i).padStart(3, '0'), p = P.orderShuffle(n, seed);
      assert.deepStrictEqual(p.slice().sort((a, b) => a - b), Array.from({ length: n }, (x, k) => k), 'permutation ' + n + ' ' + seed);
      assert.ok(p.some((v, k) => v !== k), 'identity for n=' + n + ' ' + seed);
      assert.deepStrictEqual(P.orderShuffle(n, seed), p, 'deterministic');
      seen.add(p.join());
    }
    if (n >= 4) assert.ok(seen.size >= 20, 'n=' + n + ': only ' + seen.size + ' different orders');
  }
  assert.deepStrictEqual(P.orderShuffle(2, 'x'), [1, 0]);
  assert.deepStrictEqual(P.orderShuffle(1, 'x'), [0]);
  assert.deepStrictEqual(P.orderShuffle(0, 'x'), []);
  assert.deepStrictEqual(P.orderShuffle(3, undefined), P.orderShuffle(3, ''));
});

test('orderRight / taplineRight', () => {
  assert.strictEqual(P.orderRight([0, 1, 2]), true);
  assert.strictEqual(P.orderRight([0, 1, 2], 3), true);
  assert.strictEqual(P.orderRight([0, 1], 3), false, 'not every line placed');
  assert.strictEqual(P.orderRight([0, 2, 1]), false);
  assert.strictEqual(P.orderRight([1, 0, 2]), false);
  assert.strictEqual(P.orderRight([]), false);
  assert.strictEqual(P.orderRight(null), false);
  assert.strictEqual(P.taplineRight(ST.tapline, [4, 2]), true, 'order does not matter');
  assert.strictEqual(P.taplineRight(ST.tapline, [2, 4, 2]), true, 'repeats do not matter');
  assert.strictEqual(P.taplineRight(ST.tapline, ['2', '4']), true);
  assert.strictEqual(P.taplineRight(ST.tapline, [2]), false);
  assert.strictEqual(P.taplineRight(ST.tapline, [2, 4, 1]), false);
  assert.strictEqual(P.taplineRight(ST.tapline, [1, 3]), false);
  assert.strictEqual(P.taplineRight(ST.tapline, [2, 3]), false, 'as many lines, one of them right');
  assert.strictEqual(P.taplineRight(ST.tapline, [1, 4]), false);
  assert.strictEqual(P.taplineRight(ST.tapline, null), false);
  assert.strictEqual(P.taplineRight(mod(ST.tapline, { bad: [3] }), [3]), true);
});

// weekNights (T4817): days Monday..today with daily[day].play > 0
const played = keys => Object.fromEntries(keys.map(k => [k, { play: 1, xp: 30 }]));

test('weekNights: mid-week counts this Monday..today only (not last Sunday, not later days)', () => {
  // 2027-01-06 is a Wednesday: Monday 2027-01-04
  const d = played(['2027-01-03', '2027-01-04', '2027-01-06', '2027-01-07', '2027-01-11']);
  assert.strictEqual(P.weekNights(d, '2027-01-06'), 2);
  assert.strictEqual(P.weekNights(d, '2027-01-04'), 1, 'Monday: only today');
  assert.strictEqual(P.weekNights(d, '2027-01-05'), 1, 'Tuesday without a run');
});

test('weekNights: Sunday counts the whole week Monday..Sunday (7 days)', () => {
  const d = played(['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10']);
  assert.strictEqual(P.weekNights(d, '2027-01-10'), 7);
  assert.strictEqual(P.weekNights(d, '2027-01-11'), 0, 'the next Monday starts a new week');
});

test('weekNights: a week across the new year (Mon 2026-12-28 .. Sun 2027-01-03)', () => {
  const d = played(['2026-12-27', '2026-12-28', '2026-12-31', '2027-01-01', '2027-01-03']);
  assert.strictEqual(P.weekNights(d, '2027-01-01'), 3, 'Friday 1/1: 28, 31 and 1/1; Sunday 27/12 is last week');
  assert.strictEqual(P.weekNights(d, '2027-01-03'), 4, 'Sunday 3/1');
  assert.strictEqual(P.weekNights(d, '2026-12-31'), 2);
  assert.strictEqual(P.weekNights(d, '2026-12-27'), 1, 'Sunday 27/12 ends the previous week');
});

test('weekNights: days without a run do not count (play 0, missing, other activity only); bad input → 0', () => {
  const d = { '2027-01-04': { play: 0, xp: 50 }, '2027-01-05': { review: 3, known: 1 }, '2027-01-06': { play: 2 }, '2027-01-07': null };
  assert.strictEqual(P.weekNights(d, '2027-01-07'), 1);
  assert.strictEqual(P.weekNights({}, '2027-01-07'), 0);
  assert.strictEqual(P.weekNights(null, '2027-01-07'), 0);
  assert.strictEqual(P.weekNights(d, ''), 0);
  assert.strictEqual(P.weekNights(d, 'abc'), 0);
  assert.strictEqual(P.weekNights(d, '2027-02-30'), 0, 'not a real day');
  // Date.parse rolls 30/2 over to Tuesday 2/3: without the day-key check it would count that week's runs
  assert.strictEqual(P.weekNights(played(['2027-03-01', '2027-03-02']), '2027-02-30'), 0, '30/2 is not 2/3');
  assert.strictEqual(P.weekNights(d, undefined), 0);
});

test('weekNights: same count in every time zone, DST weeks included', () => {
  // Node keeps the last zone set even after delete process.env.TZ: restore the zone itself, or the later tests would
  // run in the last one of the list
  const tz0 = process.env.TZ, zone0 = Intl.DateTimeFormat().resolvedOptions().timeZone, off0 = new Date(2027, 0, 1).getTimezoneOffset();
  // Asia/Jerusalem springs forward on Friday 26/3/2027 (mid-week): a walk back from local midnight would shift a day
  const d = played(['2027-03-08', '2027-03-10', '2027-03-13', '2027-03-14', '2027-03-22', '2027-03-26', '2027-03-27', '2027-03-28',
    '2027-11-01', '2027-11-07', '2026-12-28', '2027-01-01']);
  const cases = [['2027-03-14', 4], ['2027-03-27', 3], ['2027-03-28', 4], ['2027-11-07', 2], ['2027-01-03', 2], ['2027-03-09', 1]];
  try {
    ['UTC', 'Asia/Ho_Chi_Minh', 'America/New_York', 'America/Los_Angeles', 'Europe/Berlin', 'Asia/Jerusalem', 'Australia/Lord_Howe',
      'Pacific/Kiritimati', 'Pacific/Pago_Pago']
      .forEach(tz => {
        process.env.TZ = tz;
        cases.forEach(([k, n]) => assert.strictEqual(P.weekNights(d, k), n, tz + ' ' + k));
        assert.strictEqual(P.weekNights(d, App.dayKey(Date.parse('2027-03-14T12:00'))), 4, tz + ' today from App.dayKey');
      });
  } finally { process.env.TZ = tz0 || zone0; }
  assert.strictEqual(new Date(2027, 0, 1).getTimezoneOffset(), off0, 'time zone restored');
});

test('bossPick: first related question in the bank, a not-known one first', () => {
  const bank = { 'spring-003': { topic: 'spring' }, 'spring-007': { topic: 'spring' }, 'tx-002': { topic: 'tx' } };
  const rowOf = id => bank[id], st = { 'spring-003': 'known' }, statusOf = id => st[id] || null;
  const rel = ['lesson-spring-002', 'bug-004', 'spring-003', 'clean-001', 'spring-007', 'tx-002'];
  assert.strictEqual(P.bossPick(rel, rowOf, statusOf), 'spring-007');          // lesson/bug skipped, known skipped, clean-001 not in the bank
  assert.strictEqual(P.bossPick(rel, rowOf, () => 'known'), 'spring-003');     // all known: the first one anyway
  assert.strictEqual(P.bossPick(['lesson-x-001', 'bug-001', 'nope-001'], rowOf, statusOf), '');
  assert.strictEqual(P.bossPick(undefined, rowOf, statusOf), '');
});

test('selfGrade: 4-5 known, 3 review, 1-2 unknown (as mock)', () => {
  assert.deepStrictEqual([1, 2, 3, 4, 5].map(P.selfGrade), ['unknown', 'unknown', 'review', 'known', 'known']);
});

test('brief: the "Tóm tắt:" paragraph, after a "seen" note, up to a blank line or heading', () => {
  const a = '> 🎯 **Đã gặp ở phỏng vấn thật:** X (2025)\n\n**Tóm tắt:** dùng {{@Transactional}} ở tầng service,\nkhông gọi nội bộ.\n\n### Cơ chế\nproxy…';
  assert.strictEqual(P.brief(a), '**Tóm tắt:** dùng {{@Transactional}} ở tầng service,\nkhông gọi nội bộ.');
  assert.strictEqual(P.brief('**Summary:** use a pool.\n### Why\nx'), '**Summary:** use a pool.');
  assert.strictEqual(P.brief('**Tóm tắt:** một dòng'), '**Tóm tắt:** một dòng');
  assert.strictEqual(P.brief('### Cơ chế\nkhông có tóm tắt'), '');
  assert.strictEqual(P.brief(undefined), '');
});

test('interviewPart: the "### Liên hệ phỏng vấn" section(s), never the refs card; "" without one', () => {
  const body = 'Mở đầu\n### Cơ chế\nproxy\n### Liên hệ phỏng vấn\n- Hỏi: vì sao self-invocation?\n### Liên hệ phỏng vấn (thêm)\n- Hỏi: propagation?\n' +
    '### 📚 Tìm hiểu sâu hơn\n### Liên hệ phỏng vấn\n- link';
  assert.strictEqual(P.interviewPart(body), '- Hỏi: vì sao self-invocation?\n\n- Hỏi: propagation?');
  assert.strictEqual(P.interviewPart('### Cơ chế\nproxy\n### Liên hệ phỏng vấn'), '');   // a heading with nothing under it
  assert.strictEqual(P.interviewPart(''), '');
});

// ---------- bản đồ track (plan Task 11) ----------
test('chapters: chặng 45 bài (path-08) → 6 chương, mỗi chương 7–8, tổng 45', () => {
  const p8 = P.chapters(lite, PATH).filter(c => c.stage === 'path-08');
  assert.strictEqual(p8.length, 6, 'số chương của path-08: ' + p8.length);
  assert.strictEqual(p8.reduce((s, c) => s + c.lessons.length, 0), 45, 'tổng bài');
  assert.ok(p8.every(c => c.lessons.length >= 7 && c.lessons.length <= 8), 'kích thước chương: ' + JSON.stringify(p8.map(c => c.lessons.length)));
  assert.ok(p8.every(c => c.id.startsWith('path-08-c') && c.title.indexOf('· Chương') >= 0));
});

test('chapters: chặng 8 bài (path-18) → 1 chương; chặng 6 bài (path-28) → 1 chương', () => {
  const chs = P.chapters(lite, PATH);
  const p18 = chs.filter(c => c.stage === 'path-18');
  const p28 = chs.filter(c => c.stage === 'path-28');
  assert.strictEqual(p18.length, 1); assert.strictEqual(p18[0].lessons.length, 8);
  assert.strictEqual(p28.length, 1); assert.strictEqual(p28[0].lessons.length, 6);
});

test('chapters: bài ngoài lộ trình track collections (11 bài) → 2 chương 5–8, không bao giờ locked', () => {
  const chs = P.chapters(lite, PATH);
  const coll = chs.filter(c => c.track === 'collections');
  assert.strictEqual(coll.length, 2, 'số chương collections ngoài lộ trình: ' + coll.length);
  assert.strictEqual(coll.reduce((s, c) => s + c.lessons.length, 0), 11, 'tổng bài collections');
  assert.ok(coll.every(c => c.lessons.length >= 5 && c.lessons.length <= 8 && c.stage === null && c.locked === false));
  // id deterministik và không trùng
  const ids = chs.map(c => c.id); assert.strictEqual(new Set(ids).size, ids.length, 'id chương trùng');
});

test('chapters: cắt đều nhau (14 bài → 7/7; 17 bài → 6/6/5; 9 bài → 1 chương 9 vì không chia 5–8 được)', () => {
  const c14 = P.cutLessons(['l-1','l-2','l-3','l-4','l-5','l-6','l-7','l-8','l-9','l-10','l-11','l-12','l-13','l-14']);
  assert.deepStrictEqual(c14.map(g => g.length), [7, 7]);
  const c17 = P.cutLessons(['l-1','l-2','l-3','l-4','l-5','l-6','l-7','l-8','l-9','l-10','l-11','l-12','l-13','l-14','l-15','l-16','l-17']);
  assert.deepStrictEqual(c17.map(g => g.length), [6, 6, 5]);
  const c9 = P.cutLessons(['l-1','l-2','l-3','l-4','l-5','l-6','l-7','l-8','l-9']);
  assert.deepStrictEqual(c9.map(g => g.length), [9]);
  const c8 = P.cutLessons(['l-1','l-2','l-3','l-4','l-5','l-6','l-7','l-8']);
  assert.deepStrictEqual(c8.map(g => g.length), [8]);
  const c1 = P.cutLessons(['l-1']); assert.deepStrictEqual(c1.map(g => g.length), [1]);
  assert.deepStrictEqual(P.cutLessons([]), []);
});

test('pickBoss: bug qua RELATED xếp theo số bài trỏ tới, bỏ bug hub', () => {
  const REL = { 'lesson-x-1': ['bug-a', 'bug-hub', 'bug-z'], 'lesson-x-2': ['bug-a', 'bug-hub'], 'lesson-x-3': ['bug-hub'] };
  const liteBugs = [['bug-a', 'Bug A', 'mid', []], ['bug-z', 'Bug Z', 'senior', []], ['bug-hub', 'Hub', 'mid', []]];
  const ch = { lessons: ['lesson-x-1', 'lesson-x-2', 'lesson-x-3'], track: '' };
  assert.deepStrictEqual(P.pickBoss(ch, REL, liteBugs, new Set(['bug-hub'])), { kind: 'bug', id: 'bug-a' });   // bug-a 2 phiếu > bug-z 1, hub bỏ
  assert.deepStrictEqual(P.pickBoss(ch, REL, liteBugs, new Set(['bug-a', 'bug-z', 'bug-hub'])), null);          // hết ứng viên
});

test('pickBoss: fallback bug có topic trùng track từ lite bug rows', () => {
  const liteBugs = [['bug-t', 'Bug Track', 'mid', ['spring']], ['bug-x', 'Bug X', 'mid', ['core']], ['bug-h', 'Hub', 'mid', ['spring']]];
  const ch = { lessons: [], track: 'spring' };
  assert.deepStrictEqual(P.pickBoss(ch, {}, liteBugs, new Set()), { kind: 'bug', id: 'bug-t' });
  assert.deepStrictEqual(P.pickBoss(ch, {}, liteBugs, new Set(['bug-t'])), { kind: 'bug', id: 'bug-h' });     // bug-t là hub → lấy bug-h
  assert.deepStrictEqual(P.pickBoss(ch, {}, liteBugs, new Set(['bug-t', 'bug-h'])), null);                     // hết ứng viên track spring
});

test('pickBoss: track patterns → kata window.CLEAN', () => {
  const old = window.CLEAN; window.CLEAN = [{ id: 'clean-001', title: 'Kata X' }];
  try {
    assert.deepStrictEqual(P.pickBoss({ lessons: [], track: 'patterns' }, {}, [], new Set()), { kind: 'clean', id: 'clean-001' });
  } finally { window.CLEAN = old; }
});

test('pickBoss: chương không có ứng viên → null', () => {
  assert.deepStrictEqual(P.pickBoss({ lessons: [], track: 'nowhere' }, {}, [], new Set()), null);
  assert.deepStrictEqual(P.pickBoss(undefined, {}, [], new Set()), null);
});

test('hubs: bug xuất hiện ở > 5 chặng là hub, đúng 5 không phải', () => {
  const PATH6 = [ { lessons: ['a'] }, { lessons: ['b'] }, { lessons: ['c'] }, { lessons: ['d'] }, { lessons: ['e'] }, { lessons: ['f'] } ];
  const REL6 = { a:['bug-h1'], b:['bug-h1'], c:['bug-h1'], d:['bug-h1'], e:['bug-h1'], f:['bug-h1'] };
  assert.ok(P.hubs(REL6, PATH6).has('bug-h1'), '6 chặng → hub');
  const REL5 = { a:['bug-h2'], b:['bug-h2'], c:['bug-h2'], d:['bug-h2'], e:['bug-h2'] };
  assert.ok(!P.hubs(REL5, PATH6).has('bug-h2'), '5 chặng → không hub');
  assert.deepStrictEqual(P.hubs({}, []), new Set(), 'không có chặng → không hub');
});

test('hubs (dữ liệu thật): các bug rải khắp (>5 chặng) là hub, đúng 5 không phải', () => {
  const h = P.hubs(RELATED, PATH);
  ['bug-017', 'bug-019', 'bug-033', 'bug-080'].forEach(id => assert.ok(h.has(id), id + ' phải là hub'));
  assert.ok(!h.has('bug-050'), 'bug-050 đúng 5 chặng, không phải hub');
  assert.ok(!h.has('bug-058'), 'bug-058 đúng 5 chặng, không phải hub');
});

test('chapterState: done khi mọi bài known, ready nếu có bài chưa known', () => {
  window.PATH = [{ id: 'stage-1', lessons: ['lesson-a-001', 'lesson-a-002'], requires: [] }];
  try {
    const ch = { id: 'stage-1-c1', lessons: ['lesson-a-001', 'lesson-a-002'], stage: 'stage-1', track: '' };
    assert.strictEqual(P.chapterState(ch, { 'lesson-a-001': { s: 'known' }, 'lesson-a-002': { s: 'known' } }, null), 'done');
    assert.strictEqual(P.chapterState(ch, { 'lesson-a-001': { s: 'known' }, 'lesson-a-002': { s: 'review' } }, null), 'ready');
    assert.strictEqual(P.chapterState(ch, {}, null), 'ready');
  } finally { window.PATH = PATH; }
});

test('chapterState: locked kế thừa requires chưa xong của chặng cha', () => {
  window.PATH = [
    { id: 'stage-1', lessons: ['lesson-a-001'], requires: [] },
    { id: 'stage-2', lessons: ['lesson-b-001'], requires: ['stage-1'] },
  ];
  try {
    const ch = { id: 'stage-2-c1', lessons: ['lesson-b-001'], stage: 'stage-2', track: '' };
    assert.strictEqual(P.chapterState(ch, { 'lesson-a-001': { s: 'unknown' }, 'lesson-b-001': { s: 'unknown' } }, null), 'locked');
    assert.strictEqual(P.chapterState(ch, { 'lesson-a-001': { s: 'known' }, 'lesson-b-001': { s: 'unknown' } }, null), 'ready');
    assert.strictEqual(P.chapterState(ch, { 'lesson-a-001': { s: 'known' }, 'lesson-b-001': { s: 'known' } }, null), 'done');
  } finally { window.PATH = PATH; }
});

test('chapterState: current khi id khớp cur, ready nếu không', () => {
  window.PATH = [{ id: 'stage-1', lessons: ['lesson-a-001'], requires: [] }];
  try {
    const ch = { id: 'stage-1-c1', lessons: ['lesson-a-001'], stage: 'stage-1', track: '' };
    assert.strictEqual(P.chapterState(ch, {}, 'stage-1-c1'), 'current');
    assert.strictEqual(P.chapterState(ch, {}, 'other'), 'ready');
  } finally { window.PATH = PATH; }
});

// ---------- the view on a minimal fake DOM (real lessons-collections.js, identity shuffle) ----------
// stage.querySelector('[data-act="a"], [data-act="b"]') gives the first match in document order, as a browser does:
// each part is [attr] / [attr="v"] / .class conditions on one tag, :not([disabled]) skips disabled tags; the element
// has the tag's data-* as dataset, click() clicks it, focus() makes it D.focus (lost when the stage is rewritten).
// querySelectorAll('[data-hole]') gives D.holes (the blanks' inputs, as the test filled them). D.enter() is a browser's
// Enter: the view's key handler first, then (not prevented, focus on a button) the native click of that button.
function fakeDom() {
  const D = { root: '', stage: '', click: null, key: null, holes: [], focus: null };
  const el = extra => Object.assign({ dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, focus() {}, scrollIntoView() {},
    getBoundingClientRect: () => ({ top: 0 }), querySelector: () => null, querySelectorAll: () => [] }, extra);
  const act = (a, data) => D.click({ target: { closest: () => ({ dataset: Object.assign({}, data, { act: a }) }) } });
  const matches = (tag, part) => {
    if (part.includes(':not([disabled])') && /\sdisabled[\s>]/.test(tag)) return false;
    const p = part.replace(':not([disabled])', '');
    return [...p.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)].every(m => tag.includes(' ' + m[1] + (m[2] == null ? '' : '="' + m[2] + '"'))) &&
      [...p.matchAll(/\.([\w-]+)/g)].every(m => new RegExp('class="(?:[^"]*\\s)?' + m[1] + '(?:\\s[^"]*)?"').test(tag));
  };
  // every tag matching one part of sel, in document order, as elements
  const all = sel => {
    const parts = sel.split(',').map(x => x.trim()), out = [], re = /<[a-z][^<>]*>/g;
    for (let m; (m = re.exec(D.stage));) {
      if (!parts.some(part => matches(m[0], part))) continue;
      const tag = m[0], dataset = {};
      for (const d of tag.matchAll(/\sdata-([\w-]+)="([^"]*)"/g)) dataset[d[1]] = d[2];
      out.push(el({ dataset, click: () => act(dataset.act, dataset),
        focus: () => { D.focus = { act: dataset.act || (dataset.opt != null ? 'opt' : null), data: dataset, sel }; } }));
    }
    return out;
  };
  const stage = el({
    querySelectorAll: sel => (sel === '[data-hole]' ? D.holes : all(sel)),
    querySelector(sel) {
      if (sel === '.pl-explain') return { set innerHTML(v) { D.stage += v; } };
      if (sel === '.pl-ls-top') return { set innerHTML(v) { /* HUD */ } };
      return all(sel)[0] || null;
    },
  });
  Object.defineProperty(stage, 'innerHTML', { get: () => D.stage, set: v => { D.stage = v; D.focus = null; } });
  const root = el({ querySelector: sel => (sel === '.pl-stage' ? stage : null), contains: () => true,
    addEventListener: (t, f) => { if (t === 'click') D.click = f; }, removeEventListener() {} });
  Object.defineProperty(root, 'innerHTML', { get: () => D.root, set: v => { D.root = v; D.stage = ''; D.focus = null; } });
  D.el = root;
  D.act = act;
  D.has = a => D.stage.includes('data-act="' + a + '"');
  D.press = k => D.key({ key: k, target: null, preventDefault() {} });
  D.enter = () => {
    const f = D.focus, btn = !!(f && f.act);
    let stop = false;
    D.key({ key: 'Enter', target: btn ? { closest: () => ({}) } : null, preventDefault() { stop = true; } });
    if (btn && !stop) act(f.act, f.data);
  };
  return D;
}
const tick = async () => { for (let i = 0; i < 8; i++) await new Promise(r => setImmediate(r)); };

async function viewTests() {
  const S = App.store, G = App.game, today = App.dayKey(Date.now()), D = fakeDom(), shuffle = App.shuffle, onKey = App.onKey;
  const ses = () => JSON.parse(localStorage.getItem('sjp.play.session'));
  const xpLog = () => +(S.data.daily[today] || {}).xp || 0;   // XP the game awarded today (not the derived outside XP)
  const lesson = id => App.lessons().find(x => x.id === id);
  const onScreen = id => lesson(id).check.find(c => D.stage.includes(App.md(c.q)));
  // the hands-on step on screen (window.LESSON_STEPS), null on a card or check question
  const stepOn = () => { const m = /data-step="([^"]+)"/.exec(D.stage); return m ? window.LESSON_STEPS.find(s => App.esc(s.id) === m[1]) : null; };
  // answer a step as a player would, right or wrong (identity shuffle: predict options keep their order)
  function answerStep(st, right) {
    if (st.type === 'predict') D.act('opt', { opt: String(right ? st.answer : (st.answer + 1) % 4) });
    else if (st.type === 'order') {
      const idx = st.lines.map((x, i) => i);
      (right ? idx : [1, 0].concat(idx.slice(2))).forEach(i => D.act('st-pick', { i: String(i) }));
      D.act('st-check');
    } else if (st.type === 'tapline') {
      const all = st.code.split('\n').map((x, i) => i + 1);
      (right ? st.bad : all.filter(n => st.bad.indexOf(n) < 0).slice(0, st.bad.length)).forEach(n => D.act('st-line', { n: String(n) }));
      D.act('st-check');
    } else {
      D.holes = st.blanks.map(b => ({ value: right ? b[0] : 'zzz', addEventListener() {} }));
      D.act('st-check');
    }
  }
  // the question or step on screen, right or wrong
  function answerOne(id, right) {
    const st = stepOn();
    if (st) { answerStep(st, right); return; }
    const c = onScreen(id);
    D.act('opt', { opt: String(right ? c.answer : (c.answer + 1) % c.options.length) });
  }
  const asking = () => (D.has('opt') || !!stepOn()) && !D.has('ls-go');   // a question or step waits for its answer
  // part 2's cards until the end screen: flip / got it, every question and step right (or wrong), Enter where a player would
  async function playCards(id, right, end) {
    for (let guard = 0; !D.has(end || 'ls-back') && guard < 300; guard++) {
      if (asking()) answerOne(id, right); else D.press('Enter');
    }
    assert.ok(D.has(end || 'ls-back'), 'the level ends on its summary: ' + D.stage.slice(0, 200));
  }
  function failReview(id) {
    for (let k = 0; k < 2; k++) {
      const c = lesson(id).check[ses().review.q[id][k]];
      D.act('opt', { opt: String((c.answer + 1) % c.options.length) });
      if (k === 0) D.act('rv-next');
    }
  }
  App.shuffle = a => a.slice();
  App.onKey = fn => { D.key = fn; return () => { D.key = null; }; };
  let off = null, marked = 0, cleanZ = () => {};
  const need = App.need, hasData = App.hasData;
  const markSeen = G.markSeen;
  G.markSeen = ids => { marked++; return markSeen(ids); };
  try {
    S.data.prefs.gameGoal = 200;   // no goal bonus in the XP counts below
    S.data.daily[today] = Object.assign(S.data.daily[today] || {}, { play: 1 });
    const A = 'lesson-collections-001', B = 'lesson-collections-002', now = Date.now();
    [A, B].forEach((id, i) => { S.data.progress[id] = { s: 'review', n: 0, iv: 2, ef: 2.5, t: now - 5 * App.DAY, due: App.startOfDay(now) - (3 - i) * App.DAY }; });
    S.save();

    await atest('view home (T4817): the week line and the 12 badges, no markSeen', async () => {
      off = playView.render(D.el, []);
      const n = P.weekNights(S.data.daily, today);
      assert.ok(n >= 1 && D.root.includes(App.esc(App.t('play.week', { n, m: 5 }))), 'week line');
      assert.strictEqual((D.root.match(/<li class="pl-bdg-i/g) || []).length, 12);
      assert.strictEqual(marked, 0, 'the home screen never marks badges seen');
    });

    await atest('view relearn (T4811): 0/2 → cards → reload resumes, no double pay → capped XP, known, back to part 1', async () => {
      D.act('start');
      await tick();
      assert.deepStrictEqual(ses().review.ids, [A, B]);
      failReview(A);
      assert.strictEqual(S.getStatus(A), 'unknown');
      assert.ok(D.has('rv-relearn') && !D.stage.includes('#/learn/' + A + '"'), 'relearn button, not the #/learn link');
      const x0 = xpLog();
      D.press('r');
      await tick();
      assert.strictEqual(ses().review.on, A);
      assert.strictEqual(ses().part, 1, 'still part 1');
      assert.deepStrictEqual(ses().lesson, {}, 'part 2 state untouched');
      assert.ok(D.has('ls-quit'), 'a way back midway');
      for (let guard = 0; !asking() && guard < 50; guard++) D.press('Enter');   // cards read: 0 XP
      assert.strictEqual(xpLog(), x0, 'card reads pay nothing in a relearn');
      answerOne(A, true);   // the first question or hands-on step (lesson-collections-001 has steps in steps-collections.js)
      const paid = ses().review.rl[A].xp;
      assert.strictEqual(paid, G.XP.cardQ);
      off(); off = playView.render(D.el, []);   // reload
      D.act('start');
      await tick();
      assert.strictEqual(ses().review.on, A, 'a reload resumes the relearn');
      assert.strictEqual(ses().review.rl[A].xp, paid, 'the answer before the reload is not paid twice');
      await playCards(A, true);
      assert.deepStrictEqual(ses().review.rl[A].bonus, { n: 0, h: 0 }, 'no +newLesson, no +noHeart');
      assert.strictEqual(xpLog() - x0, G.XP.reviewQ * 2, 'every answer right: exactly a clean review');
      assert.strictEqual(S.getStatus(A), 'known');
      D.press('Enter');
      await tick();
      assert.strictEqual(ses().review.on, '');
      assert.ok(D.has('opt') && D.stage.includes(App.esc(lesson(B).title)), 'back at the next review lesson');
    });

    await atest('view relearn (T4811): left midway, resumed from the summary; known elsewhere → 0 XP, no second SRS write', async () => {
      failReview(B);
      S.setStatus(B, 'known');   // another tab
      const n0 = S.data.progress[B].n, x0 = xpLog();
      D.act('rv-relearn', { id: B });
      await tick();
      D.act('ls-quit');
      assert.strictEqual(ses().review.on, '');
      assert.ok(D.has('rv-relearn') && D.has('next'), 'the summary offers the relearn again');
      assert.ok(D.stage.includes(App.esc(App.t('play.rv.relearned'))), 'A is relearned');
      D.act('rv-relearn', { id: B });
      await tick();
      await playCards(B, true);
      assert.strictEqual(xpLog(), x0, 'no state change left: no XP');
      assert.strictEqual(S.data.progress[B].n, n0, 'no second SRS write');
      D.press('Enter');
      await tick();
      assert.ok(!D.has('rv-relearn') && D.has('next'), 'summary: both relearned');
      assert.ok(D.stage.includes('<p class="pl-rv-xp"><span class="badge accent">' + App.esc(App.t('play.rv.xp', { n: G.XP.reviewQ * 2 }))),
        'the part 1 XP line counts the relearn XP');
      assert.strictEqual(ses().part, 1);
      assert.strictEqual(ses().xp, G.XP.reviewQ * 2, 'the session counts the relearn XP');
    });

    // ---------- part 2 with hands-on steps (T4802): a made-up lesson of track 'zz' and its steps file (a fake group) ----------
    const Z = 'lesson-zz-001', M = window.DATA_MANIFEST, XP = G.XP, ZG = 'st:steps-zz.js';
    const ZL = { id: Z, track: 'zz', order: 1, title: 'Bài thử steps', level: 'mid', minutes: 10, goals: ['a', 'b'], exercises: [], check: [],
      body: 'Mở đầu về HashMap.\n\n### Bucket và hash\nhashCode chọn bucket.\n\n### Resize\nBảng gấp đôi khi vượt load factor.\n\n### Liên hệ phỏng vấn\nKể về resize.' };
    const ZS = [
      { id: 'step-zz-001', lesson: Z, heading: 'Bucket và hash', type: 'predict', prompt: 'Đoán kết quả **in ra**.',
        code: 'Map<String, Integer> m = new HashMap<>();\nm.put("a", 1);\nSystem.out.println(m.get("b"));',
        options: ['1', '0', 'null', 'NullPointerException'], answer: 2, explain: 'Khóa không có: {{get}} trả null.' },
      { id: 'step-zz-002', lesson: Z, heading: 'Resize', type: 'order', prompt: 'Sắp xếp các bước resize.',
        lines: ['size vượt threshold', 'cấp mảng gấp đôi', 'chia lại các entry', 'threshold mới = capacity × load factor'], explain: 'x' },
      { id: 'step-zz-003', lesson: Z, heading: '', type: 'tapline', prompt: 'Chạm 2 dòng lỗi.',
        code: 'Map<Key, String> m = new HashMap<>();\nk.id = 7;\nm.get(k);\nk.hash = 0;', bad: [2, 4], explain: 'x' },
      { id: 'step-zz-004', lesson: Z, heading: 'Không có mục này', type: 'blank', prompt: 'Điền method.',
        code: 'm.___("a", 1);\nm.___("a");', blanks: [['put'], ['get', 'getOrDefault']], explain: 'x' },
      { id: 'step-zz-005', lesson: Z, heading: 'Resize', type: 'predict', prompt: 'hỏng: 3 options', options: ['a', 'b', 'c'], answer: 0, explain: 'x' },
    ];
    // stepsFile: what loading st:steps-zz.js does ('ok': its steps arrive, 'miss': resolves without them, as App.need does
    // on a failed file, 'fail': rejected); zIn: App.hasData of that group
    let stepsFile = 'ok', zIn = false, x0z = 0, spz = null;
    const dropZ = () => { window.LESSON_STEPS = (window.LESSON_STEPS || []).filter(s => s.lesson !== Z); zIn = false; };
    App.need = groups => {
      if (groups.length === 1 && groups[0] === ZG) {
        if (stepsFile === 'fail') return Promise.reject(new Error('offline'));
        if (stepsFile === 'miss') return Promise.resolve();
        if (!window.LESSON_STEPS.some(s => s.lesson === Z)) window.LESSON_STEPS.push(...ZS);
        zIn = true;
        return Promise.resolve();
      }
      return need(groups);
    };
    App.hasData = groups => (groups.length === 1 && groups[0] === ZG ? zIn : hasData(groups));
    M.groups[ZG] = ['steps-zz.js'];
    window.LESSONS.push(ZL);
    cleanZ = () => { delete M.groups[ZG]; window.LESSONS = window.LESSONS.filter(l => l !== ZL); dropZ(); delete S.data.progress[Z]; };
    S.data.daily[today].goal = 1;   // today's goal counts as reached: no goal bonus inside the XP counts below
    const L2 = () => ses().lesson;
    const count = a => (D.stage.match(new RegExp('data-act="' + a + '"', 'g')) || []).length;
    async function startLevel(state) {
      delete S.data.progress[Z];
      localStorage.setItem('sjp.play.session', JSON.stringify({ day: today, part: 2, review: {}, boss: {}, xp: 0,
        lesson: Object.assign({ id: Z, track: 'zz', fresh: 1 }, state) }));
      if (off) off();
      off = playView.render(D.el, []);
      D.act('start');
      await tick();
    }

    await atest('view steps (T4802): after their card (open, "Thử tay"); right pays XP.cardQ × combo, wrong costs a heart, 0 XP', async () => {
      await startLevel({ combo: 2 });
      x0z = xpLog();
      spz = L2().sp;
      assert.deepStrictEqual(spz, { byCard: { 0: ['step-zz-003'], 1: ['step-zz-001'], 2: ['step-zz-002'] }, tail: ['step-zz-004'] },
        'attached once and saved, the broken step dropped');
      assert.ok(D.has('ls-go') && !D.has('ls-flip') && !D.has('ls-again') && D.stage.includes(App.esc(App.t('play.ls.try'))), 'a card with steps is open');
      D.press('Enter');
      assert.strictEqual((stepOn() || {}).id, 'step-zz-003', 'the intro card\'s step next');
      assert.ok(D.stage.includes(App.esc(App.t('play.ls.type.tapline'))) && D.stage.includes('data-act="st-check" disabled'), 'tapline, Kiểm tra off');
      D.press('2');
      assert.ok(D.stage.includes('data-n="2" aria-pressed="true"'), 'key 2 toggles line 2');
      D.press('Enter');
      assert.strictEqual(L2().sa['step-zz-003'], undefined, 'Enter never clicks a disabled Kiểm tra');
      D.act('st-line', { n: '4' });
      D.press('Enter');   // exactly 2 lines selected: Kiểm tra on
      const g1 = Math.round(XP.cardQ * P.comboMult(3));
      assert.strictEqual(L2().sa['step-zz-003'], true);
      assert.strictEqual(L2().combo, 3);
      assert.strictEqual(L2().xp, XP.card + g1, 'card read + XP.cardQ × combo (×1.5 at 3 in a row)');
      assert.strictEqual(xpLog() - x0z, L2().xp, 'awarded');
      assert.ok(D.stage.includes(App.esc(App.t('play.rv.right'))) && D.stage.includes(App.esc(App.t('play.rv.xp', { n: g1 }))) && D.has('ls-go'));
      assert.ok(!D.has('st-check') && D.stage.includes('data-n="4" aria-pressed="true" disabled'), 'lines locked after the check');
      D.press('Enter');
      assert.ok(D.stage.includes('Bucket và hash') && D.has('ls-go') && !D.has('ls-again'), 'card 1, open');
      D.press('Enter');
      assert.strictEqual((stepOn() || {}).id, 'step-zz-001');
      assert.ok(D.stage.includes('<pre class="code" data-lang="java">') && count('opt') === 4, 'predict: code + 4 options');
      D.press('1');   // wrong: the answer is C
      assert.strictEqual(L2().sa['step-zz-001'], false);
      assert.strictEqual(L2().hearts, 2, 'a wrong answer costs a heart');
      assert.strictEqual(L2().combo, 0);
      assert.strictEqual(L2().xp, 2 * XP.card + g1, 'and pays nothing');
      assert.ok(D.stage.includes(App.esc(App.t('play.rv.wrong'))) && D.stage.includes(App.md('Khóa không có: {{get}} trả null.')), 'verdict + explain');
      D.press('2');
      assert.strictEqual(L2().hearts, 2, 'answered once');
    });

    await atest('view steps (T4802): a reload skips answered steps, never pays twice, keeps the saved sp; order, recall, blank, summary', async () => {
      const xp = L2().xp;
      window.LESSON_STEPS.push({ id: 'step-zz-006', lesson: Z, heading: 'Resize', type: 'order', prompt: 'mới', lines: ['a', 'b', 'c'], explain: 'x' });
      off(); off = playView.render(D.el, []);   // reload: the steps file now has one more step for the lesson
      D.act('start');
      await tick();
      assert.deepStrictEqual(L2().sp, spz, 'the saved sp, not a new attach');
      assert.strictEqual(L2().xp, xp, 'no second pay');
      assert.ok(D.stage.includes('<h2 class="pl-card-h">Resize</h2>') && D.has('ls-go'), 'the answered predict step is skipped: card 2');
      D.press('Enter');
      assert.strictEqual((stepOn() || {}).id, 'step-zz-002', 'its step, not the new one');
      const perm = P.orderShuffle(4, 'step-zz-002'), left = placed => perm.filter(i => placed.indexOf(i) < 0);
      assert.ok(D.stage.indexOf('data-i="' + perm[0] + '"') < D.stage.indexOf('data-i="' + perm[1] + '"'), 'the pool in orderShuffle order');
      D.press(String(left([]).indexOf(0) + 1));
      D.press(String(left([0]).indexOf(1) + 1));
      assert.strictEqual(count('st-unpick'), 2, 'keys place lines');
      D.press('Backspace');
      assert.strictEqual(count('st-unpick'), 1, 'Backspace takes the last one back');
      D.act('st-unpick', { k: '0' });
      assert.strictEqual(count('st-unpick'), 0, 'tapping a placed line sends it back');
      D.act('st-pick', { i: '2' });
      D.act('st-reset');
      assert.ok(!D.has('st-unpick') && D.stage.includes(App.esc(App.t('play.ls.orderEmpty'))) && D.stage.includes('data-act="st-check" disabled'));
      [0, 1, 2, 3].forEach(i => D.act('st-pick', { i: String(i) }));
      D.press('Enter');
      assert.strictEqual(L2().sa['step-zz-002'], true);
      assert.strictEqual(L2().xp, xp + XP.card + XP.cardQ, 'card 2 read + XP.cardQ × 1');
      D.press('Enter');
      assert.ok(D.has('ls-flip'), 'card 3 has no step: the recall action as before');
      D.press('Enter'); D.press('Enter');
      assert.ok(D.stage.includes(App.esc(App.t('play.ls.stTail'))) && (stepOn() || {}).id === 'step-zz-004', 'the orphan step after the last card');
      assert.ok(D.stage.includes('data-hole="1"') && D.stage.includes('aria-label="' + App.esc(App.t('play.ls.hole', { n: 2 })) + '"'));
      D.holes = [{ value: 'put' }, { value: '' }];
      D.act('st-check');
      assert.strictEqual(L2().sa['step-zz-004'], undefined, 'not with an empty hole');
      D.holes = [{ value: ' P u t ' }, { value: 'GETORDEFAULT' }];
      D.act('st-check');
      assert.strictEqual(L2().sa['step-zz-004'], true, 'spaces and case ignored, any accepted answer');
      D.press('Enter');
      assert.ok(D.has('next') && !D.stage.includes('step-zz-006'), 'level summary; the new step never played');
      assert.ok(D.stage.includes(App.esc(App.t('play.ls.right', { r: 3, n: 4 }))), 'steps counted in right/total');
      assert.ok(D.stage.includes(App.md('Đoán kết quả **in ra**.')) && D.stage.includes('<b>' + App.esc(App.t('play.ls.answer')) + '</b> null</p>'),
        'the missed step with its right answer');
      const total = 4 * XP.card + Math.round(XP.cardQ * 1.5) + 2 * XP.cardQ + XP.newLesson;
      assert.strictEqual(L2().xp, total, 'cards + steps + new lesson (a heart lost: no noHeart)');
      assert.strictEqual(xpLog() - x0z, total);
      assert.strictEqual(S.getStatus(Z), 'known');
      window.LESSON_STEPS = window.LESSON_STEPS.filter(s => s.id !== 'step-zz-006');
    });

    await atest('view steps (T4802): a level saved mid-way without sp gets none; a bad saved sp is cleaned; no steps file still plays', async () => {
      await startLevel({ pos: 1, read: [0], xp: XP.card });
      assert.deepStrictEqual(L2().sp, { byCard: {}, tail: [] });
      assert.ok(D.stage.includes('Bucket và hash') && D.has('ls-flip'), 'card 1 with its recall, no steps');
      await playCards(Z, true, 'next');
      assert.deepStrictEqual(L2().sa, {}, 'no step played');
      await startLevel({ sp: { byCard: { 0: ['step-zz-003', 5], x: ['y'], 1: 'z' }, tail: 'no' } });
      assert.deepStrictEqual(L2().sp, { byCard: { 0: ['step-zz-003'] }, tail: [] });
      assert.ok(D.has('ls-go') && !D.has('ls-flip'), 'its step still attached to the intro card');
      for (const mode of ['fail', 'miss']) {   // the steps file did not arrive (rejected, or resolved without it as App.need does)
        stepsFile = mode;
        dropZ();
        await startLevel({});
        assert.strictEqual(L2().sp, undefined, mode + ': at the first card nothing is fixed');
        assert.ok(D.has('ls-flip'), mode + ': the intro card keeps its recall');
        stepsFile = 'ok';
        off(); off = playView.render(D.el, []);   // reload at the first card, the file loads now
        D.act('start');
        await tick();
        assert.deepStrictEqual(L2().sp, spz, mode + ': the steps attach once the file is in');
        assert.ok(D.has('ls-go') && !D.has('ls-flip'), mode + ': the intro card has its step');
        stepsFile = mode;
        dropZ();
        await startLevel({});
        D.press('Enter');   // flip
        D.press('Enter');   // got it: the level moves on without steps
        assert.strictEqual(L2().pos, 1);
        stepsFile = 'ok';
        off(); off = playView.render(D.el, []);   // reload past the first card: the deck it counted in had no steps
        D.act('start');
        await tick();
        assert.deepStrictEqual(L2().sp, { byCard: {}, tail: [] }, mode + ': under way, no steps');
        assert.ok(D.stage.includes('Bucket và hash') && D.has('ls-flip'), mode + ': same position, card 1 with its recall');
        stepsFile = mode;
        dropZ();
        await startLevel({});
        await playCards(Z, true, 'next');
        assert.strictEqual(L2().done, 1, mode + ': the level ends as before');
        assert.deepStrictEqual(L2().sa, {}, mode + ': no step played');
      }
      delete M.groups[ZG];
      await startLevel({});
      assert.ok(D.has('ls-flip'), 'no steps file in the manifest: the lesson plays');
      M.groups[ZG] = ['steps-zz.js'];
      stepsFile = 'ok';
    });

    await atest('view steps (T4802): a relearn plays the steps and pays through relearnGain (capped)', async () => {
      S.data.progress[Z] = { s: 'unknown', n: 1, iv: 1, ef: 2.5, t: now, due: now + 3 * App.DAY };
      localStorage.setItem('sjp.play.session', JSON.stringify({ day: today, part: 1, lesson: {}, boss: {}, xp: 0,
        review: { ids: [Z], q: { [Z]: [0, 1] }, res: { [Z]: [false, false] }, g: { [Z]: 'unknown' }, x: {}, rl: { [Z]: {} }, on: Z } }));
      off(); off = playView.render(D.el, []);
      D.act('start');
      await tick();
      assert.ok(D.has('ls-quit'), 'in the relearn');
      const x1 = xpLog();
      await playCards(Z, true);
      const R = ses().review.rl[Z];
      assert.deepStrictEqual(Object.keys(R.sa).sort(), ['step-zz-001', 'step-zz-002', 'step-zz-003', 'step-zz-004']);
      assert.ok(Object.keys(R.sa).every(k => R.sa[k] === true));
      assert.strictEqual(R.xp, XP.reviewQ * 2, 'relearnGain: never more than a clean review of its 2 questions');
      assert.strictEqual(xpLog() - x1, XP.reviewQ * 2);
      assert.deepStrictEqual(R.bonus, { n: 0, h: 0 });
      assert.deepStrictEqual(ses().lesson, {}, 'part 2 state untouched');
    });

    await atest('view steps (review): focus never on an answer control, so a second / held Enter answers nothing; key shortcuts then Enter checks', async () => {
      await startLevel({});
      const pressed = () => (D.stage.match(/aria-pressed="true"/g) || []).length;
      assert.strictEqual(D.focus && D.focus.act, 'ls-go', 'card 0 open, its button in focus');
      D.enter();   // "Thử tay" (native click of the focused button)
      assert.strictEqual((stepOn() || {}).id, 'step-zz-003');
      assert.strictEqual(D.focus && D.focus.sel, '.pl-st', 'the step in focus, not its first line');
      D.enter();   // Enter again (held, or twice as on a recall card)
      assert.strictEqual(pressed(), 0, 'no line toggled by the second Enter');
      D.press('2');
      D.enter();   // 1 of 2 lines: Kiểm tra off, and the line the key toggled is not in focus
      assert.ok(D.stage.includes('data-n="2" aria-pressed="true"') && pressed() === 1, 'Enter after key 2 leaves line 2 selected');
      D.press('4');
      assert.strictEqual(D.focus && D.focus.act, 'st-check', 'as many lines as bad ones: Kiểm tra in focus');
      D.enter();
      assert.strictEqual(L2().sa['step-zz-003'], true, 'the hint\'s "Enter kiểm tra" checks');
      D.act('st-line', { n: '1' });
      assert.strictEqual(pressed(), 2, 'lines locked once checked');
      D.enter(); D.enter();   // next: card 1, then its predict step
      assert.strictEqual((stepOn() || {}).id, 'step-zz-001');
      assert.strictEqual(D.focus && D.focus.sel, '.pl-st');
      D.enter();
      assert.strictEqual(L2().sa['step-zz-001'], undefined, 'a second Enter picks no option');
      assert.strictEqual(L2().hearts, 3, 'and costs no heart');
      D.press('3');
      assert.strictEqual(L2().sa['step-zz-001'], true);
      D.enter(); D.enter();   // card 2, its order step
      assert.strictEqual((stepOn() || {}).id, 'step-zz-002');
      D.enter();
      assert.strictEqual(count('st-unpick'), 0, 'no line placed by the second Enter');
      const perm = P.orderShuffle(4, 'step-zz-002'), left = placed => perm.filter(i => placed.indexOf(i) < 0);
      D.press(String(left([]).indexOf(0) + 1));
      D.enter();
      assert.strictEqual(count('st-unpick'), 1, 'Enter after a digit places nothing more');
      D.press('Backspace');
      D.enter();
      assert.strictEqual(count('st-unpick'), 0, 'Enter after Backspace places nothing');
      [0, 1, 2, 3].forEach(i => D.press(String(left([0, 1, 2, 3].slice(0, i)).indexOf(i) + 1)));
      assert.strictEqual(D.focus && D.focus.act, 'st-check', 'all placed: Kiểm tra in focus');
      D.enter();
      assert.strictEqual(L2().sa['step-zz-002'], true, 'placed by keys, checked by Enter');
      const shown = D.stage;
      D.act('st-unpick', { k: '0' }); D.act('st-reset'); D.press('Backspace'); D.act('st-check');
      assert.strictEqual(D.stage, shown, 'an answered order is locked');
    });

    await atest('view steps (review): wrong order / tapline / blank cost a heart each and list their right answer; gone, foreign and broken saved steps are skipped; predict remapped; holes', async () => {
      const YY = { id: 'step-yy-001', lesson: 'lesson-yy-001', heading: 'Bucket và hash', type: 'order', prompt: 'khác bài', lines: ['a', 'b', 'c'], explain: 'x' };
      window.LESSON_STEPS.push(YY);
      // the blanks' inputs: listeners kept, so the test can type and press Enter in them as a player would
      const hole = () => ({ value: '', on: {}, addEventListener(type, fn) { this.on[type] = fn; }, focus() { D.holeFocus = D.holes.indexOf(this); } });
      const keyIn = (h, key) => h.on.keydown({ key, isComposing: false, preventDefault() {} });
      D.holes = [hole(), hole()];
      await startLevel({ sp: { byCard: { 0: ['step-zz-404', 'step-zz-003'], 1: ['step-yy-001', 'step-zz-005', 'step-zz-001'], 2: ['step-zz-002'] }, tail: ['step-zz-004'] } });
      assert.ok(D.has('ls-go') && !D.has('ls-flip'), 'card 0 open: it still has a step');
      D.press('Enter');
      assert.strictEqual((stepOn() || {}).id, 'step-zz-003', 'a saved step gone from the data is skipped');
      assert.strictEqual(L2().pos, 2, 'and counted as passed (the deck keeps its place)');
      D.act('ls-go');
      assert.strictEqual(L2().pos, 2, 'a step is never left unanswered');
      D.act('st-line', { n: '1' });
      assert.ok(D.stage.includes('data-act="st-check" disabled'), 'Kiểm tra off with fewer lines than bad ones');
      D.act('st-check');
      assert.strictEqual(L2().sa['step-zz-003'], undefined, 'not with fewer lines than bad ones');
      D.act('st-line', { n: '2' });
      D.act('st-check');
      assert.strictEqual(L2().sa['step-zz-003'], false, 'lines 1 + 2 for bad 2 + 4: wrong');
      assert.strictEqual(L2().hearts, 2);
      assert.strictEqual(L2().xp, XP.card, 'a wrong step pays nothing');
      assert.ok(D.stage.includes('pl-st-tl ok" data-act="st-line" data-n="2"') && D.stage.includes('pl-st-tl ok" data-act="st-line" data-n="4"') &&
        D.stage.includes('pl-st-tl bad" data-act="st-line" data-n="1"'), 'bad lines marked, the wrong pick marked wrong');
      D.press('Enter');
      assert.ok(D.stage.includes('Bucket và hash') && D.has('ls-go'), 'card 1');
      App.shuffle = a => a.slice().reverse();   // predict options shown D C B A: the answer (C, "null") is shown second
      D.press('Enter');
      App.shuffle = a => a.slice();
      assert.strictEqual((stepOn() || {}).id, 'step-zz-001', 'a step of another lesson and a broken step are skipped');
      assert.strictEqual(L2().pos, 6);
      assert.ok(D.stage.indexOf('NullPointerException') < D.stage.indexOf('>null<'), 'options shuffled');
      D.press('2');
      assert.strictEqual(L2().sa['step-zz-001'], true, 'the answer index follows the shuffle');
      const xp = L2().xp;
      D.act('opt', { opt: '0' });
      assert.ok(L2().sa['step-zz-001'] === true && L2().xp === xp && L2().hearts === 2, 'a second click answers nothing');
      D.press('Enter'); D.press('Enter');   // card 2, its order step
      assert.strictEqual((stepOn() || {}).id, 'step-zz-002');
      D.act('st-pick', { i: '1' });
      D.act('st-pick', { i: '1' });
      assert.strictEqual(count('st-unpick'), 1, 'a line is placed once');
      D.act('st-check');
      assert.strictEqual(L2().sa['step-zz-002'], undefined, 'not before every line is placed');
      [0, 2, 3].forEach(i => D.act('st-pick', { i: String(i) }));
      D.act('st-check');
      assert.strictEqual(L2().sa['step-zz-002'], false, 'lines 2 1 3 4: wrong');
      assert.strictEqual(L2().hearts, 1);
      assert.ok((D.stage.match(/pl-st-line bad" disabled/g) || []).length === 2 && (D.stage.match(/pl-st-line ok" disabled/g) || []).length === 2,
        'two places wrong, two right');
      assert.ok(D.stage.includes(App.esc(App.t('play.ls.orderRight'))), 'the right order shown');
      D.press('Enter');
      assert.ok(D.has('ls-flip'), 'card 3, no step');
      D.press('Enter'); D.press('Enter');
      assert.strictEqual((stepOn() || {}).id, 'step-zz-004', 'the orphan blank');
      assert.ok(D.stage.includes('data-act="st-check" disabled'), 'Kiểm tra off while a hole is empty');
      D.holes[0].value = 'PUT';
      D.holes[0].on.input();
      keyIn(D.holes[0], 'Enter');
      assert.strictEqual(D.holeFocus, 1, 'Enter in a hole: the next empty one');
      assert.strictEqual(L2().sa['step-zz-004'], undefined);
      D.holes[1].value = 'post';
      D.holes[1].on.input();
      keyIn(D.holes[1], 'Enter');
      assert.strictEqual(L2().sa['step-zz-004'], false, 'every hole filled: Enter checks; hole 2 wrong');
      assert.strictEqual(L2().hearts, 0);
      assert.ok(D.stage.includes('pl-st-hole ok" data-hole="0"') && D.stage.includes('pl-st-hole bad" data-hole="1"') &&
        D.stage.includes('<span class="pl-st-fix">get</span>'), 'holes marked, the first accepted answer beside the wrong one');
      assert.ok(D.stage.includes(App.esc(App.t('play.ls.noHearts'))), 'out of hearts: the player goes on');
      D.press('Enter');
      assert.ok(D.has('next'), 'level summary');
      assert.ok(D.stage.includes(App.esc(App.t('play.ls.right', { r: 1, n: 4 }))), '1 right of the 4 steps played');
      assert.strictEqual((D.stage.match(/<li><p class="pl-st-wt">/g) || []).length, 3, 'the 3 missed steps listed');
      assert.ok(D.stage.includes(App.esc(App.t('play.ls.lineN', { n: 2 }))) && D.stage.includes('<mark class="pl-st-fill">get</mark>'),
        'with their right answers');
      assert.strictEqual(L2().xp, 4 * XP.card + XP.cardQ + XP.newLesson, 'cards + the predict + new lesson, no noHeart');
      window.LESSON_STEPS = window.LESSON_STEPS.filter(x => x !== YY);
    });

    await atest('view steps (review): step text is data: ids, code, lines, options, answers and typed values are escaped', async () => {
      const evil = '"><img src=x onerror=alert(1)>';
      dropZ();
      window.LESSON_STEPS.push(
        { id: 'step-zz-"<x>', lesson: Z, heading: '', type: 'tapline', prompt: 'p', code: 'if (a < b && c > "d") {' + evil + '\n  x();\n}', bad: [1], explain: 'x' },
        { id: 'step-zz-011', lesson: Z, heading: 'Bucket và hash', type: 'predict', prompt: 'p' + evil, code: 'String s = "<img>";',
          options: ['<img src=x>', '<b>2</b>', '"3"', '4 & 5'], answer: 0, explain: evil },
        { id: 'step-zz-012', lesson: Z, heading: 'Resize', type: 'order', prompt: 'p', lines: ['<img src=x>', '"b" ' + evil, 'c & d'], explain: 'x' },
        { id: 'step-zz-013', lesson: Z, heading: 'Resize', type: 'blank', prompt: 'p', code: 'List<___> xs = "' + evil + '";', blanks: [['<T>' + evil]], explain: 'x' });
      const raw = () => /<(img|x)\b/i.test(D.stage);
      D.holes = [{ value: evil }];
      await startLevel({});
      for (let guard = 0; !D.has('next') && guard < 40; guard++) {
        assert.ok(!raw(), 'no raw tag on screen: ' + D.stage.slice(0, 160));
        const st = stepOn();
        if (st && !D.has('ls-go')) {
          if (st.type === 'predict') D.press('2');
          else if (st.type === 'order') {
            [1, 0, 2].forEach(i => { D.act('st-pick', { i: String(i) }); assert.ok(!raw(), 'placed lines (their aria-label) escaped'); });
            D.act('st-check');
          }
          else if (st.type === 'tapline') { D.act('st-line', { n: '2' }); D.act('st-check'); }
          else D.act('st-check');
        } else D.press('Enter');
      }
      assert.ok(D.has('next') && !raw(), 'summary, no raw tag');
      assert.strictEqual(Object.keys(L2().sa).length, 4, 'all 4 played, all wrong');
      assert.ok(D.stage.includes(App.esc('<T>' + evil)) && D.stage.includes(App.esc('if (a < b && c > "d") {' + evil)), 'answers shown escaped');
      dropZ();
    });

    await atest('view map: chapters ready for their boss render (boss title of a bug)', async () => {
      off(); off = null;
      lite.forEach(l => { S.data.progress[l.id] = S.data.progress[l.id] || { s: 'known', n: 1, iv: 3, ef: 2.5, t: now, due: now + 3 * App.DAY }; });
      off = playView.render(D.el, ['map']);
      assert.ok(/class="btn pl-map-boss" href="#\/(bugs|clean)\//.test(D.root), 'a boss link');
    });
  } finally {
    if (off) off();
    App.shuffle = shuffle; App.onKey = onKey; G.markSeen = markSeen; App.need = need; App.hasData = hasData;
    cleanZ();
  }
}
async function atest(name, fn) {
  try { await fn(); passed++; console.log('  ✔ ' + name); }
  catch (e) { failed++; console.log('  ✘ ' + name + '\n    ' + (e && e.message)); }
}

viewTests().catch(e => { failed++; console.log('  ✘ view tests: ' + (e && e.stack)); }).then(() => {
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
});
