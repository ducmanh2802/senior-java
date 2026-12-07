/*
 * Today's spaced-repetition queue (#/review) + nav badges. Eager and tiny: never loads data itself.
 *   App.review.items()   everything due today, most overdue first: App.dueItems() (question, algo, lesson, lab,
 *                        bug) + lesson exercises ('lesson-<track>-NNN#k', kind 'exercise'); each gets due + late (days)
 *   App.review.count()   items().length
 *   App.review.refresh() re-count every [data-badge="review"] (debounced)
 * Accurate once the light index (group 'index') has loaded; badges stay hidden until then.
 */
(function () {
  'use strict';
  const A = window.App;
  if (!A || !A.store || A.review) return;
  const EX = /^(lesson-.+-\d+)#(\d+)$/;

  function items() {
    let list;
    try { list = A.dueItems ? A.dueItems() : []; } catch (e) { console.error(e); return []; }
    const prog = A.store.data.progress || {}, today = A.startOfDay(Date.now());
    let lessons = null;
    Object.keys(prog).forEach(id => {
      const m = EX.exec(id), p = prog[id];
      if (!m || !p || !p.due || p.due > today) return;
      if (!lessons) { lessons = Object.create(null); A.lite('lessons').forEach(l => { lessons[l.id] = l; }); }
      const l = lessons[m[1]], n = l && (l.ex != null ? l.ex : (l.exercises || []).length);   // light index: ex = count
      if (l && +m[2] >= 1 && +m[2] <= n) list.push({ id, kind: 'exercise', lesson: l.id, ex: +m[2], title: l.title, track: l.track, level: l.level, href: A.itemHref('lesson', l) });
    });
    list.forEach(x => { x.due = prog[x.id].due; x.late = Math.max(0, Math.round((today - x.due) / A.DAY)); });
    return list.sort((a, b) => a.due - b.due || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }

  const ready = () => !!window.DATA_INDEX || !!(A.hasData && A.hasData(['index']));
  let timer = 0;
  function paint() {
    timer = 0;
    const els = document.querySelectorAll('[data-badge="review"]');
    if (!els.length) return;
    const n = ready() ? items().length : 0;
    const label = n && A.t ? A.t(n === 1 ? 'review.badgeAria1' : 'review.badgeAria', { n }) : '';
    els.forEach(el => {
      el.textContent = n > 99 ? '99+' : String(n);
      el.hidden = !n;
      if (n) el.setAttribute('aria-label', label); else el.removeAttribute('aria-label');
    });
  }
  function refresh() { if (!timer) timer = setTimeout(paint, 80); }

  if (A.i18n) A.i18n.add({
    vi: { 'review.badgeAria': '{n} mục cần ôn hôm nay', 'review.badgeAria1': '1 mục cần ôn hôm nay' },
    en: { 'review.badgeAria': '{n} items to review today', 'review.badgeAria1': '1 item to review today' },
  });
  window.addEventListener('datagroupload', e => { if (e.detail === 'index') refresh(); });
  window.addEventListener('hashchange', refresh);
  window.addEventListener('langchange', refresh);
  window.addEventListener('storage', e => { if (!e.key || e.key === 'sjp.v1') refresh(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
  document.addEventListener('DOMContentLoaded', refresh);
  // every progress write ends in store.save (setStatus, import, cloud sync, reset): re-count after it, the same
  // way js/core/auth.js hooks save to schedule its sync. app.js emits no SRS event to listen to instead.
  const save = A.store.save;
  A.store.save = function () { try { return save.apply(this, arguments); } finally { refresh(); } };

  A.review = { items, count: () => items().length, refresh };
  refresh();
})();
