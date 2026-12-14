/* View "plan" (#/plan): one hub for the four ways to plan study — placement test (#/assess), learning path (#/path),
 * 26-week plan (#/roadmap) and JD plan (#/roadmap/jd). Shows which of them feeds the dashboard "Hôm nay" card.
 * Old routes keep working. Contract: AGENTS.md "Views". */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'plan.title': 'Kế hoạch học',
      'plan.sub': 'Chọn một cách lập kế hoạch. Mục có nhãn “Đang dùng” là nguồn của thẻ “Hôm nay” trên trang Tổng quan.',
      'plan.assess': 'Test đầu vào', 'plan.assess.d': 'Làm bài test 20 phút, chọn công ty mục tiêu, nhận lộ trình theo tuần cho riêng bạn.',
      'plan.path': 'Lộ trình', 'plan.path.d': 'Các chặng từ nền tảng tới Senior, kèm bài học và câu hỏi lõi của từng chặng.',
      'plan.roadmap': '26 tuần', 'plan.roadmap.d': 'Lịch học chung theo tuần kèm nhật ký học mỗi ngày.',
      'plan.jd': 'Theo JD', 'plan.jd.d': 'Kế hoạch 20 tuần bám sát một mô tả công việc (JD) cụ thể.',
      'plan.open': 'Mở', 'plan.current': 'Đang dùng', 'plan.srsNote': 'Hiện thẻ “Hôm nay” đang dùng nguồn: {src}.',
      'plan.src.job': 'công việc đang ứng tuyển', 'plan.src.assess': 'lộ trình từ test đầu vào', 'plan.src.jd': 'lộ trình theo JD', 'plan.src.srs': 'ôn đến hạn + bộ câu lõi',
      'plan.back': 'Về Tổng quan',
    },
    en: {
      'plan.title': 'Study plan',
      'plan.sub': 'Pick one way to plan. The card tagged “In use” feeds the “Today” card on the dashboard.',
      'plan.assess': 'Placement test', 'plan.assess.d': 'Take a 20-minute test, pick a target company, get your own week-by-week plan.',
      'plan.path': 'Learning path', 'plan.path.d': 'Stages from fundamentals to Senior, with lessons and core questions for each stage.',
      'plan.roadmap': '26 weeks', 'plan.roadmap.d': 'A general week-by-week schedule with a daily study log.',
      'plan.jd': 'By JD', 'plan.jd.d': 'A 20-week plan built around one specific job description (JD).',
      'plan.open': 'Open', 'plan.current': 'In use', 'plan.srsNote': 'The “Today” card currently uses: {src}.',
      'plan.src.job': 'the job you are applying for', 'plan.src.assess': 'the plan from your placement test', 'plan.src.jd': 'the JD plan', 'plan.src.srs': 'due reviews + core set',
      'plan.back': 'Back to dashboard',
    },
  });
  const tr = (k, v) => App.t('plan.' + k, v);

  /** Source of the dashboard "Hôm nay" card: ask the dashboard when it is loaded, else mirror its rules (no job prep). */
  function currentSource() {
    if (typeof App.dashSource === 'function') { try { return App.dashSource(); } catch (e) { /* fall through */ } }
    const d = App.store.data;
    let picked = null;
    try { picked = localStorage.getItem('dash.source'); } catch (e) { /* blocked */ }
    const has = {
      assess: !!(d.assess && d.assess.plan && Array.isArray(d.assess.plan.weeks) && d.assess.plan.weeks.length),
      jd: (d.roadmap || {}).plan === 'jd' && !!window.JD_PLAN,
      srs: true,
    };
    if (picked && has[picked]) return picked;
    return has.assess ? 'assess' : has.jd ? 'jd' : 'srs';
  }

  App.registerView('plan', {
    get title() { return tr('title'); },
    render(root) {
      const src = currentSource();
      const cards = [
        { key: 'assess', href: '#/assess', icon: '🎯', on: src === 'assess' },
        { key: 'path', href: '#/path', icon: '🗺️', on: false },
        { key: 'roadmap', href: '#/roadmap', icon: '📅', on: false },
        { key: 'jd', href: '#/roadmap/jd', icon: '📝', on: src === 'jd' },
      ];
      root.innerHTML = '<div class="page-head"><div><h1>' + App.esc(tr('title')) + '</h1><p>' + App.esc(tr('sub')) + '</p></div></div>' +
        '<div class="grid plan-grid">' + cards.map(c =>
          '<section class="card plan-card' + (c.on ? ' plan-on' : '') + '">' +
            '<h2><span aria-hidden="true">' + c.icon + '</span> ' + App.esc(tr(c.key)) +
              (c.on ? ' <span class="badge accent">' + App.esc(tr('current')) + '</span>' : '') + '</h2>' +
            '<p class="muted">' + App.esc(tr(c.key + '.d')) + '</p>' +
            '<a class="btn' + (c.on ? ' primary' : '') + '" href="' + c.href + '">' + App.esc(tr('open')) + ' → ' + App.esc(tr(c.key)) + '</a>' +
          '</section>').join('') + '</div>' +
        '<p class="small muted plan-note">' + App.esc(tr('srsNote', { src: tr('src.' + src) })) + ' <a href="#/">' + App.esc(tr('back')) + '</a></p>';
    },
  });
})();
