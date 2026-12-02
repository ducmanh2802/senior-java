/* View "pricing" — owner: task T3003. Contract: see AGENTS.md "Views"; payments: docs/PAYMENTS.md.
 * Routes: #/pricing · #/pricing/paid/<orderCode> (payOS return) · #/pricing/cancel/<orderCode> (payOS cancel).
 * The plan is granted only by the signed payOS webhook on the server; this page just polls the order row.
 */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'pricing.title': 'Bảng giá',
      'pricing.lead': 'Toàn bộ nội dung (câu hỏi, bài học, lab, quiz…) luôn miễn phí. Gói Pro mở rộng phần AI: chấm bài, review code, phỏng vấn AI bằng giọng nói.',
      'pricing.free': 'Miễn phí',
      'pricing.pro': 'Pro',
      'pricing.month': '1 tháng',
      'pricing.months3': '3 tháng',
      'pricing.year': '1 năm',
      'pricing.pack': 'Gói 5 phiên phỏng vấn',
      'pricing.perMonth': '≈ {price}/tháng',
      'pricing.popular': 'Mùa phỏng vấn',
      'pricing.best': 'Tiết kiệm nhất',
      'pricing.f.content': 'Toàn bộ nội dung, flashcard, quiz, bài học, lab',
      'pricing.f.aiFree': '{n} lượt AI mỗi ngày (chấm bài, review code, CV/JD) — chạy code có hạn mức riêng 60 lần/ngày',
      'pricing.f.ivFree': '{n} phiên phỏng vấn AI mỗi tuần',
      'pricing.f.aiPro': '{n} lượt AI mỗi ngày',
      'pricing.f.ivPro': '{n} phiên phỏng vấn AI mỗi tháng',
      'pricing.f.sync': 'Đồng bộ tiến độ nhiều thiết bị',
      'pricing.f.extend': 'Mua thêm sẽ cộng dồn thời hạn, không tự gia hạn',
      'pricing.f.pack': '+{n} phiên phỏng vấn AI, dùng khi hết lượt của gói',
      'pricing.f.packExp': 'Hạn dùng {d} ngày kể từ lần mua gần nhất',
      'pricing.f.packAny': 'Dùng được cho cả gói Miễn phí và Pro',
      'pricing.buy': 'Mua bằng VietQR',
      'pricing.buyPack': 'Mua gói phiên',
      'pricing.current': 'Gói hiện tại',
      'pricing.freeBtn': 'Đang dùng',
      'pricing.signIn': 'Đăng nhập để mua',
      'pricing.redirecting': 'Đang tạo đơn và chuyển sang trang thanh toán…',
      'pricing.notOpen': 'Thanh toán chưa mở trên bản này. Bạn vẫn dùng được toàn bộ nội dung và hạn mức miễn phí.',
      'pricing.noAccounts': 'Bản này chưa bật tài khoản, nên chưa thể mua gói. Thanh toán chưa mở.',
      'pricing.my': 'Gói của bạn',
      'pricing.myFree': 'Miễn phí',
      'pricing.myPro': 'Pro đến {date}',
      'pricing.myExpired': 'Pro đã hết hạn ngày {date}',
      'pricing.myAi': 'AI: {n} lượt/ngày',
      'pricing.myIv': 'Phỏng vấn AI: đã dùng {used}/{limit} {per}',
      'pricing.myIvNoUse': 'Phỏng vấn AI: {limit} phiên {per}',
      'pricing.perWeek': 'tuần này', 'pricing.perMonthW': 'tháng này',
      'pricing.myCredits': 'Phiên mua thêm: {n} (hết hạn {date})',
      'pricing.myError': 'Không tải được thông tin gói: {msg}',
      'pricing.checking': 'Đang chờ xác nhận thanh toán từ ngân hàng… (thường vài giây)',
      'pricing.paidOk': '✅ Thanh toán thành công, gói đã được kích hoạt. Cảm ơn bạn!',
      'pricing.paidSlow': 'Chưa nhận được xác nhận. Nếu tài khoản đã bị trừ tiền, gói sẽ tự kích hoạt trong vài phút; tải lại trang để kiểm tra. Mã đơn: {order}.',
      'pricing.paidLogin': 'Đăng nhập lại để kiểm tra trạng thái đơn {order}.',
      'pricing.cancelled': 'Bạn đã huỷ thanh toán. Chưa có khoản nào bị trừ.',
      'pricing.orderFailed': 'Đơn {order} không thành công. Hãy thử lại.',
      'pricing.notes': 'Thanh toán qua payOS bằng VietQR (mọi app ngân hàng). Gói kích hoạt tự động khi ngân hàng xác nhận, không cần gửi ảnh chuyển khoản. Giá đã gồm mọi chi phí, không tự động gia hạn.',
      'pricing.hint': 'Phím tắt: <kbd>1</kbd>–<kbd>4</kbd> chọn nút mua tương ứng.',
    },
    en: {
      'pricing.title': 'Pricing',
      'pricing.lead': 'All content (questions, lessons, labs, quizzes…) stays free. Pro extends the AI features: grading, code review, voice AI interviews.',
      'pricing.free': 'Free',
      'pricing.pro': 'Pro',
      'pricing.month': '1 month',
      'pricing.months3': '3 months',
      'pricing.year': '1 year',
      'pricing.pack': '5 interview sessions',
      'pricing.perMonth': '≈ {price}/month',
      'pricing.popular': 'Interview season',
      'pricing.best': 'Best value',
      'pricing.f.content': 'All content, flashcards, quizzes, lessons, labs',
      'pricing.f.aiFree': '{n} AI uses per day (grading, code review, CV/JD) — code runs have a separate 60/day limit',
      'pricing.f.ivFree': '{n} AI interview sessions per week',
      'pricing.f.aiPro': '{n} AI uses per day',
      'pricing.f.ivPro': '{n} AI interview sessions per month',
      'pricing.f.sync': 'Progress sync across devices',
      'pricing.f.extend': 'Buying again extends the expiry; no auto-renewal',
      'pricing.f.pack': '+{n} AI interview sessions, used after your plan allowance',
      'pricing.f.packExp': 'Valid {d} days from the latest purchase',
      'pricing.f.packAny': 'Works with both Free and Pro',
      'pricing.buy': 'Pay with VietQR',
      'pricing.buyPack': 'Buy sessions',
      'pricing.current': 'Current plan',
      'pricing.freeBtn': 'Active',
      'pricing.signIn': 'Sign in to buy',
      'pricing.redirecting': 'Creating your order and opening the payment page…',
      'pricing.notOpen': 'Payments are not open on this deployment yet. All content and the free quota still work.',
      'pricing.noAccounts': 'Accounts are not enabled on this deployment, so plans cannot be bought. Payments are not open.',
      'pricing.my': 'Your plan',
      'pricing.myFree': 'Free',
      'pricing.myPro': 'Pro until {date}',
      'pricing.myExpired': 'Pro expired on {date}',
      'pricing.myAi': 'AI: {n} uses/day',
      'pricing.myIv': 'AI interviews: {used}/{limit} used {per}',
      'pricing.myIvNoUse': 'AI interviews: {limit} sessions {per}',
      'pricing.perWeek': 'this week', 'pricing.perMonthW': 'this month',
      'pricing.myCredits': 'Extra sessions: {n} (expire {date})',
      'pricing.myError': 'Could not load your plan: {msg}',
      'pricing.checking': 'Waiting for the bank to confirm your payment… (usually a few seconds)',
      'pricing.paidOk': '✅ Payment received, your plan is active. Thank you!',
      'pricing.paidSlow': 'No confirmation yet. If your account was charged, the plan activates within a few minutes; reload to check. Order: {order}.',
      'pricing.paidLogin': 'Sign in again to check order {order}.',
      'pricing.cancelled': 'Payment cancelled. Nothing was charged.',
      'pricing.orderFailed': 'Order {order} did not go through. Please try again.',
      'pricing.notes': 'Paid through payOS with VietQR (any Vietnamese banking app). Your plan activates automatically once the bank confirms; no screenshots needed. Prices are final, no auto-renewal.',
      'pricing.hint': 'Shortcuts: <kbd>1</kbd>–<kbd>4</kbd> focus the matching buy button.',
    },
  });

  const t = (k, v) => App.t(k, v);
  const esc = s => App.esc(s);
  const vnd = n => Number(n).toLocaleString('vi-VN') + 'đ';
  const POLL_MS = 3000, POLL_MAX = 40;   // ~2 minutes

  function productById(id) { return (App.pay && App.pay.PRODUCTS || []).find(p => p.id === id); }

  function card(opts) {
    return '<article class="card pr-card' + (opts.featured ? ' pr-featured' : '') + '">' +
      (opts.badge ? '<span class="badge pr-badge">' + esc(opts.badge) + '</span>' : '') +
      '<h2 class="pr-name">' + esc(opts.name) + '</h2>' +
      '<div class="pr-price">' + esc(opts.price) + (opts.sub ? '<span class="muted small pr-sub">' + esc(opts.sub) + '</span>' : '') + '</div>' +
      '<ul class="pr-feats">' + opts.feats.map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
      '<div class="pr-action">' + opts.action + '</div></article>';
  }

  App.registerView('pricing', {
    get title() { return t('pricing.title'); },
    render(root, params) {
      const mode = params && (params[0] === 'paid' || params[0] === 'cancel') ? params[0] : '';
      const orderCode = mode && /^\d{1,16}/.test(params[1] || '') ? String(parseInt(params[1], 10)) : '';
      const auth = App.auth || { enabled: false, user: null };
      const L = App.pay ? App.pay.LIMITS : { free: { aiDaily: 3, interviews: 2 }, pro: { aiDaily: 40, interviews: 30 } };
      let pollTimer = null, polls = 0, alive = true, busy = false, plan = null;

      function buyBtn(id, n, label) {
        if (!auth.enabled) return '<button type="button" class="btn" disabled>' + esc(label) + '</button>';
        if (!auth.user) return '<a class="btn" href="#/account">' + esc(t('pricing.signIn')) + '</a>';
        return '<button type="button" class="btn primary" data-buy="' + esc(id) + '" data-key="' + n + '">' +
          '<kbd aria-hidden="true">' + n + '</kbd> ' + esc(label) + '</button>';
      }

      function cards() {
        const p1 = productById('pro_1m') || { amount: 99000 };
        const p3 = productById('pro_3m') || { amount: 249000 };
        const p12 = productById('pro_12m') || { amount: 699000 };
        const pk = productById('interview_5') || { amount: 49000, interviews: 5, days: 90 };
        const proFeats = [t('pricing.f.content'), t('pricing.f.aiPro', { n: L.pro.aiDaily }), t('pricing.f.ivPro', { n: L.pro.interviews }), t('pricing.f.sync'), t('pricing.f.extend')];
        const isPro = plan && plan.plan === 'pro';
        return [
          card({ name: t('pricing.free'), price: vnd(0), feats: [t('pricing.f.content'), t('pricing.f.aiFree', { n: L.free.aiDaily }), t('pricing.f.ivFree', { n: L.free.interviews }), t('pricing.f.sync')],
            action: '<span class="muted small">' + esc(auth.user && !isPro ? t('pricing.current') : '') + '</span>' }),
          card({ name: t('pricing.pro') + ' · ' + t('pricing.month'), price: vnd(p1.amount), feats: proFeats, action: buyBtn('pro_1m', 1, t('pricing.buy')) }),
          card({ name: t('pricing.pro') + ' · ' + t('pricing.months3'), price: vnd(p3.amount), sub: t('pricing.perMonth', { price: vnd(Math.round(p3.amount / 3 / 1000) * 1000) }),
            badge: t('pricing.popular'), featured: true, feats: proFeats, action: buyBtn('pro_3m', 2, t('pricing.buy')) }),
          card({ name: t('pricing.pro') + ' · ' + t('pricing.year'), price: vnd(p12.amount), sub: t('pricing.perMonth', { price: vnd(Math.round(p12.amount / 12 / 1000) * 1000) }),
            badge: t('pricing.best'), feats: proFeats, action: buyBtn('pro_12m', 3, t('pricing.buy')) }),
          card({ name: t('pricing.pack'), price: vnd(pk.amount), feats: [t('pricing.f.pack', { n: pk.interviews }), t('pricing.f.packExp', { d: pk.days }), t('pricing.f.packAny')],
            action: buyBtn('interview_5', 4, t('pricing.buyPack')) }),
        ].join('');
      }

      function myPlanHtml() {
        if (!plan) return '';
        const date = ms => App.fmtDate(ms);
        const lines = [];
        if (plan.plan === 'pro') lines.push('<strong>' + esc(t('pricing.myPro', { date: date(plan.expiresAt) })) + '</strong>');
        else if (plan.expiresAt) lines.push('<strong>' + esc(t('pricing.myFree')) + '</strong> <span class="muted">· ' + esc(t('pricing.myExpired', { date: date(plan.expiresAt) })) + '</span>');
        else lines.push('<strong>' + esc(t('pricing.myFree')) + '</strong>');
        lines.push(esc(t('pricing.myAi', { n: plan.aiDaily })));
        const per = t(plan.interviews.per === 'month' ? 'pricing.perMonthW' : 'pricing.perWeek');
        lines.push(esc(plan.interviews.used == null ? t('pricing.myIvNoUse', { limit: plan.interviews.limit, per })
          : t('pricing.myIv', { used: plan.interviews.used, limit: plan.interviews.limit, per })));
        if (plan.credits) lines.push(esc(t('pricing.myCredits', { n: plan.credits, date: date(plan.creditsExpiresAt) })));
        return '<h2 class="pr-my-title">' + esc(t('pricing.my')) + '</h2><ul class="pr-my-list">' + lines.map(l => '<li>' + l + '</li>').join('') + '</ul>';
      }

      function draw() {
        root.innerHTML =
          '<div class="page-head"><h1>💎 ' + esc(t('pricing.title')) + '</h1><p class="muted">' + esc(t('pricing.lead')) + '</p></div>' +
          '<div id="prStatus" class="pr-status" role="status" aria-live="polite"></div>' +
          (!auth.enabled ? '<div class="card pr-notice">' + esc(t('pricing.noAccounts')) + '</div>' : '') +
          '<section class="card pr-my" id="prMy"' + (plan ? '' : ' hidden') + '>' + myPlanHtml() + '</section>' +
          '<div class="pr-grid">' + cards() + '</div>' +
          '<p class="muted small pr-notes">' + esc(t('pricing.notes')) + '</p>' +
          '<p class="muted small">' + t('pricing.hint') + '</p>';
      }

      function setStatus(html, cls) {
        const el = root.querySelector('#prStatus');
        if (!el) return;
        el.className = 'pr-status' + (cls ? ' card pr-' + cls : '');
        el.innerHTML = html;
      }

      async function loadPlan() {
        if (!auth.enabled || !auth.user || !App.pay) { plan = null; return; }
        try { plan = await App.pay.plan(); }
        catch (e) { plan = null; if (alive) setStatus(esc(t('pricing.myError', { msg: e && e.message || '' })), 'warn'); }
      }

      async function refresh() {
        await loadPlan();
        if (!alive) return;
        const status = root.querySelector('#prStatus');
        const keep = status ? [status.innerHTML, status.className] : null;
        draw();
        if (keep) { const s = root.querySelector('#prStatus'); s.innerHTML = keep[0]; s.className = keep[1]; }
      }

      async function poll() {
        pollTimer = null;
        if (!alive) return;
        if (!auth.user) { setStatus(esc(t('pricing.paidLogin', { order: orderCode })), 'warn'); return; }
        let row = null;
        try { row = await App.pay.order(orderCode); } catch (e) { /* transient: keep polling */ }
        if (!alive) return;
        if (row && row.status === 'paid') { setStatus(esc(t('pricing.paidOk')), 'ok'); refresh(); return; }
        if (row && (row.status === 'failed' || row.status === 'cancelled')) { setStatus(esc(t('pricing.orderFailed', { order: orderCode })), 'bad'); return; }
        if (++polls >= POLL_MAX) { setStatus(esc(t('pricing.paidSlow', { order: orderCode })), 'warn'); return; }
        pollTimer = setTimeout(poll, POLL_MS);
      }

      function startReturnFlow() {
        if (mode === 'cancel') { setStatus(esc(t('pricing.cancelled')), 'warn'); return; }
        if (mode !== 'paid' || !orderCode) return;
        if (!auth.enabled || !App.pay) return;
        setStatus('<span class="ai-loading">' + esc(t('pricing.checking')) + '</span>', 'info');
        if (pollTimer) clearTimeout(pollTimer);
        polls = 0;
        poll();
      }

      async function buy(btn) {
        if (busy) return;
        busy = true;
        const all = root.querySelectorAll('[data-buy]');
        all.forEach(b => { b.disabled = true; });
        setStatus('<span class="ai-loading">' + esc(t('pricing.redirecting')) + '</span>', 'info');
        try {
          await App.pay.checkout(btn.dataset.buy);   // navigates away on success
        } catch (e) {
          busy = false;
          all.forEach(b => { b.disabled = false; });
          if (e && (e.code === 'not_configured' || e.code === 'no_server')) setStatus(esc(t('pricing.notOpen')) + (e.code === 'no_server' ? ' <span class="muted small">(' + esc(e.message) + ')</span>' : ''), 'warn');
          else setStatus(App.ui && App.ui.error ? App.ui.error(e) : esc(e && e.message || ''), 'bad');
        }
      }

      root.addEventListener('click', e => {
        const b = e.target.closest('[data-buy]');
        if (b && !b.disabled) buy(b);
      });

      const offKey = App.onKey(e => {
        if (!/^[1-4]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
        const b = root.querySelector('[data-key="' + e.key + '"]');
        if (b) { b.focus(); e.preventDefault(); }
      });

      const offAuth = auth.onChange ? auth.onChange(() => { refresh().then(() => { if (mode === 'paid' && auth.user && !pollTimer && polls === 0) startReturnFlow(); }); }) : null;

      draw();
      startReturnFlow();
      refresh();

      return () => {
        alive = false;
        if (pollTimer) clearTimeout(pollTimer);
        if (typeof offKey === 'function') offKey();
        if (typeof offAuth === 'function') offAuth();
      };
    },
  });
})();
