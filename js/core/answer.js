/*
 * Visual model answer (2026-11-15): turns the HTML of App.md(answer) into a learner-friendly layout.
 *   App.ui.answer(html, { lang, toc })  → string
 * - the opening "**Tóm tắt:**" paragraph becomes a highlighted summary card (💡) with a 🔊 read-aloud button
 * - every "### heading" becomes a foldable section card with an icon picked from the heading
 *   (⚙️ cơ chế, 🧪 ví dụ, 🏭 ví dụ đời thực, ⚖️ so sánh, 🧭 khi nào dùng, ⚠️ pitfall, 🎤 trả lời mẫu…)
 * - "📖 Học từng bước" shows one section at a time (Trước / Tiếp, phím ← →), ending with a "say it aloud" prompt
 * - 🔊 uses speechSynthesis (vi-VN / en-US); hidden when the browser has none
 * Reading mode (2026-12-06):
 * - long answers (≥ 2 sections and either ≥ 4 sections or ≥ 3000 characters of text) get a sticky mini table of
 *   contents: one row of chips (icon + heading, ellipsis) right under the top bar, scrolling sideways when it does not
 *   fit; the section at the reading line is highlighted (IntersectionObserver); a chip scrolls to its section and opens
 *   it when folded. A view turns it off with { toc: false }.
 * - the final "> Senior tip:" leaves the last section and stays visible under the sections (also when they are folded)
 * - "🎯 Chỉ xem Tóm tắt + Trả lời mẫu" (shown when there is a sample-answer section) hides everything except the summary
 *   card, the sample answer and the Senior tip. The choice is remembered (localStorage 'sjp.ans.focus') and applies to
 *   every answer on the page and to answers rendered later.
 * - step mode walks through every part: while stepping, the 🎯 filter is paused (its button is disabled) and the chips
 *   jump between steps.
 * Event handling is one delegated document listener, so views only insert the returned HTML. The table of contents is
 * wired lazily when its answer comes near the viewport; its observer is disconnected once the answer leaves the DOM
 * (checked after DOM changes, debounced, so views can keep re-rendering with innerHTML).
 */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  const App = window.App;
  if (!App) return;
  App.ui = App.ui || {};

  App.i18n && App.i18n.add({
    vi: {
      'ans.summary': 'Tóm tắt', 'ans.read': 'Đọc to', 'ans.stop': 'Dừng đọc',
      'ans.step': '📖 Học từng bước', 'ans.all': '📄 Xem toàn bộ', 'ans.prev': '← Trước', 'ans.next': 'Tiếp →',
      'ans.progress': 'Phần {i}/{n}', 'ans.foldAll': 'Thu gọn các mục', 'ans.openAll': 'Mở các mục',
      'ans.recall': '🎤 Giờ gập đáp án lại và tự nói câu trả lời trong 60–90 giây. Nói được trôi chảy mới chấm "Đã thuộc".',
      'ans.toc': 'Mục lục đáp án',
      'ans.focus': '🎯 Chỉ xem Tóm tắt + Trả lời mẫu',
      'ans.focusHint': 'Ôn nhanh: ẩn các mục khác, chỉ giữ Tóm tắt, Trả lời mẫu và Senior tip',
      'ans.focusStep': 'Học từng bước luôn đi qua mọi phần. Bấm "📄 Xem toàn bộ" để dùng bộ lọc này.',
    },
    en: {
      'ans.summary': 'Summary', 'ans.read': 'Read aloud', 'ans.stop': 'Stop reading',
      'ans.step': '📖 Step by step', 'ans.all': '📄 Show everything', 'ans.prev': '← Back', 'ans.next': 'Next →',
      'ans.progress': 'Part {i}/{n}', 'ans.foldAll': 'Fold sections', 'ans.openAll': 'Open sections',
      'ans.recall': '🎤 Now hide the answer and say it aloud in 60–90 seconds. Only mark "Known" when it flows.',
      'ans.toc': 'Answer contents',
      'ans.focus': '🎯 Summary + sample answer only',
      'ans.focusHint': 'Quick review: hide the other sections, keep the summary, the sample answer and the senior tip',
      'ans.focusStep': 'Step mode walks through every part. Press "📄 Show everything" to use this filter.',
    },
  });
  const t = (k, v) => (App.t ? App.t('ans.' + k, v) : k);

  // a sample spoken answer: "Trả lời mẫu khi phỏng vấn", "Câu trả lời mẫu", "Sample answer", "Model answer (60–90 seconds)"…
  // (not "Lưu ý khi phỏng vấn" or "Interviewer muốn nghe gì")
  const SAMPLE = /trả lời mẫu|mẫu trả lời|trả lời (khi )?phỏng vấn|sample (spoken )?answer|model answer|interview answer/i;
  const TIP = /^(senior|lead|architect) tip\b/i;
  // heading text → icon + kind (first match wins; Vietnamese + English headings)
  const KINDS = [
    [/trả lời mẫu|mẫu trả lời|trả lời (khi )?phỏng vấn|sample (spoken )?answer|model answer|interview answer|khi phỏng vấn/i, '🎤', 'say'],
    [/pitfall|bẫy|lỗi hay gặp|sai lầm|anti-?pattern|cạm bẫy|gotcha|lưu ý/i, '⚠️', 'warn'],
    [/đời thực|production|real[- ]world|case study|sự cố/i, '🏭', 'real'],
    [/so sánh|trade-?off|compare|vs\b|khác nhau|ưu.*nhược/i, '⚖️', 'cmp'],
    [/khi nào|when to|chọn|lựa chọn|nên dùng/i, '🧭', 'when'],
    [/cơ chế|bên trong|hoạt động|internals?|how it works|vì sao|tại sao|nguyên lý|why/i, '⚙️', 'how'],
    [/ví dụ|example|code|minh hoạ|minh họa|demo/i, '🧪', 'ex'],
    [/sơ đồ|diagram|luồng|flow|kiến trúc|architecture/i, '🗺️', 'flow'],
    [/tuning|cấu hình|config|đo|metric|monitor|giám sát/i, '📈', 'ops'],
  ];
  function kindOf(title) {
    for (const [re, icon, kind] of KINDS) if (re.test(title)) return { icon, kind };
    return { icon: '📌', kind: 'other' };
  }
  const strip = h => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
  const tts = () => typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';

  // 🎯 preference: read once, then kept in memory (private mode: this page view only)
  const PREF = 'sjp.ans.focus';
  let focusPref = null;
  function focusOn() {
    if (focusPref === null) { try { focusPref = localStorage.getItem(PREF) === '1'; } catch (e) { focusPref = false; } }
    return focusPref;
  }

  /** @param {string} html output of App.md(answer) (headings are <h4>, may carry id attributes) */
  App.ui.answer = function (html, opts) {
    opts = opts || {};
    html = String(html || '');
    const parts = html.split(/(?=<h4[\s>])/);
    let intro = parts[0].startsWith('<h4') ? '' : parts.shift();
    if (!parts.length) return '<div class="md">' + html + '</div>';   // short answer without sections: unchanged
    const read = tts() ? (label) => '<button type="button" class="btn ghost sm ans-read" data-ans-read aria-label="' + App.esc(label) + '" title="' + App.esc(label) + '">🔊</button>' : () => '';
    // summary card: the "Tóm tắt:" paragraph (anything else before the first heading stays as plain intro)
    let summary = '';
    const m = /^\s*<p><strong>(Tóm tắt|Summary|TL;DR)\s*:?\s*<\/strong>\s*:?\s*([\s\S]*?)<\/p>/i.exec(intro);
    if (m) {
      summary = '<div class="ans-summary" data-ans-say><div class="ans-summary-head"><b>💡 ' + App.esc(t('summary')) + '</b>' + read(t('read')) + '</div>' +
        '<div class="md ans-say-text">' + m[2] + '</div></div>';
      intro = intro.slice(m[0].length);
    }
    // the final "> Senior tip:" leaves the last section: it stays in view when sections are folded or filtered (🎯),
    // and 🔊 on a last "Trả lời mẫu" section no longer reads the tip as part of the sample answer
    let tip = '';
    const lastI = parts.length - 1, lb = parts[lastI].lastIndexOf('<blockquote>');
    if (lb > 0) {
      const quote = parts[lastI].slice(lb), rest = parts[lastI].slice(0, lb);
      if (/^<blockquote>[\s\S]*<\/blockquote>\s*$/.test(quote) && quote.indexOf('</blockquote>') === quote.lastIndexOf('</blockquote>') &&
          TIP.test(strip(quote)) && strip(rest.replace(/^<h4[^>]*>[\s\S]*?<\/h4>/, ''))) {
        tip = quote.trim().replace(/^<blockquote>\s*((?:senior|lead|architect) tip\s*:?)/i, '<blockquote><strong>$1</strong>');
        parts[lastI] = rest;
      }
    }
    const heads = [];
    const secs = parts.map((p, i) => {
      const hm = /^<h4([^>]*)>([\s\S]*?)<\/h4>/.exec(p);
      const title = hm ? strip(hm[2]) : '';
      const body = hm ? p.slice(hm[0].length) : p;
      const k = kindOf(title);
      const sample = SAMPLE.test(title);
      heads.push({ title, icon: k.icon, sample });
      return '<details class="ans-sec ans-k-' + k.kind + '" open data-ans-sec="' + i + '"' + (k.kind === 'say' ? ' data-ans-say' : '') + (sample ? ' data-ans-sample' : '') + '>' +
        '<summary><span class="ans-ico" aria-hidden="true">' + k.icon + '</span><h4' + (hm ? hm[1] : '') + '>' + (hm ? hm[2] : '') + '</h4>' +
          (k.kind === 'say' ? read(t('read')) : '') + '</summary>' +
        '<div class="md ans-body ans-say-text">' + body + '</div></details>';
    });
    const lang = opts.lang === 'en' ? 'en' : 'vi';
    const toc = opts.toc !== false && secs.length >= 2 && (secs.length >= 4 || strip(html).length >= 3000);
    const sample = secs.length >= 2 && heads.some(h => h.sample);   // 🎯 needs something else to hide
    const focus = sample && focusOn();
    return '<div class="ans' + (focus ? ' is-focus' : '') + '" data-ans data-lang="' + lang + '" data-n="' + secs.length + '"' +
      // NOT data-toc: bank.js already handles clicks on [data-toc] (its own outline links) and stops them
        (toc ? ' data-ans-has-toc' : '') + (sample ? ' data-sample' : '') + '>' +
      '<div class="ans-bar">' +
        '<button type="button" class="btn sm" data-ans-mode>' + App.esc(t('step')) + '</button>' +
        (sample ? '<button type="button" class="btn sm ans-focus-btn" data-ans-focus aria-pressed="' + focus + '" title="' + App.esc(t('focusHint')) + '">' + App.esc(t('focus')) + '</button>' : '') +
        '<button type="button" class="btn ghost sm" data-ans-fold>' + App.esc(t('foldAll')) + '</button>' +
        '<span class="ans-progress small muted" data-ans-progress hidden></span>' +
      '</div>' +
      (toc ? '<nav class="ans-toc" data-ans-toc aria-label="' + App.esc(t('toc')) + '"><div class="ans-toc-list">' +
        heads.map((h, i) => '<button type="button" class="ans-toc-chip" data-ans-goto="' + i + '"' + (i ? '' : ' aria-current="true"') +
          ' title="' + App.esc(h.title) + '"><span class="ans-toc-ico" aria-hidden="true">' + h.icon + '</span><span class="ans-toc-txt">' +
          App.esc(h.title || '…') + '</span></button>').join('') +
      '</div></nav>' : '') +
      summary + (strip(intro) ? '<div class="md ans-intro">' + intro + '</div>' : '') +
      secs.join('') +
      (tip ? '<div class="md ans-tip" data-ans-tip>' + tip + '</div>' : '') +
      '<div class="ans-steps" hidden><button type="button" class="btn sm" data-ans-prev>' + App.esc(t('prev')) + '</button>' +
        '<button type="button" class="btn primary sm" data-ans-next>' + App.esc(t('next')) + '</button></div>' +
      '<p class="ans-recall" hidden>' + App.esc(t('recall')) + '</p>' +
    '</div>';
  };

  // ---------- behaviour (one delegated listener for every answer on the page) ----------
  if (typeof document === 'undefined' || !document.addEventListener) return;
  let speaking = null;   // button currently reading
  let lastWrap = null;   // answer the reader used last: ← → drive this one when several are in step mode
  const own = (wrap, sel) => wrap.querySelector(':scope > ' + sel);
  const sections = wrap => wrap.querySelectorAll(':scope > [data-ans-sec]');
  const behavior = () => (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  function stopSpeech() {
    if (tts()) window.speechSynthesis.cancel();
    if (speaking) { speaking.textContent = '🔊'; speaking.setAttribute('aria-label', t('read')); speaking = null; }
  }
  function speak(btn) {
    if (speaking === btn) { stopSpeech(); return; }
    stopSpeech();
    const box = btn.closest('[data-ans-say]'), wrap = btn.closest('[data-ans]');
    const textEl = box && box.querySelector('.ans-say-text');
    if (!textEl) return;
    const lang = wrap && wrap.dataset.lang === 'en' ? 'en' : 'vi';
    const u = new window.SpeechSynthesisUtterance(textEl.textContent.replace(/\s+/g, ' ').trim());
    u.lang = lang === 'en' ? 'en-US' : 'vi-VN';
    const v = window.speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(lang));
    if (v) u.voice = v;
    u.onend = u.onerror = () => { if (speaking === btn) stopSpeech(); };
    speaking = btn; btn.textContent = '⏹'; btn.setAttribute('aria-label', t('stop'));
    window.speechSynthesis.speak(u);
  }

  // ---------- sticky table of contents ----------
  const CLIP = !!(window.CSS && CSS.supports && CSS.supports('overflow', 'clip'));
  const states = new WeakMap();   // .ans → state of its wired table of contents
  const live = new Set();         // the same states, so answers that left the DOM can be found and disconnected
  const waiting = new Set();      // answers with a table of contents, wired when they come near the viewport
  let nearIO = null, scanTimer = 0;
  function topbarBottom() {
    const bar = document.querySelector('.topbar');
    return bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
  }
  function drop(st) { if (st.io) st.io.disconnect(); live.delete(st); states.delete(st.wrap); }
  function sweep() {
    live.forEach(st => { if (!st.wrap.isConnected) drop(st); });
    waiting.forEach(w => { if (!w.isConnected) { waiting.delete(w); if (nearIO) nearIO.unobserve(w); } });
    if (lastWrap && !lastWrap.isConnected) lastWrap = null;
  }
  function scan() {
    scanTimer = 0;
    sweep();
    const list = document.querySelectorAll('.ans[data-ans-has-toc]');
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if (states.has(w) || waiting.has(w)) continue;
      if (typeof IntersectionObserver !== 'function') { wire(w); continue; }   // old engines: sticky + chips, no highlight
      if (!nearIO) {
        nearIO = new IntersectionObserver(entries => entries.forEach(en => {
          if (en.isIntersecting && en.target.isConnected) wire(en.target);
        }), { rootMargin: '300px 0px' });
      }
      waiting.add(w);
      nearIO.observe(w);
    }
  }
  function queueScan() { if (!scanTimer) scanTimer = setTimeout(scan, 60); }

  function wire(wrap) {
    let st = states.get(wrap);
    if (st) return st;
    if (waiting.delete(wrap) && nearIO) nearIO.unobserve(wrap);
    const toc = own(wrap, '[data-ans-toc]');
    if (!toc) return null;
    st = { wrap, toc, io: null, root: null, line: 0, lock: 0 };
    states.set(wrap, st);
    live.add(st);
    layout(st);
    return st;
  }

  // Where does the table of contents stick, and where is the reading line just below it? Walk up from the answer:
  // - overflow:hidden that only clips (a card rounding its corners) is still a scroll container, so the bar would stick
  //   inside that card, i.e. never: switch it to overflow:clip (same clipping, not a scroll container)
  // - overflow:hidden that hides part of the answer (a collapsed preview): chips would lead to hidden parts, hide them
  // - any other scroll container (dialog, drawer) is the scroller: stick to its top, not under the page top bar
  // - sticky bars placed before the answer in the same scroller (a view's own jump bar) push the bar below them;
  //   the page top bar itself is var(--topbar-h) in CSS
  function layout(st) {
    const wrap = st.wrap, toc = st.toc;
    const vis = v => v === 'visible' || v === 'clip';
    let node = wrap, root = null, extra = 0, clipped = false, canStick = true;
    while (node && node !== document.body) {
      for (let s = node.previousElementSibling, k = 0; s && k < 300; s = s.previousElementSibling, k++) {
        if (s.classList.contains('topbar')) continue;
        const cs = getComputedStyle(s);
        if (cs.position === 'sticky' && cs.top !== 'auto' && s.offsetHeight) extra = Math.max(extra, (parseFloat(cs.top) || 0) + s.offsetHeight);
      }
      const p = node.parentElement;
      if (!p || p === document.body || p === document.documentElement) break;
      const cs = getComputedStyle(p);
      if (!vis(cs.overflowX) || !vis(cs.overflowY)) {
        if (cs.overflowX === 'hidden' && cs.overflowY === 'hidden') {
          if (p.scrollHeight > p.clientHeight + 40) { clipped = true; break; }
          if (CLIP) p.style.overflow = 'clip'; else canStick = false;
        } else { root = p; break; }
      }
      node = p;
    }
    st.root = root;
    toc.hidden = clipped;
    toc.classList.toggle('is-inner', !!root);
    if (extra) toc.style.setProperty('--ans-toc-top', Math.round(extra) + 'px'); else toc.style.removeProperty('--ans-toc-top');
    toc.classList.remove('is-static');
    const shown = toc.getClientRects().length > 0;   // not hidden by 🎯 or a collapsed preview
    const rootH = root ? root.clientHeight : (window.innerHeight || document.documentElement.clientHeight);
    let top = parseFloat(getComputedStyle(toc).top);
    if (!(top >= 0)) top = root ? extra : Math.max(extra, topbarBottom());
    const h = shown ? toc.offsetHeight : 0;
    // no room for one more sticky bar (landscape phone, a view bar already stuck): the chips stay at the answer top
    const fixed = !canStick || (shown && top + h > rootH * 0.3);
    toc.classList.toggle('is-static', fixed);
    st.line = Math.round(top + (fixed ? 0 : h) + 8);
    wrap.style.setProperty('--ans-line', st.line + 'px');
    if (shown) edges(toc.firstElementChild);
    if (st.io) { st.io.disconnect(); st.io = null; }
    if (!shown || typeof IntersectionObserver !== 'function') return;
    // band from the reading line down to ~45% of the screen: whenever the topmost section in it changes, one section
    // has just entered or left the band, so the observer calls back
    const bottom = Math.max(st.line + 40, rootH * 0.45);
    st.io = new IntersectionObserver(() => spy(st), {
      root,
      rootMargin: bottom < rootH ? '-' + st.line + 'px 0px -' + Math.round(rootH - bottom) + 'px 0px' : '0px',
    });
    sections(wrap).forEach(s => st.io.observe(s));
  }

  // highlight the topmost section crossing the reading band (before the answer: the first; after it: the last)
  function spy(st) {
    const wrap = st.wrap;
    if (!wrap.isConnected) { drop(st); return; }
    if (wrap.classList.contains('is-step') || Date.now() < st.lock) return;   // step mode: show() picks the chip
    const top0 = st.root ? st.root.getBoundingClientRect().top : 0;
    const rootH = st.root ? st.root.clientHeight : window.innerHeight;
    const line = top0 + st.line, bottom = top0 + Math.max(st.line + 40, rootH * 0.45);
    const secs = sections(wrap);
    let cur = -1, first = -1, last = -1, reached = false;
    for (let i = 0; i < secs.length; i++) {
      const r = secs[i].getBoundingClientRect();
      if (!r.height) continue;   // hidden by 🎯
      if (first < 0) first = i;
      last = i;
      if (r.top <= line) reached = true;
      if (cur < 0 && r.bottom > line && r.top < bottom) cur = i;
    }
    if (cur < 0) cur = reached ? last : first;
    if (cur >= 0) setCur(wrap, cur);
  }

  function setCur(wrap, i) {
    const toc = own(wrap, '[data-ans-toc]');
    if (!toc) return;
    let moved = null;
    toc.querySelectorAll('[data-ans-goto]').forEach(c => {
      const on = Number(c.dataset.ansGoto) === i, was = c.getAttribute('aria-current') === 'true';
      if (on === was) return;
      if (on) { c.setAttribute('aria-current', 'true'); moved = c; } else c.removeAttribute('aria-current');
    });
    if (moved) center(moved);
  }
  // keep the current chip in the middle of the row (only the row scrolls sideways, never the page)
  function center(chip) {
    const list = chip.parentElement;
    if (!list || list.scrollWidth <= list.clientWidth + 1) return;
    const left = Math.max(0, chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2);
    if (list.scrollTo) list.scrollTo({ left, behavior: behavior() }); else list.scrollLeft = left;
  }
  // fade the edge(s) of the chip row that still hide chips
  function edges(list) {
    if (!list) return;
    const max = list.scrollWidth - list.clientWidth, x = list.scrollLeft;
    const v = (max > 1 && x > 1 ? 'l' : '') + (max > 1 && x < max - 1 ? 'r' : '');
    if (list.parentElement.getAttribute('data-more') !== v) list.parentElement.setAttribute('data-more', v);
  }

  // Bring el's top to the reading line: just below the top bar, the sticky table of contents and any view bar.
  // force=false only moves when el starts above the line (Tiếp/Trước: the new part replaces a long one in place).
  function toLine(wrap, el, force) {
    if (!el || !el.getBoundingClientRect) return;
    const st = states.get(wrap) || (own(wrap, '[data-ans-toc]') ? wire(wrap) : null);
    const root = st && st.root;
    const line = st ? st.line : topbarBottom() + 12;
    const top = el.getBoundingClientRect().top - (root ? root.getBoundingClientRect().top : 0);
    if ((!force && top >= line - 2) || Math.abs(top - line) < 2) return;
    (root || window).scrollBy({ top: top - line, behavior: behavior() });
  }
  function goTo(wrap, i) {
    if (wrap.classList.contains('is-step')) { show(wrap, i); return; }
    const sec = own(wrap, '[data-ans-sec="' + i + '"]');
    if (!sec || !sec.getClientRects().length) return;
    sec.open = true;
    const st = wire(wrap);
    if (st) st.lock = Date.now() + 900;   // no flicker through the sections passed on the way
    setCur(wrap, i);
    toLine(wrap, sec, true);
    const sum = sec.querySelector(':scope > summary');   // keyboard and screen readers continue from the section
    if (sum) { try { sum.focus({ preventScroll: true }); } catch (e) { /* very old engines */ } }
  }

  // 🎯 one preference for every answer: the clicked button stays under the pointer while answers above it change height
  function setFocus(on, btn) {
    focusPref = on;
    try { localStorage.setItem(PREF, on ? '1' : '0'); } catch (e) { /* private mode: this page view only */ }
    const wrap = btn.closest('[data-ans]'), st = wrap && states.get(wrap);
    const scroller = (st && st.root) || window;
    const before = btn.getBoundingClientRect().top;
    document.querySelectorAll('.ans[data-sample]').forEach(w => {
      w.classList.toggle('is-focus', on);
      const b = w.querySelector(':scope > .ans-bar [data-ans-focus]');
      if (b) b.setAttribute('aria-pressed', String(on));
    });
    const d = btn.getBoundingClientRect().top - before;
    if (Math.abs(d) > 1) scroller.scrollBy(0, d);
    live.forEach(s => { if (s.wrap.isConnected) layout(s); });   // the table of contents hides / shows: new reading line
  }

  function show(wrap, i) {
    const secs = sections(wrap), n = secs.length;
    if (!n) return;
    i = Math.max(0, Math.min(n - 1, i));
    wrap.dataset.step = String(i);
    secs.forEach((s, j) => { s.hidden = j !== i; if (j === i) s.open = true; });
    const pr = wrap.querySelector('[data-ans-progress]');
    if (pr) { pr.hidden = false; pr.textContent = t('progress', { i: i + 1, n }); }
    const prev = wrap.querySelector('[data-ans-prev]'), next = wrap.querySelector('[data-ans-next]');
    if (prev) prev.disabled = i === 0;
    if (next) next.disabled = i === n - 1;
    const recall = own(wrap, '.ans-recall');
    if (recall) recall.hidden = i !== n - 1;
    const tip = own(wrap, '[data-ans-tip]');
    if (tip) tip.hidden = i !== n - 1;   // the Senior tip closes the last step, next to the recall prompt
    setCur(wrap, i);
    toLine(wrap, secs[i], false);
  }
  function setStepMode(wrap, on) {
    if (on) lastWrap = wrap;
    wrap.classList.toggle('is-step', on);
    const btn = wrap.querySelector('[data-ans-mode]');
    if (btn) btn.textContent = on ? t('all') : t('step');
    const steps = own(wrap, '.ans-steps');
    if (steps) steps.hidden = !on;
    // step mode walks through every part: 🎯 is paused (CSS ignores .is-focus while .is-step) and its button disabled
    const fb = wrap.querySelector(':scope > .ans-bar [data-ans-focus]');
    if (fb) {
      if (on) fb.setAttribute('aria-disabled', 'true'); else fb.removeAttribute('aria-disabled');
      fb.title = t(on ? 'focusStep' : 'focusHint');
    }
    const st = states.get(wrap);
    if (st) layout(st);   // 🎯 may show / hide the table of contents
    if (on) show(wrap, 0);
    else {
      sections(wrap).forEach(s => { s.hidden = false; });
      const pr = wrap.querySelector('[data-ans-progress]'); if (pr) pr.hidden = true;
      const recall = own(wrap, '.ans-recall'); if (recall) recall.hidden = true;
      const tip = own(wrap, '[data-ans-tip]'); if (tip) tip.hidden = false;
    }
  }
  document.addEventListener('click', e => {
    const tgt = e.target;
    if (!tgt || !tgt.closest) return;
    const wrap = tgt.closest('[data-ans]');
    if (!wrap) return;
    lastWrap = wrap;
    const read = tgt.closest('[data-ans-read]');
    if (read) { e.preventDefault(); e.stopPropagation(); speak(read); return; }   // inside <summary>: do not fold
    const go = tgt.closest('[data-ans-goto]');
    if (go) { goTo(wrap, Number(go.dataset.ansGoto)); return; }
    const focus = tgt.closest('[data-ans-focus]');
    if (focus) { if (focus.getAttribute('aria-disabled') !== 'true') setFocus(!wrap.classList.contains('is-focus'), focus); return; }
    if (tgt.closest('[data-ans-mode]')) { setStepMode(wrap, !wrap.classList.contains('is-step')); return; }
    if (tgt.closest('[data-ans-next]')) { show(wrap, Number(wrap.dataset.step || 0) + 1); return; }
    if (tgt.closest('[data-ans-prev]')) { show(wrap, Number(wrap.dataset.step || 0) - 1); return; }
    const fold = tgt.closest('[data-ans-fold]');
    if (fold) {
      const secs = sections(wrap);
      const anyOpen = Array.prototype.some.call(secs, s => s.open);
      secs.forEach(s => { s.open = !anyOpen; });
      fold.textContent = anyOpen ? t('openAll') : t('foldAll');
    }
  });
  // ← → move between steps of the answer that is in step mode and on screen (ignored while typing)
  const shown = el => !!el && el.isConnected && el.getClientRects().length > 0;   // not display:none / detached
  function stepTarget() {
    if (lastWrap && lastWrap.classList.contains('is-step') && shown(lastWrap)) return lastWrap;
    const all = document.querySelectorAll('.ans.is-step');
    for (let i = 0; i < all.length; i++) if (shown(all[i])) return all[i];
    return null;
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;   // Alt+← is browser Back
    const el = e.target;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
    const wrap = stepTarget();
    if (!wrap) return;
    const modal = document.querySelector('dialog[open]');   // e.g. glossary modal over the answer: leave its keys alone
    if (modal && !modal.contains(wrap)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    show(wrap, Number(wrap.dataset.step || 0) + (e.key === 'ArrowRight' ? 1 : -1));
  }, true);
  // the chip row scrolled sideways (swipe, Tab to an off-screen chip): update its edge fades
  document.addEventListener('scroll', e => {
    const el = e.target;
    if (el && el.classList && el.classList.contains('ans-toc-list')) edges(el);
  }, { capture: true, passive: true });
  let resizeTimer = 0;
  window.addEventListener && window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { sweep(); live.forEach(st => layout(st)); }, 150);
  });
  window.addEventListener && window.addEventListener('hashchange', () => { stopSpeech(); queueScan(); });
  // new answers (views render with innerHTML) are found after DOM changes; the same pass drops answers that left
  function start() {
    if (typeof MutationObserver === 'function' && document.body) new MutationObserver(queueScan).observe(document.body, { childList: true, subtree: true });
    queueScan();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
