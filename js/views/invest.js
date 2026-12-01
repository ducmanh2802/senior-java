/*
 * Học đầu tư (#/invest) — CHỈ tài khoản admin (profiles.role = 'admin'). Nội dung giáo dục, không phải khuyến nghị.
 * Routes: #/invest (bài học), #/invest/<inv-NN> (một module), #/invest/tools (công cụ tính), #/invest/journal (nhật ký).
 * Gate: render() kiểm tra App.auth.enabled + App.auth.user + (await App.auth.profile()).role === 'admin' rồi MỚI gọi
 *   App.need(['invest']) (group 'invest' là gated trong data-manifest, không bị prefetch). Không phải admin → chỉ một
 *   thẻ trung tính. ĐÂY LÀ UI GATE: js/data/invest.js vẫn tải công khai được trên site tĩnh (docs/INVEST.md).
 * Lưu: App.store.data.invest = { done: { '<id>': ts }, answers: { '<id>': { '<i>': optionIndex } },
 *   journal: [{ id, topic, thesis, risks, decision, date, createdAt, updatedAt, deleted? }], tools: { <tool>: {…} } }
 *   (journal theo AGENTS §15: id + updatedAt, xoá = deleted: true).
 */
(function () {
  'use strict';
  const esc = s => App.esc(s == null ? '' : s);
  const tr = (k, v) => App.t('invest.' + k, v);
  const TABS = ['lessons', 'tools', 'journal'];
  const LEVEL_CLS = { basic: 'ok', intermediate: 'warn', advanced: 'bad' };
  const DECISIONS = ['research', 'watch', 'buy', 'hold', 'sell', 'skip'];
  const ADMIN_TTL = 5 * 60 * 1000;
  let adminCache = null;          // { uid, ok, at } — avoid a profile() round-trip on every tab switch

  // ---------- state ----------
  function S() {
    const d = App.store.data;
    if (!d.invest || typeof d.invest !== 'object') d.invest = {};
    const s = d.invest;
    if (!s.done || typeof s.done !== 'object') s.done = {};
    if (!s.answers || typeof s.answers !== 'object') s.answers = {};
    if (!Array.isArray(s.journal)) s.journal = [];
    if (!s.tools || typeof s.tools !== 'object') s.tools = {};
    return s;
  }
  function save() { try { App.store.save(); } catch (e) { /* storage blocked */ } }
  function modules() { return (window.INVEST || []).slice().sort((a, b) => a.order - b.order); }

  // ---------- number helpers (VND) ----------
  function group(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function fmtNum(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    const r = Math.round(n);
    return (r < 0 ? '−' : '') + group(Math.abs(r));
  }
  function fmtVnd(n) { const s = fmtNum(n); return s === '—' ? s : s + ' ₫'; }
  function fmtShort(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    const a = Math.abs(n), sign = n < 0 ? '−' : '';
    const dec = x => x.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
    if (a >= 1e9) return sign + dec(a / 1e9) + ' ' + tr('unit.b');
    if (a >= 1e6) return sign + dec(a / 1e6) + ' ' + tr('unit.m');
    return fmtNum(n);
  }
  function fmtPct(n, d) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    return n.toFixed(d == null ? 1 : d).replace('.', ',') + '%';
  }
  /** money: digits only ('1.000.000', '1,000,000', '1 000 000' → 1000000); pct/int: decimal with , or . */
  function parseVal(raw, kind) {
    const s = String(raw == null ? '' : raw).trim();
    if (!s) return NaN;
    if (kind === 'money') { const d = s.replace(/[^\d-]/g, ''); return d ? Number(d) : NaN; }
    const n = parseFloat(s.replace(/\s/g, '').replace(',', '.'));
    return kind === 'int' ? Math.round(n) : n;
  }

  // ---------- calculators (pure; also used by the Node check) ----------
  const CALC = {
    /** monthly compounding at rate/12, contribution at the END of each month; real = nominal / (1+inflation)^t */
    compound({ initial, monthly, years, rate, inflation }) {
      const P = Math.max(0, initial || 0), C = Math.max(0, monthly || 0), Y = Math.max(0, Math.min(60, Math.round(years || 0)));
      const i = (rate || 0) / 100 / 12, inf = (inflation || 0) / 100;
      let bal = P, paid = P;
      const rows = [];
      for (let y = 1; y <= Y; y++) {
        for (let m = 0; m < 12; m++) { bal = bal * (1 + i) + C; paid += C; }
        rows.push({ year: y, paid, nominal: bal, real: bal / Math.pow(1 + inf, y) });
      }
      const last = rows[rows.length - 1] || { paid: P, nominal: P, real: P };
      return { rows, paid: last.paid, nominal: last.nominal, real: last.real, gain: last.nominal - last.paid };
    },
    emergency({ expense, months, savings, add }) {
      const E = Math.max(0, expense || 0), M = Math.max(0, months || 0), Sv = Math.max(0, savings || 0), A = Math.max(0, add || 0);
      const target = E * M, gap = Math.max(0, target - Sv);
      return { target, gap, coverage: E > 0 ? Sv / E : NaN, monthsToGoal: gap === 0 ? 0 : (A > 0 ? Math.ceil(gap / A) : NaN) };
    },
    /** illustrative rule of thumb: (100|110|120 − age) % equities, clamp 10..90; ≤ 10% gold; rest fixed income/deposits */
    allocation({ age, risk, amount }) {
      const base = { conservative: 100, balanced: 110, growth: 120 }[risk] || 110;
      const a = Math.max(18, Math.min(90, Math.round(age || 30)));
      const equity = Math.max(10, Math.min(90, base - a));
      const gold = Math.min(10, 100 - equity);
      const fixed = 100 - equity - gold;
      const amt = Math.max(0, amount || 0);
      return { equity, fixed, gold, amounts: { equity: amt * equity / 100, fixed: amt * fixed / 100, gold: amt * gold / 100 } };
    },
    /** shares = min(maxLoss / (entry − stop), capital / entry), rounded down to the lot size; fees not included */
    position({ capital, risk, entry, stop, lot }) {
      const K = capital || 0, r = risk || 0, P = entry || 0, St = stop || 0, L = Math.max(1, Math.round(lot || 1));
      if (!(K > 0) || !(r > 0) || !(P > 0) || !(St >= 0)) return { error: 'input' };
      if (St >= P) return { error: 'stop' };
      const perShare = P - St, maxLoss = K * r / 100;
      const byRisk = Math.floor(maxLoss / perShare), byCapital = Math.floor(K / P);
      const qty = Math.floor(Math.min(byRisk, byCapital) / L) * L;
      return { perShare, maxLoss, qty, capped: byCapital < byRisk, value: qty * P, pctCapital: qty * P / K * 100,
        loss: qty * perShare, stopPct: perShare / P * 100 };
    },
  };

  const TOOL_DEFAULTS = {
    compound: { initial: 0, monthly: 5000000, years: 15, rate: 10, inflation: 4 },
    emergency: { expense: 15000000, months: 6, savings: 30000000, add: 5000000 },
    allocation: { age: 30, risk: 'balanced', amount: 500000000 },
    position: { capital: 200000000, risk: 1, entry: 25000, stop: 23000, lot: 100 },
  };
  const FIELDS = {
    compound: [['initial', 'money'], ['monthly', 'money'], ['years', 'int'], ['rate', 'pct'], ['inflation', 'pct']],
    emergency: [['expense', 'money'], ['months', 'int'], ['savings', 'money'], ['add', 'money']],
    allocation: [['age', 'int'], ['risk', 'select'], ['amount', 'money']],
    position: [['capital', 'money'], ['risk', 'pct'], ['entry', 'money'], ['stop', 'money'], ['lot', 'int']],
  };
  function toolInput(tool) {
    const saved = S().tools[tool] || {};
    const out = {};
    FIELDS[tool].forEach(([k, kind]) => {
      const v = saved[k] != null ? saved[k] : TOOL_DEFAULTS[tool][k];
      out[k] = kind === 'select' ? v : (typeof v === 'number' ? v : parseVal(v, kind));
    });
    return out;
  }

  // ---------- journal ops (pure on S(); the form handlers call these) ----------
  function newId() { return 'j-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function clip(s, n) { return String(s == null ? '' : s).trim().slice(0, n); }
  function journalList() {
    return S().journal.filter(e => e && !e.deleted)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (b.updatedAt || 0) - (a.updatedAt || 0));
  }
  function upsertEntry(fields, id) {
    const s = S(), now = Date.now();
    const data = {
      topic: clip(fields.topic, 120), thesis: clip(fields.thesis, 4000), risks: clip(fields.risks, 4000),
      decision: DECISIONS.indexOf(fields.decision) >= 0 ? fields.decision : 'research',
      date: /^\d{4}-\d{2}-\d{2}$/.test(fields.date || '') ? fields.date : App.dayKey(now),
    };
    if (!data.topic) return null;
    let e = id ? s.journal.find(x => x && x.id === id && !x.deleted) : null;
    if (e) Object.assign(e, data, { updatedAt: now });
    else { e = Object.assign({ id: newId(), createdAt: now, updatedAt: now }, data); s.journal.push(e); }
    save();
    return e;
  }
  function removeEntry(id) {
    const e = S().journal.find(x => x && x.id === id);
    if (!e) return false;
    e.deleted = true; e.updatedAt = Date.now();
    ['topic', 'thesis', 'risks'].forEach(k => { e[k] = ''; });   // tombstone: keep id/updatedAt for sync, drop the text
    save();
    return true;
  }

  // ---------- HTML ----------
  function deniedHtml() {
    return '<div class="card invest-denied" role="status"><h2>🔒 ' + esc(tr('denied')) + '</h2></div>';
  }
  function headHtml(tab) {
    const tabs = TABS.map((t, i) => '<a class="chip' + (t === tab ? ' active' : '') + '" href="#/invest' + (t === 'lessons' ? '' : '/' + t) +
      '"' + (t === tab ? ' aria-current="page"' : '') + '>' + esc(tr('tab.' + t)) + ' <kbd>' + (i + 1) + '</kbd></a>').join('');
    return '<div class="page-head"><div><h1>📈 ' + esc(tr('title')) + '</h1><p class="muted">' + esc(tr('sub')) + '</p></div></div>' +
      '<div class="invest-disclaimer card" role="note">⚠️ ' + esc(tr('disclaimer')) + '</div>' +
      '<nav class="chips invest-tabs" aria-label="' + esc(tr('tabsAria')) + '">' + tabs + '</nav>';
  }
  function quizScore(m) {
    const ans = S().answers[m.id] || {};
    const list = m.check || [];
    const answered = list.filter((c, i) => ans[i] != null).length;
    const right = list.filter((c, i) => ans[i] === c.answer).length;
    return { answered, right, total: list.length };
  }
  function lessonsHtml() {
    const list = modules(), s = S();
    const done = list.filter(m => s.done[m.id]).length;
    const pct = list.length ? Math.round(done / list.length * 100) : 0;
    const cards = list.map(m => {
      const q = quizScore(m);
      return '<a class="card invest-mod' + (s.done[m.id] ? ' is-done' : '') + '" href="#/invest/' + esc(m.id) + '">' +
        '<div class="invest-mod-top"><span class="invest-num">' + esc(m.order) + '</span>' +
        '<span class="badge ' + (LEVEL_CLS[m.level] || '') + '">' + esc(tr('level.' + m.level)) + '</span>' +
        '<span class="muted">⏱ ' + esc(tr('minutes', { n: m.minutes })) + '</span>' +
        (s.done[m.id] ? '<span class="badge ok">✓ ' + esc(tr('done')) + '</span>' : '') + '</div>' +
        '<h3 lang="vi">' + esc(m.title) + '</h3>' +
        '<div class="muted invest-mod-meta">' + esc(tr('quizScore', { right: q.right, total: q.total, answered: q.answered })) + '</div></a>';
    }).join('');
    return '<div class="card invest-progress"><div class="row"><b>' + esc(tr('progress', { done: done, total: list.length })) + '</b>' +
      '<span class="muted">' + pct + '%</span></div>' +
      '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i class="accent" style="width:' + pct + '%"></i></div></div>' +
      (list.length ? '<div class="invest-grid">' + cards + '</div>' : '<div class="empty">' + esc(tr('empty')) + '</div>');
  }
  function moduleHtml(m) {
    const list = modules(), idx = list.indexOf(m), s = S();
    const prev = list[idx - 1], next = list[idx + 1];
    const ans = s.answers[m.id] || {};
    const checks = (m.check || []).map((c, i) => {
      const chosen = ans[i];
      const opts = c.options.map((o, j) => {
        let cls = 'btn invest-opt';
        if (chosen != null && j === c.answer) cls += ' ok';
        else if (chosen === j) cls += ' bad';
        return '<button type="button" class="' + cls + '" data-act="answer" data-q="' + i + '" data-o="' + j + '"' +
          (chosen === j ? ' aria-pressed="true"' : '') + '><b>' + 'ABCD'[j] + '.</b> ' + esc(o) + '</button>';
      }).join('');
      const verdict = chosen == null ? '' : (chosen === c.answer ? '<span class="badge ok">✓ ' + esc(tr('right')) + '</span>' : '<span class="badge bad">✗ ' + esc(tr('wrong')) + '</span>');
      return '<div class="card invest-q"><div class="invest-q-head"><b>' + esc(tr('question', { n: i + 1 })) + '</b> ' + verdict + '</div>' +
        '<div class="md" lang="vi">' + App.md(c.q) + '</div><div class="invest-opts">' + opts + '</div>' +
        (chosen != null ? '<div class="md invest-explain" lang="vi">' + App.md(c.explain || '') + '</div>' : '') + '</div>';
    }).join('');
    const isDone = !!s.done[m.id];
    return '<p><a href="#/invest">← ' + esc(tr('back')) + '</a></p>' +
      '<article class="invest-article"><div class="invest-mod-top"><span class="invest-num">' + esc(m.order) + '</span>' +
      '<span class="badge ' + (LEVEL_CLS[m.level] || '') + '">' + esc(tr('level.' + m.level)) + '</span>' +
      '<span class="muted">⏱ ' + esc(tr('minutes', { n: m.minutes })) + '</span></div>' +
      '<h2 lang="vi">' + esc(m.title) + '</h2>' +
      '<div class="card invest-goals"><b>' + esc(tr('goals')) + '</b><ul lang="vi">' + (m.goals || []).map(g => '<li>' + esc(g) + '</li>').join('') + '</ul></div>' +
      '<div class="card md invest-body" lang="vi">' + App.md(m.body || '') + '</div>' +
      (checks ? '<h3>' + esc(tr('check')) + '</h3>' + checks : '') +
      '<div class="row invest-foot">' +
      '<button type="button" class="btn ' + (isDone ? '' : 'primary') + '" data-act="done" aria-pressed="' + isDone + '">' +
      esc(isDone ? tr('undone') : tr('markDone')) + ' <kbd>D</kbd></button>' +
      (m.check && m.check.length ? '<button type="button" class="btn" data-act="reset">' + esc(tr('resetQuiz')) + '</button>' : '') +
      '</div><div class="row invest-pager">' +
      (prev ? '<a class="btn" href="#/invest/' + esc(prev.id) + '">← ' + esc(prev.order + '. ' + prev.title) + ' <kbd>←</kbd></a>' : '<span></span>') +
      (next ? '<a class="btn" href="#/invest/' + esc(next.id) + '"><kbd>→</kbd> ' + esc(next.order + '. ' + next.title) + ' →</a>' : '') +
      '</div></article>';
  }

  // tools
  function fieldHtml(tool, k, kind, v) {
    const id = 'inv-' + tool + '-' + k;
    const label = '<label for="' + id + '">' + esc(tr('f.' + tool + '.' + k)) + '</label>';
    if (kind === 'select') {
      const opts = ['conservative', 'balanced', 'growth'].map(o => '<option value="' + o + '"' + (o === v ? ' selected' : '') + '>' + esc(tr('risk.' + o)) + '</option>').join('');
      return '<div class="invest-field">' + label + '<select class="select" id="' + id + '" data-tool="' + tool + '" data-k="' + k + '" data-kind="select">' + opts + '</select></div>';
    }
    const shown = typeof v === 'number' && isFinite(v) ? (kind === 'money' ? fmtNum(v) : String(v).replace('.', ',')) : '';
    return '<div class="invest-field">' + label + '<input class="input" id="' + id + '" type="text" inputmode="' + (kind === 'money' || kind === 'int' ? 'numeric' : 'decimal') +
      '" autocomplete="off" data-tool="' + tool + '" data-k="' + k + '" data-kind="' + kind + '" value="' + esc(shown) + '"></div>';
  }
  function stat(label, value, cls) {
    return '<div class="invest-stat' + (cls ? ' ' + cls : '') + '"><span class="muted">' + esc(label) + '</span><b>' + esc(value) + '</b></div>';
  }
  function chartSvg(rows) {
    if (!rows.length) return '';
    const W = 600, H = 180, pad = 4, max = Math.max.apply(null, rows.map(r => r.nominal)) || 1;
    const bw = (W - pad * 2) / rows.length;
    const bars = rows.map((r, i) => {
      const x = pad + i * bw, hn = r.nominal / max * (H - 20), hr = Math.max(0, r.real) / max * (H - 20), hp = r.paid / max * (H - 20);
      const w = Math.max(1, bw * 0.8);
      return '<g><title>' + esc(tr('yearN', { n: r.year }) + ': ' + fmtVnd(r.nominal) + ' / ' + fmtVnd(r.real)) + '</title>' +
        '<rect class="b-nom" x="' + x.toFixed(1) + '" y="' + (H - hn).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hn.toFixed(1) + '"></rect>' +
        '<rect class="b-real" x="' + x.toFixed(1) + '" y="' + (H - hr).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hr.toFixed(1) + '"></rect>' +
        '<rect class="b-paid" x="' + x.toFixed(1) + '" y="' + (H - hp).toFixed(1) + '" width="' + w.toFixed(1) + '" height="2"></rect></g>';
    }).join('');
    return '<svg class="invest-chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(tr('chartAria')) + '">' + bars + '</svg>' +
      '<div class="invest-legend muted"><span class="lg-nom"></span>' + esc(tr('legend.nominal')) + ' <span class="lg-real"></span>' + esc(tr('legend.real')) +
      ' <span class="lg-paid"></span>' + esc(tr('legend.paid')) + '</div>';
  }
  function resultHtml(tool) {
    const v = toolInput(tool);
    if (tool === 'compound') {
      const r = CALC.compound(v);
      const step = r.rows.length > 15 ? 5 : 1;
      const rows = r.rows.filter(x => x.year % step === 0 || x.year === r.rows.length)
        .map(x => '<tr><td>' + x.year + '</td><td>' + esc(fmtVnd(x.paid)) + '</td><td>' + esc(fmtVnd(x.nominal)) + '</td><td>' + esc(fmtVnd(x.real)) + '</td></tr>').join('');
      return '<div class="invest-stats">' + stat(tr('r.paid'), fmtVnd(r.paid)) + stat(tr('r.nominal'), fmtVnd(r.nominal), 'is-accent') +
        stat(tr('r.gain'), fmtVnd(r.gain)) + stat(tr('r.real'), fmtVnd(r.real)) + '</div>' +
        '<p class="muted">' + esc(tr('r.realNote', { short: fmtShort(r.real) })) + '</p>' + chartSvg(r.rows) +
        (rows ? '<div class="invest-table"><table><thead><tr><th>' + esc(tr('th.year')) + '</th><th>' + esc(tr('th.paid')) + '</th><th>' +
          esc(tr('th.nominal')) + '</th><th>' + esc(tr('th.real')) + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '');
    }
    if (tool === 'emergency') {
      const r = CALC.emergency(v);
      return '<div class="invest-stats">' + stat(tr('r.target'), fmtVnd(r.target), 'is-accent') + stat(tr('r.gap'), fmtVnd(r.gap), r.gap > 0 ? 'is-warn' : 'is-ok') +
        stat(tr('r.coverage'), isFinite(r.coverage) ? tr('monthsN', { n: r.coverage.toFixed(1).replace('.', ',') }) : '—') +
        stat(tr('r.toGoal'), r.monthsToGoal === 0 ? tr('reached') : (isFinite(r.monthsToGoal) ? tr('monthsN', { n: r.monthsToGoal }) : '—')) + '</div>';
    }
    if (tool === 'allocation') {
      const r = CALC.allocation(v);
      const seg = (k, p) => p > 0 ? '<span class="seg seg-' + k + '" style="width:' + p + '%">' + p + '%</span>' : '';
      return '<div class="invest-alloc" role="img" aria-label="' + esc(tr('allocAria', { e: r.equity, f: r.fixed, g: r.gold })) + '">' +
        seg('equity', r.equity) + seg('fixed', r.fixed) + seg('gold', r.gold) + '</div>' +
        '<div class="invest-stats">' + stat(tr('r.equity') + ' (' + r.equity + '%)', fmtVnd(r.amounts.equity)) +
        stat(tr('r.fixed') + ' (' + r.fixed + '%)', fmtVnd(r.amounts.fixed)) + stat(tr('r.gold') + ' (' + r.gold + '%)', fmtVnd(r.amounts.gold)) + '</div>' +
        '<p class="muted">' + esc(tr('allocNote')) + '</p>';
    }
    const r = CALC.position(v);
    if (r.error) return '<p class="invest-err" role="alert">' + esc(tr(r.error === 'stop' ? 'err.stop' : 'err.input')) + '</p>';
    return '<div class="invest-stats">' + stat(tr('r.maxLoss'), fmtVnd(r.maxLoss)) + stat(tr('r.perShare'), fmtVnd(r.perShare) + ' (' + fmtPct(r.stopPct) + ')') +
      stat(tr('r.qty'), fmtNum(r.qty), 'is-accent') + stat(tr('r.value'), fmtVnd(r.value) + ' (' + fmtPct(r.pctCapital) + ')') +
      stat(tr('r.loss'), fmtVnd(r.loss)) + '</div>' +
      (r.capped ? '<p class="muted">' + esc(tr('r.capped')) + '</p>' : '') + '<p class="muted">' + esc(tr('posNote')) + '</p>';
  }
  function toolsHtml() {
    return ['compound', 'emergency', 'allocation', 'position'].map(tool => {
      const v = toolInput(tool);
      return '<section class="card invest-tool" aria-labelledby="inv-h-' + tool + '"><h2 id="inv-h-' + tool + '">' + esc(tr('tool.' + tool)) + '</h2>' +
        '<p class="muted">' + esc(tr('tool.' + tool + '.desc')) + '</p>' +
        '<div class="invest-form">' + FIELDS[tool].map(([k, kind]) => fieldHtml(tool, k, kind, v[k])).join('') + '</div>' +
        '<div class="invest-result" data-res="' + tool + '" aria-live="polite">' + resultHtml(tool) + '</div>' +
        '<button type="button" class="btn sm" data-act="tool-reset" data-tool="' + tool + '">' + esc(tr('resetTool')) + '</button></section>';
    }).join('');
  }

  // journal
  function journalHtml(editId) {
    const e = editId ? S().journal.find(x => x && x.id === editId && !x.deleted) : null;
    const f = e || { topic: '', thesis: '', risks: '', decision: 'research', date: App.dayKey(Date.now()) };
    const dopts = DECISIONS.map(d => '<option value="' + d + '"' + (d === f.decision ? ' selected' : '') + '>' + esc(tr('dec.' + d)) + '</option>').join('');
    const items = journalList().map(x => '<article class="card invest-entry"><div class="invest-entry-head">' +
      '<b>' + esc(x.topic) + '</b><span class="badge">' + esc(tr('dec.' + x.decision)) + '</span><span class="muted">' + esc(x.date) + '</span></div>' +
      (x.thesis ? '<div><span class="muted">' + esc(tr('j.thesis')) + ':</span><p class="invest-pre">' + esc(x.thesis) + '</p></div>' : '') +
      (x.risks ? '<div><span class="muted">' + esc(tr('j.risks')) + ':</span><p class="invest-pre">' + esc(x.risks) + '</p></div>' : '') +
      '<div class="row"><button type="button" class="btn sm" data-act="j-edit" data-id="' + esc(x.id) + '">✏️ ' + esc(tr('edit')) + '</button>' +
      '<button type="button" class="btn sm bad" data-act="j-del" data-id="' + esc(x.id) + '">🗑 ' + esc(tr('delete')) + '</button></div></article>').join('');
    return '<form class="card invest-jform" data-jform data-id="' + esc(e ? e.id : '') + '"><h2>' + esc(e ? tr('j.editTitle') : tr('j.newTitle')) + '</h2>' +
      '<p class="muted">' + esc(tr('j.privacy')) + '</p>' +
      '<div class="invest-form"><div class="invest-field"><label for="inv-j-topic">' + esc(tr('j.topic')) + '</label>' +
      '<input class="input" id="inv-j-topic" name="topic" maxlength="120" required value="' + esc(f.topic) + '"></div>' +
      '<div class="invest-field"><label for="inv-j-date">' + esc(tr('j.date')) + '</label><input class="input" id="inv-j-date" name="date" type="date" value="' + esc(f.date) + '"></div>' +
      '<div class="invest-field"><label for="inv-j-dec">' + esc(tr('j.decision')) + '</label><select class="select" id="inv-j-dec" name="decision">' + dopts + '</select></div></div>' +
      '<div class="invest-field"><label for="inv-j-thesis">' + esc(tr('j.thesis')) + '</label><textarea class="textarea" id="inv-j-thesis" name="thesis" rows="4" maxlength="4000" placeholder="' + esc(tr('j.thesisPh')) + '">' + esc(f.thesis) + '</textarea></div>' +
      '<div class="invest-field"><label for="inv-j-risks">' + esc(tr('j.risks')) + '</label><textarea class="textarea" id="inv-j-risks" name="risks" rows="3" maxlength="4000" placeholder="' + esc(tr('j.risksPh')) + '">' + esc(f.risks) + '</textarea></div>' +
      '<div class="row"><button type="submit" class="btn primary">' + esc(e ? tr('j.update') : tr('j.add')) + '</button>' +
      (e ? '<button type="button" class="btn" data-act="j-cancel">' + esc(tr('cancel')) + '</button>' : '') + '</div></form>' +
      '<h2>' + esc(tr('j.list', { n: journalList().length })) + '</h2>' +
      (items || '<div class="empty">' + esc(tr('j.empty')) + '</div>');
  }

  function pageHtml(params) {
    const p = params[0] || '';
    if (p === 'tools') return headHtml('tools') + toolsHtml();
    if (p === 'journal') return headHtml('journal') + journalHtml(null);
    const m = p ? modules().find(x => x.id === p) : null;
    if (p && !m) return headHtml('lessons') + '<div class="empty">' + esc(tr('notFound')) + '</div>' + lessonsHtml();
    return headHtml('lessons') + (m ? moduleHtml(m) : lessonsHtml());
  }

  // ---------- admin gate ----------
  async function isAdmin() {
    const A = App.auth;
    if (!A || !A.enabled || !A.user) return false;
    const uid = A.user.id;
    if (adminCache && adminCache.uid === uid && Date.now() - adminCache.at < ADMIN_TTL) return adminCache.ok;
    let ok = false;
    try { const p = await A.profile(); ok = !!p && p.role === 'admin'; } catch (e) { ok = false; }
    adminCache = { uid, ok, at: Date.now() };
    return ok;
  }

  const view = {
    get title() { return tr('title'); },
    render(root, params) {
      params = params || [];
      let alive = true, gateSeq = 0, editId = null, toolTimer = null, unlocked = false;

      function draw() { root.innerHTML = pageHtml(params); }
      async function gate() {
        const my = ++gateSeq;
        unlocked = false;
        root.innerHTML = '<div class="card muted" role="status">' + esc(tr('checking')) + '</div>';
        const ok = await isAdmin();
        if (!alive || my !== gateSeq) return;
        if (!ok) { root.innerHTML = deniedHtml(); return; }
        await App.need(['invest']);               // gated group: loaded only now, after the admin check
        if (!alive || my !== gateSeq) return;
        unlocked = true;
        draw();
      }

      function onClick(ev) {
        if (!unlocked) return;
        const b = ev.target.closest && ev.target.closest('[data-act]');
        if (!b) return;
        const act = b.dataset.act, s = S();
        const m = modules().find(x => x.id === params[0]);
        if (act === 'answer' && m) {
          const qi = +b.dataset.q, oi = +b.dataset.o;
          (s.answers[m.id] = s.answers[m.id] || {})[qi] = oi;
          save(); draw();
        } else if (act === 'reset' && m) {
          delete s.answers[m.id]; save(); draw();
        } else if (act === 'done' && m) {
          if (s.done[m.id]) delete s.done[m.id]; else s.done[m.id] = Date.now();
          save(); draw();
        } else if (act === 'tool-reset') {
          delete s.tools[b.dataset.tool]; save(); draw();
        } else if (act === 'j-edit') {
          editId = b.dataset.id; root.innerHTML = headHtml('journal') + journalHtml(editId);
          const t = root.querySelector('#inv-j-topic'); if (t) t.focus();
        } else if (act === 'j-cancel') {
          editId = null; draw();
        } else if (act === 'j-del') {
          if (window.confirm(tr('j.confirmDel'))) { removeEntry(b.dataset.id); editId = null; draw(); }
        }
      }
      function onInput(ev) {
        if (!unlocked) return;
        const el = ev.target;
        if (!el || !el.dataset || !el.dataset.tool || !el.dataset.k) return;
        const tool = el.dataset.tool, s = S();
        const cur = Object.assign({}, s.tools[tool] || {});
        cur[el.dataset.k] = el.dataset.kind === 'select' ? el.value : parseVal(el.value, el.dataset.kind);
        if (el.dataset.kind !== 'select' && !isFinite(cur[el.dataset.k])) delete cur[el.dataset.k];
        s.tools[tool] = cur;
        const box = root.querySelector('[data-res="' + tool + '"]');
        if (box) box.innerHTML = resultHtml(tool);
        clearTimeout(toolTimer);
        toolTimer = setTimeout(save, 800);
      }
      function onSubmit(ev) {
        const form = ev.target;
        if (!unlocked || !form || !form.hasAttribute || !form.hasAttribute('data-jform')) return;
        ev.preventDefault();
        const val = n => (form.elements[n] ? form.elements[n].value : '');
        const e = upsertEntry({ topic: val('topic'), thesis: val('thesis'), risks: val('risks'), decision: val('decision'), date: val('date') }, form.dataset.id || null);
        if (!e) { const t = root.querySelector('#inv-j-topic'); if (t) t.focus(); return; }
        editId = null; draw();
      }
      root.addEventListener('click', onClick);
      root.addEventListener('input', onInput);
      root.addEventListener('change', onInput);
      root.addEventListener('submit', onSubmit);
      const offKey = App.onKey(ev => {
        if (!unlocked || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        const k = ev.key;
        if (k === '1' || k === '2' || k === '3') { App.navigate('#/invest' + (k === '1' ? '' : '/' + TABS[+k - 1])); return; }
        const list = modules(), i = list.findIndex(x => x.id === params[0]);
        if (i < 0) return;
        if (k === 'ArrowLeft' && list[i - 1]) App.navigate('#/invest/' + list[i - 1].id);
        else if (k === 'ArrowRight' && list[i + 1]) App.navigate('#/invest/' + list[i + 1].id);
        else if (k === 'd' || k === 'D') { const b = root.querySelector('[data-act="done"]'); if (b) b.click(); }
      });
      const offAuth = App.auth && App.auth.onChange ? App.auth.onChange(() => { adminCache = null; gate(); }) : null;
      gate();
      return () => {
        alive = false;
        clearTimeout(toolTimer);
        if (unlocked) save();
        root.removeEventListener('click', onClick);
        root.removeEventListener('input', onInput);
        root.removeEventListener('change', onInput);
        root.removeEventListener('submit', onSubmit);
        if (typeof offKey === 'function') offKey();
        if (typeof offAuth === 'function') offAuth();
      };
    },
    // for the Node check only (no DOM): pure helpers
    _test: { CALC, fmtVnd, fmtNum, fmtShort, parseVal, pageHtml, deniedHtml, upsertEntry, removeEntry, journalList, isAdmin, S,
      resetAdminCache() { adminCache = null; } },
  };
  App.registerView('invest', view);
})();
