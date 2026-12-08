/* View "jobs" — owner: task T862. Hợp đồng: AGENTS.md mục 2, 7, 9, 14, 15 + docs/JOBS-DIGEST.md. */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'jobs.viewTitle': 'Việc làm',
      'jobs.todayTab': 'Việc làm hôm nay',
      'jobs.mineTab': 'Việc tôi theo dõi',
      'jobs.subtitle': 'Tin tuyển dụng Java backend đang mở ở Việt Nam và job freelance / remote để tham khảo, kèm danh sách việc bạn đang ứng tuyển.',
      'jobs.mineSubtitle': 'Theo dõi từng vòng ứng tuyển, dán JD vào để AI chỉ ra cần ôn gì.',
      'jobs.navAria': 'Chuyển giữa hai tab việc làm',
      'jobs.loading': 'Đang tải việc làm…',
      'jobs.noServer': 'Bản tin việc làm chỉ có trên bản deploy (Vercel). Khi mở qua file:// thì API không khả dụng — danh sách việc của bạn vẫn dùng bình thường.',
      'jobs.notConfigured': 'Server chưa cấu hình Supabase (bảng job_digest) nên chưa có bản tin.',
      'jobs.setupMissing': 'Database chưa có bảng job_digest. Quản trị viên cần chạy SQL trong docs/JOBS-DIGEST.md.',
      'jobs.empty': 'Chưa có bản tin việc làm nào. Bản tin được biên tập và đăng mỗi sáng, quay lại sau nhé.',
      'jobs.missing': 'Không có bản tin cho ngày này.',
      'jobs.count': '{n} tin',
      'jobs.published': 'Đăng lúc {time}',
      'jobs.pickDate': 'Xem ngày khác',
      'jobs.latest': 'mới nhất',
      'jobs.levelLabel': 'Cấp bậc',
      'jobs.placeLabel': 'Địa điểm',
      'jobs.typeLabel': 'Loại việc',
      'jobs.typeAll': 'Tất cả',
      'jobs.typeJob': 'Toàn thời gian',
      'jobs.typeFreelance': 'Freelance',
      'jobs.locAll': 'Tất cả',
      'jobs.locHanoi': 'Hà Nội',
      'jobs.locHcm': 'HCM',
      'jobs.locRemote': 'Remote',
      'jobs.searchPlaceholder': 'Tìm theo chức danh, công ty, kỹ năng…',
      'jobs.noMatch': 'Không có tin nào khớp bộ lọc hiện tại.',
      'jobs.prepTitle': 'Cần chuẩn bị',
      'jobs.original': 'Xem tin gốc',
      'jobs.sourceLabel': 'Nguồn',
      'jobs.watch': 'Theo dõi',
      'jobs.watched': 'Đang theo dõi',
      'jobs.levelJunior': 'Junior',
      'jobs.levelMid': 'Middle',
      'jobs.levelSenior': 'Senior',
      'jobs.levelLead': 'Lead / Architect',
      'jobs.topicsTitle': 'Ôn chủ đề',
      'jobs.mineEmpty': 'Chưa theo dõi việc nào. Mở tab “Việc làm hôm nay” và bấm ＋ Theo dõi, hoặc bấm Thêm việc để tự nhập.',
      'jobs.addJob': 'Thêm việc',
      'jobs.editJob': 'Sửa việc',
      'jobs.newJob': 'Việc mới',
      'jobs.stAll': 'Tất cả',
      'jobs.stWatch': 'Đang xem',
      'jobs.stApplied': 'Đã nộp',
      'jobs.stInterview': 'Phỏng vấn',
      'jobs.stOffer': 'Offer',
      'jobs.stRejected': 'Trượt',
      'jobs.fTitle': 'Chức danh',
      'jobs.fCompany': 'Công ty',
      'jobs.fUrl': 'Link tin tuyển dụng',
      'jobs.fLocation': 'Địa điểm',
      'jobs.fLevel': 'Cấp bậc',
      'jobs.fSalary': 'Mức lương',
      'jobs.fDeadline': 'Hạn nộp',
      'jobs.fStatus': 'Trạng thái',
      'jobs.fNotes': 'Ghi chú',
      'jobs.fJd': 'Nội dung JD (dán vào đây)',
      'jobs.jdPlaceholder': 'Dán nguyên văn mô tả công việc… Càng đủ ý, phần phân tích càng sát.',
      'jobs.jdHint': 'Mỗi lần phân tích tốn 1 lượt AI.',
      'jobs.jdTooShort': 'JD cần ít nhất 200 ký tự để phân tích.',
      'jobs.analyze': '🤖 Phân tích JD',
      'jobs.analyzing': 'AI đang phân tích…',
      'jobs.reanalyze': '🤖 Phân tích lại',
      'jobs.noJd': 'Chưa có JD nên chưa phân tích được.',
      'jobs.save': 'Lưu',
      'jobs.cancel': 'Huỷ',
      'jobs.edit': 'Sửa',
      'jobs.del': 'Xoá',
      'jobs.deleteConfirm': 'Xoá “{title}” khỏi danh sách theo dõi?',
      'jobs.overdue': 'Qua hạn nộp',
      'jobs.dueIn': 'Còn {n} ngày',
      'jobs.analysedAt': 'Phân tích {time}',
      'jobs.aSummary': 'Việc này là gì',
      'jobs.aRole': 'Vị trí',
      'jobs.aDomain': 'Domain',
      'jobs.aLevel': 'Cấp độ AI đánh giá',
      'jobs.mustHave': 'Kỹ năng bắt buộc',
      'jobs.niceToHave': 'Điểm cộng',
      'jobs.likelyQ': 'Câu hỏi nhiều khả năng bị hỏi',
      'jobs.prepTips': 'Chuẩn bị',
      'jobs.askBack': 'Câu nên hỏi lại',
      'jobs.weight': 'quan trọng {n}/3',
      'jobs.reviewTitle': 'Ôn cho việc này',
      'jobs.reviewCount': '{need}/{total} câu cần ôn',
      'jobs.reviewLoading': 'Đang tính số câu cần ôn…',
      'jobs.shortcut': 'Phím tắt: 1 / 2 chuyển tab · n thêm việc · / tìm kiếm',
      'jobs.followedFrom': 'Lưu từ bản tin',
      'jobs.followedManual': 'Tự nhập',
      'jobs.followedImport': 'Từ {src}',
      'jobs.importTitle': 'Thêm việc từ link',
      'jobs.importIntro': 'Link này thêm {n} việc ({src}) vào danh sách “Việc tôi theo dõi”. Việc đã có trong danh sách được bỏ qua.',
      'jobs.importAdd': 'Thêm {n} việc',
      'jobs.importCancel': 'Huỷ',
      'jobs.importInvalid': 'Link import không hợp lệ hoặc đã bị cắt mất một phần.',
      'jobs.importDup': 'đã có',
      'jobs.importAs': 'Lưu vào tài khoản {email} (tự đồng bộ).',
      'jobs.importLocal': 'Bạn chưa đăng nhập: việc chỉ lưu trên trình duyệt này. Đăng nhập trước nếu muốn lưu vào tài khoản.',
      'jobs.notesCol': 'Ghi chú',
      'jobs.prepPageTitle': 'Ôn cho việc này',
      'jobs.prepNotFound': 'Không tìm thấy việc đã lưu.',
      'jobs.prepBack': '← Về danh sách việc',
      'jobs.prepWeight': 'quan trọng {n}/3',
      'jobs.prepDay': 'Ngày {n}',
      'jobs.prepMockDay': 'Phỏng vấn thử',
      'jobs.prepDoneDay': 'Đã xong',
      'jobs.prepQuiz': 'Quiz',
      'jobs.prepFlash': 'Flashcard',
      'jobs.prepNoQuestions': 'Chưa có câu hỏi cho phần này.',
      'jobs.prepLoading': 'Đang tải câu hỏi của các chủ đề trọng tâm…',
      'jobs.prepToday': 'Hôm nay',
      'jobs.prepProgress': 'Tiến độ ôn',
      'jobs.prepProgressBadge': '{known}/{total} câu đã thuộc',
      'jobs.prepTopics': 'Chủ đề trọng tâm',
      'jobs.prepPlan': 'Kế hoạch ôn theo ngày',
      'jobs.prepDays': 'Số ngày',
      'jobs.prepKnowledge': 'Câu hỏi cần ôn',
      'jobs.prepShowAnswer': 'Xem đáp án',
      'jobs.prepHideAnswer': 'Ẩn đáp án',
      'jobs.prepLikely': 'Câu hỏi nhiều khả năng bị hỏi',
      'jobs.prepTips2': 'Chuẩn bị',
      'jobs.prepSuggestAnalyse': '🤖 Phân tích JD để có kế hoạch sát hơn',
    },
    en: {
      'jobs.viewTitle': 'Jobs',
      'jobs.todayTab': "Today's jobs",
      'jobs.mineTab': 'Jobs I follow',
      'jobs.subtitle': 'Open Java backend jobs in Vietnam plus freelance / remote gigs for reference, and the list of roles you are applying to.',
      'jobs.mineSubtitle': 'Track each application, paste a JD and AI tells you what to revise.',
      'jobs.navAria': 'Switch between job tabs',
      'jobs.loading': 'Loading jobs…',
      'jobs.noServer': 'The job digest is only available on the deployed site (Vercel). It is unavailable via file:// — your own list still works.',
      'jobs.notConfigured': 'The server has no Supabase configured (job_digest table), so there is no digest.',
      'jobs.setupMissing': 'The job_digest table does not exist yet. An admin must run the SQL in docs/JOBS-DIGEST.md.',
      'jobs.empty': 'No job digest yet. It is edited every morning, check back later.',
      'jobs.missing': 'No digest for this day.',
      'jobs.count': '{n} jobs',
      'jobs.published': 'Published {time}',
      'jobs.pickDate': 'Another day',
      'jobs.latest': 'latest',
      'jobs.levelLabel': 'Level',
      'jobs.placeLabel': 'Location',
      'jobs.typeLabel': 'Job type',
      'jobs.typeAll': 'All',
      'jobs.typeJob': 'Full-time',
      'jobs.typeFreelance': 'Freelance',
      'jobs.locAll': 'All',
      'jobs.locHanoi': 'Hanoi',
      'jobs.locHcm': 'HCMC',
      'jobs.locRemote': 'Remote',
      'jobs.searchPlaceholder': 'Search title, company, skills…',
      'jobs.noMatch': 'No job matches the current filters.',
      'jobs.prepTitle': 'What to prepare',
      'jobs.original': 'Original posting',
      'jobs.sourceLabel': 'Source',
      'jobs.watch': 'Follow',
      'jobs.watched': 'Following',
      'jobs.levelJunior': 'Junior',
      'jobs.levelMid': 'Middle',
      'jobs.levelSenior': 'Senior',
      'jobs.levelLead': 'Lead / Architect',
      'jobs.topicsTitle': 'Revise topics',
      'jobs.mineEmpty': "You follow no job yet. Open “Today's jobs” and press ＋ Follow, or add one manually.",
      'jobs.addJob': 'Add job',
      'jobs.editJob': 'Edit job',
      'jobs.newJob': 'New job',
      'jobs.stAll': 'All',
      'jobs.stWatch': 'Watching',
      'jobs.stApplied': 'Applied',
      'jobs.stInterview': 'Interview',
      'jobs.stOffer': 'Offer',
      'jobs.stRejected': 'Rejected',
      'jobs.fTitle': 'Title',
      'jobs.fCompany': 'Company',
      'jobs.fUrl': 'Posting link',
      'jobs.fLocation': 'Location',
      'jobs.fLevel': 'Level',
      'jobs.fSalary': 'Salary',
      'jobs.fDeadline': 'Deadline',
      'jobs.fStatus': 'Status',
      'jobs.fNotes': 'Notes',
      'jobs.fJd': 'Job description (paste here)',
      'jobs.jdPlaceholder': 'Paste the full JD… the more complete, the sharper the analysis.',
      'jobs.jdHint': 'Each analysis costs 1 AI credit.',
      'jobs.jdTooShort': 'The JD needs at least 200 characters to analyse.',
      'jobs.analyze': '🤖 Analyse JD',
      'jobs.analyzing': 'AI is analysing…',
      'jobs.reanalyze': '🤖 Analyse again',
      'jobs.noJd': 'No JD yet, so nothing to analyse.',
      'jobs.save': 'Save',
      'jobs.cancel': 'Cancel',
      'jobs.edit': 'Edit',
      'jobs.del': 'Delete',
      'jobs.deleteConfirm': 'Delete “{title}” from your list?',
      'jobs.overdue': 'Deadline passed',
      'jobs.dueIn': '{n} days left',
      'jobs.analysedAt': 'Analysed {time}',
      'jobs.aSummary': 'What this job is',
      'jobs.aRole': 'Role',
      'jobs.aDomain': 'Domain',
      'jobs.aLevel': 'Level by AI',
      'jobs.mustHave': 'Must-have skills',
      'jobs.niceToHave': 'Nice to have',
      'jobs.likelyQ': 'Likely interview questions',
      'jobs.prepTips': 'Preparation',
      'jobs.askBack': 'Questions to ask back',
      'jobs.weight': 'importance {n}/3',
      'jobs.reviewTitle': 'Revise for this job',
      'jobs.reviewCount': '{need}/{total} to revise',
      'jobs.reviewLoading': 'Counting cards to revise…',
      'jobs.shortcut': 'Shortcuts: 1 / 2 switch tab · n add job · / search',
      'jobs.followedFrom': 'Saved from digest',
      'jobs.followedManual': 'Added manually',
      'jobs.followedImport': 'From {src}',
      'jobs.importTitle': 'Add jobs from a link',
      'jobs.importIntro': 'This link adds {n} jobs ({src}) to “Jobs I follow”. Jobs already in your list are skipped.',
      'jobs.importAdd': 'Add {n} jobs',
      'jobs.importCancel': 'Cancel',
      'jobs.importInvalid': 'This import link is invalid or was cut off.',
      'jobs.importDup': 'already saved',
      'jobs.importAs': 'Saved to the account {email} (synced automatically).',
      'jobs.importLocal': 'You are not signed in: jobs are kept in this browser only. Sign in first to save them to your account.',
      'jobs.notesCol': 'Notes',
      'jobs.prepPageTitle': 'Revise for this job',
      'jobs.prepNotFound': 'Saved job not found.',
      'jobs.prepBack': '← Back to jobs',
      'jobs.prepWeight': 'importance {n}/3',
      'jobs.prepDay': 'Day {n}',
      'jobs.prepMockDay': 'Mock interview',
      'jobs.prepDoneDay': 'Done',
      'jobs.prepQuiz': 'Quiz',
      'jobs.prepFlash': 'Flashcards',
      'jobs.prepNoQuestions': 'No questions for this part yet.',
      'jobs.prepLoading': 'Loading the questions of the focus topics…',
      'jobs.prepToday': 'Today',
      'jobs.prepProgress': 'Revision progress',
      'jobs.prepProgressBadge': '{known}/{total} questions known',
      'jobs.prepTopics': 'Focus topics',
      'jobs.prepPlan': 'Day-by-day revision plan',
      'jobs.prepDays': 'Days',
      'jobs.prepKnowledge': 'Questions to revise',
      'jobs.prepShowAnswer': 'Show answer',
      'jobs.prepHideAnswer': 'Hide answer',
      'jobs.prepLikely': 'Likely interview questions',
      'jobs.prepTips2': 'Preparation',
      'jobs.prepSuggestAnalyse': '🤖 Analyse the JD for a sharper plan',
    },
  });

  const esc = App.esc;
  const tr = (key, vars) => App.t('jobs.' + key, vars);
  const locale = () => (App.lang === 'en' ? 'en-US' : 'vi-VN');
  const safeUrl = u => (/^https:\/\//i.test(String(u || '')) ? String(u) : '');
  const arr = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x) : []);
  /** Lowercase + strip diacritics so "Hà Nội" and "Ha Noi" match the same filter. */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const keyOf = url => norm(url).replace(/^https?:\/\//, '').replace(/\/+$/, '');

  const LEVELS = ['junior', 'mid', 'senior', 'lead'];
  const levelLabel = l => (LEVELS.indexOf(l) >= 0 ? tr('level' + l[0].toUpperCase() + l.slice(1)) : String(l || ''));

  const PLACES = [
    { id: 'all', key: 'locAll' },
    { id: 'hanoi', key: 'locHanoi', re: /ha ?noi|\bhn\b|cau giay|nam tu liem|dong da|thanh xuan|hoan kiem/ },   // "Hanoi" (EN, no space) too
    { id: 'hcm', key: 'locHcm', re: /ho chi minh|hcmc|\bhcm\b|sai gon/ },
    { id: 'remote', key: 'locRemote', re: /remote|wfh|work from home|toan quoc|anywhere/ },
  ];
  const isFreelance = it => !!it && it.type === 'freelance';
  const placeMatches = (loc, id) => {
    if (!id || id === 'all') return true;
    const p = PLACES.find(x => x.id === id);
    return !!p && p.re.test(norm(loc));
  };

  const STATUSES = [
    { id: 'watch', key: 'stWatch', cls: 'info' },
    { id: 'applied', key: 'stApplied', cls: 'accent' },
    { id: 'interview', key: 'stInterview', cls: 'warn' },
    { id: 'offer', key: 'stOffer', cls: 'ok' },
    { id: 'rejected', key: 'stRejected', cls: 'bad' },
  ];
  const statusMeta = s => STATUSES.find(x => x.id === s) || STATUSES[0];
  const statusLabel = s => tr(statusMeta(s).key);
  const CLOSED = { offer: 1, rejected: 1 };

  const uid = () => 'job-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const jobsList = () => (App.store.data.jobs = App.store.data.jobs || []);
  const visibleJobs = () => jobsList().filter(j => j && !j.deleted);
  const findJob = id => jobsList().find(j => j && j.id === id && !j.deleted);
  const persist = () => App.store.save();

  // ---------------- state ----------------
  let root = null;
  let alive = false;
  let tab = 'today';
  let digestDate = null;      // 'YYYY-MM-DD' or null = latest
  let digestState = null;     // { loading, error, data }
  let digestReq = 0;
  let fLevel = '';
  let fPlace = 'all';
  let fType = '';   // '' | 'job' | 'freelance' (item.type, docs/JOBS-DIGEST.md)
  let fTerm = '';
  let mineFilter = '';
  let draft = null;           // { mode: 'add'|'edit', item: {...}, jd }
  let aiBusyId = '';
  let aiErr = null;           // { id, e } — last AI / validation error, shown on that job's card
  let pendingAdd = false;     // "n" pressed on tab 1: open the form once tab 2 renders
  let statsReady = false;
  let keyCleanup = null;
  let importDraft = null;     // { src, items } | 'invalid' while #/jobs/import/<data> is open

  function fmtDateStr(s, opts) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return String(s || '');
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString(locale(), opts || { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function daysUntil(deadline) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(deadline || ''));
    if (!m) return null;
    const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Math.round((target.setHours(0, 0, 0, 0) - App.startOfDay(Date.now())) / App.DAY);
  }

  // ---------------- tab 1: today's digest ----------------

  function isWatched(url) {
    const k = keyOf(url);
    return !!k && visibleJobs().some(j => keyOf(j.url) === k);
  }

  function digestItems() {
    const d = digestState && digestState.data && digestState.data.digest;
    return d && Array.isArray(d.items) ? d.items : [];
  }

  function filteredItems() {
    const term = norm(fTerm).trim();
    return digestItems().filter(it => {
      if (fLevel && norm(it.level) !== norm(fLevel)) return false;
      if (!placeMatches(it.location, fPlace)) return false;
      if (fType && (fType === 'freelance') !== isFreelance(it)) return false;
      if (term) {
        const hay = norm([it.title, it.company, (it.skills || []).join(' ')].join(' '));
        if (hay.indexOf(term) < 0) return false;
      }
      return true;
    });
  }

  function datePicker(dates, current) {
    if (!dates || dates.length < 2) return '';
    const opts = dates.map((d, i) =>
      '<option value="' + esc(d) + '"' + (d === current ? ' selected' : '') + '>' +
      esc(fmtDateStr(d, { day: '2-digit', month: '2-digit', year: 'numeric' })) +
      (i === 0 ? ' (' + esc(tr('latest')) + ')' : '') + '</option>').join('');
    return '<label class="jb-pick"><span class="small muted">' + esc(tr('pickDate')) + '</span>' +
      '<select class="select sm" data-digest-date aria-label="' + esc(tr('pickDate')) + '">' + opts + '</select></label>';
  }

  function chipRow(attr, options, active, ariaLabel) {
    return '<div class="chips" role="group" aria-label="' + esc(ariaLabel) + '">' + options.map(o =>
      '<button type="button" class="chip' + (active === o.id ? ' active' : '') + '" data-' + attr + '="' + esc(o.id) +
      '" aria-pressed="' + (active === o.id) + '">' + esc(o.label) + '</button>').join('') + '</div>';
  }

  function digestCard(it) {
    const url = safeUrl(it.url);
    const watched = url && isWatched(url);
    const skills = arr(it.skills);
    const topics = arr(it.topics);
    const links = topics.map(t => {
      const tp = App.topic(t) || { id: t, name: t, icon: '•' };
      return '<a class="chip jb-topic" href="#/bank/' + esc(t) + '">' + esc(tp.icon || '') + ' ' + esc(tp.name || t) + '</a>';
    }).join('');
    return '<article class="card jb-card">' +
      '<header class="jb-card-head">' +
        '<div class="jb-titles">' +
          '<h3 class="jb-title">' + (url
            ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.title || '') + '</a>'
            : esc(it.title || '')) + '</h3>' +
          '<p class="jb-company">' + esc(it.company || '') +
            (it.source ? ' <span class="badge jb-source">' + esc(tr('sourceLabel')) + ': ' + esc(it.source) + '</span>' : '') + '</p>' +
        '</div>' +
        '<button type="button" class="btn sm ' + (watched ? 'ok' : 'primary') + '" data-act="watch"' +
          (watched ? ' disabled' : '') + ' data-url="' + esc(url || '') + '" aria-pressed="' + (watched ? 'true' : 'false') + '">' +
          (watched ? '✓ ' + esc(tr('watched')) : '＋ ' + esc(tr('watch'))) + '</button>' +
      '</header>' +
      '<div class="chips jb-meta">' +
        (isFreelance(it) ? '<span class="badge warn">💼 ' + esc(tr('typeFreelance')) + '</span>' : '') +
        (it.level ? '<span class="badge accent">' + esc(levelLabel(it.level)) + '</span>' : '') +
        (it.location ? '<span class="badge">📍 ' + esc(it.location) + '</span>' : '') +
        (it.salary ? '<span class="badge ok">💰 ' + esc(it.salary) + '</span>' : '') +
        (it.posted ? '<span class="badge">🗓 ' + esc(it.posted) + '</span>' : '') +
      '</div>' +
      (skills.length ? '<div class="chips jb-skills">' + skills.map(s => '<span class="chip">#' + esc(s) + '</span>').join('') + '</div>' : '') +
      (it.summary ? '<div class="md jb-summary">' + App.md(it.summary) + '</div>' : '') +
      (it.prep ? '<div class="jb-prep"><h4>' + esc(tr('prepTitle')) + '</h4><div class="md">' + App.md(it.prep) + '</div></div>' : '') +
      (links ? '<div class="jb-row-label small muted">' + esc(tr('topicsTitle')) + '</div><div class="chips jb-topics">' + links + '</div>' : '') +
      (url ? '<footer class="jb-foot"><a class="btn sm" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' +
        esc(tr('original')) + ' ↗</a></footer>' : '') +
      '</article>';
  }

  function digestBodyHtml() {
    if (!digestState || digestState.loading) {
      return '<p class="muted jb-state" role="status">' + esc(tr('loading')) + '</p>';
    }
    if (digestState.error) {
      const e = digestState.error;
      return e.code === 'no_server'
        ? '<div class="empty">' + esc(tr('noServer')) + '</div>'
        : App.ui.error(e);
    }
    const data = digestState.data;
    if (!data.configured) return '<div class="empty">' + esc(tr('notConfigured')) + '</div>';
    if (data.setup === 'missing_table') return '<div class="empty">' + esc(tr('setupMissing')) + '</div>';
    const d = data.digest;
    if (!d) {
      return '<p class="muted jb-state">' + esc(digestDate ? tr('missing') : tr('empty')) + '</p>';
    }
    const items = digestItems();
    const levelOpts = [{ id: '', label: tr('locAll') }].concat(
      LEVELS.filter(l => items.some(it => norm(it.level) === norm(l)))
        .map(l => ({ id: l, label: levelLabel(l) })));
    // job type chips only when the digest mixes full-time and freelance items
    const typeRow = items.some(isFreelance) && items.some(it => !isFreelance(it))
      ? chipRow('jtype', [{ id: '', label: tr('typeAll') }, { id: 'job', label: tr('typeJob') }, { id: 'freelance', label: tr('typeFreelance') }], fType, tr('typeLabel'))
      : '';
    const shown = filteredItems();
    return '<div class="md jb-intro">' + App.md(d.intro || '') + '</div>' +
      '<p class="small muted jb-count">' + esc(fmtDateStr(d.date)) + ' · ' + esc(tr('count', { n: items.length })) +
        (d.published_at ? ' · ' + esc(tr('published', { time: new Date(d.published_at).toLocaleString(locale(), { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) })) : '') + '</p>' +
      '<div class="jb-toolbar card">' +
        '<div class="jb-tool-row">' + chipRow('level', levelOpts, fLevel, tr('levelLabel')) + chipRow('place', PLACES.map(p => ({ id: p.id, label: tr(p.key) })), fPlace, tr('placeLabel')) + typeRow + '</div>' +
        '<div class="jb-tool-row">' +
          '<input type="search" class="input jb-search" placeholder="' + esc(tr('searchPlaceholder')) + '" value="' + esc(fTerm) + '" aria-label="' + esc(tr('searchPlaceholder')) + '">' +
          '<kbd>/</kbd>' +
        '</div>' +
      '</div>' +
      (shown.length
        ? '<div class="jb-list">' + shown.map(digestCard).join('') + '</div>'
        : '<div class="empty card">' + esc(items.length ? tr('noMatch') : tr('empty')) + '</div>');
  }

  function renderToday() {
    const d = digestState && !digestState.loading && !digestState.error && digestState.data && digestState.data.digest;
    root.innerHTML =
      viewTabsHtml('nav.jobs', JOBS_TABS, 'jobs') +
      '<div class="page-head"><div><h1>💼 ' + esc(tr('viewTitle')) + '</h1>' +
        '<p class="muted">' + esc(tr('subtitle')) + '</p></div>' +
        (d ? datePicker(digestState.data.dates, d.date) : '') + '</div>' +
      tabsHtml() +
      '<section class="jb-today-body" aria-live="' + (digestState && digestState.loading ? 'polite' : 'off') + '">' + digestBodyHtml() + '</section>' +
      '<p class="small muted jb-shortcuts">' + esc(tr('shortcut')) + '</p>';
  }

  // ---------------- tab 2: my jobs ----------------

  function formHtml() {
    if (!draft) {
      return '<div class="row"><button type="button" class="btn primary" data-act="add">＋ ' + esc(tr('addJob')) + '</button>' +
        '<kbd>n</kbd></div>';
    }
    const it = draft.item;
    const opt = (list, cur, label) => list.map(x =>
      '<option value="' + esc(x) + '"' + (x === cur ? ' selected' : '') + '>' + esc(label(x)) + '</option>').join('');
    return '<form class="card jb-form" data-mode="' + esc(draft.mode) + '" data-id="' + esc(it.id || '') + '">' +
      '<h2>' + esc(draft.mode === 'edit' ? tr('editJob') : tr('newJob')) + '</h2>' +
      '<div class="jb-form-grid">' +
        field(tr('fTitle'), '<input class="input" name="title" value="' + esc(it.title || '') + '" required maxlength="200">') +
        field(tr('fCompany'), '<input class="input" name="company" value="' + esc(it.company || '') + '" maxlength="120">') +
        field(tr('fUrl'), '<input class="input" name="url" type="url" value="' + esc(it.url || '') + '" placeholder="https://…">') +
        field(tr('fLocation'), '<input class="input" name="location" value="' + esc(it.location || '') + '" maxlength="120">') +
        field(tr('fLevel'), '<select class="select" name="level">' + opt(LEVELS, it.level || 'senior', levelLabel) + '</select>') +
        field(tr('fSalary'), '<input class="input" name="salary" value="' + esc(it.salary || '') + '" maxlength="80">') +
        field(tr('fDeadline'), '<input class="input" name="deadline" type="date" value="' + esc(it.deadline || '') + '">') +
        field(tr('fStatus'), '<select class="select" name="status">' + opt(STATUSES.map(s => s.id), it.status || 'watch', statusLabel) + '</select>') +
      '</div>' +
      field(tr('fNotes'), '<textarea class="textarea" name="notes" rows="3" placeholder="…">' + esc(it.notes || '') + '</textarea>') +
      field(tr('fJd'), '<textarea class="textarea" name="jd" rows="8" placeholder="' + esc(tr('jdPlaceholder')) + '">' + esc(it.jd || '') + '</textarea>') +
      '<div class="row"><button type="submit" class="btn primary">' + esc(tr('save')) + '</button>' +
        '<button type="button" class="btn" data-act="cancel">' + esc(tr('cancel')) + '</button>' +
        '<span class="spacer"></span><span class="small muted">' + esc(tr('jdHint')) + '</span></div>' +
      '</form>';
  }

  function field(label, control) {
    return '<label class="jb-field"><span>' + esc(label) + '</span>' + control + '</label>';
  }

  /** Thanh tab chung của gia đình "Việc làm" (T3339, .view-tabs trong base.css): cùng family với news. */
  const JOBS_TABS = [['jobs', 'nav.jobs'], ['news', 'nav.news']];
  function viewTabsHtml(ariaKey, tabs, cur) {
    return '<nav class="view-tabs" aria-label="' + esc(App.t(ariaKey)) + '">' + tabs.map(([r, key]) =>
      '<a href="#/' + r + '"' + (r === cur ? ' class="active" aria-current="page"' : '') + '>' + esc(App.t(key)) + '</a>').join('') + '</nav>';
  }

  function tabsHtml() {
    return '<nav class="jb-tabs" aria-label="' + esc(tr('navAria')) + '">' +
      '<a class="btn' + (tab === 'today' ? ' primary' : '') + '" href="#/jobs">' + esc(tr('todayTab')) + '</a>' +
      '<a class="btn' + (tab === 'mine' ? ' primary' : '') + '" href="#/jobs/mine">' + esc(tr('mineTab')) + '</a>' +
      '</nav>';
  }

  function analysisHtml(j) {
    const a = j.analysis;
    if (!a) {
      // No AI analysis yet: still offer the topics the digest suggested for this posting.
      const tps = arr(j.topics);
      const quick = tps.length ? '<div class="jb-review"><h4>📚 ' + esc(tr('reviewTitle')) + '</h4><div class="chips">' +
        tps.map(t => '<a class="chip jb-review-link" href="#/bank/' + esc(t) + '">' + esc((App.topic(t) || {}).icon || '') + ' ' +
          esc((App.topic(t) || {}).name || t) + ' <span class="jb-review-count" data-count="' + esc(t) + '">' + esc(tr('reviewLoading')) + '</span></a>').join('') +
        '</div></div>' : '';
      return '<p class="small muted">' + esc(j.jd ? tr('jdHint') : tr('noJd')) + '</p>' + quick;
    }
    const must = Array.isArray(a.must_have) ? a.must_have : [];
    const nice = arr(a.nice_to_have);
    const tips = arr(a.prep_tips);
    const ask = arr(a.questions_to_ask);
    const likely = Array.isArray(a.likely_questions) ? a.likely_questions : [];
    const review = [];
    const seen = {};
    must.forEach(m => {
      const t = m && m.topic;
      if (!t || seen[t]) return;
      seen[t] = true;
      review.push({ topic: t, weight: Number(m.weight) || 1 });
    });
    review.sort((x, y) => y.weight - x.weight);
    const links = review.map(r => {
      const tp = App.topic(r.topic) || { id: r.topic, name: r.topic, icon: '•' };
      return '<a class="chip jb-review-link" href="#/bank/' + esc(r.topic) + '" data-topic="' + esc(r.topic) + '">' +
        esc(tp.icon || '') + ' ' + esc(tp.name || r.topic) +
        ' <span class="jb-review-count" data-count="' + esc(r.topic) + '">' + esc(tr('reviewLoading')) + '</span></a>';
    }).join('');
    const ul = (list, empty) => (list.length
      ? '<ul>' + list.map(x => '<li>' + x + '</li>').join('') + '</ul>'
      : '<p class="small muted">' + esc(empty) + '</p>');
    return '<div class="jb-analysis">' +
      (a.analysed_at ? '<p class="small muted">' + esc(tr('analysedAt', { time: App.fmtDate(a.analysed_at) })) + '</p>' : '') +
      (a.summary ? '<h4>' + esc(tr('aSummary')) + '</h4><p class="jb-a-summary">' + esc(a.summary) + '</p>' : '') +
      '<div class="chips jb-a-meta">' +
        (a.role ? '<span class="badge">' + esc(tr('aRole')) + ': ' + esc(a.role) + '</span>' : '') +
        (a.company ? '<span class="badge">' + esc(tr('fCompany')) + ': ' + esc(a.company) + '</span>' : '') +
        (a.level ? '<span class="badge accent">' + esc(tr('aLevel')) + ': ' + esc(levelLabel(a.level)) + '</span>' : '') +
        (a.domain ? '<span class="badge">' + esc(tr('aDomain')) + ': ' + esc(a.domain) + '</span>' : '') +
      '</div>' +
      (must.length ? '<h4>' + esc(tr('mustHave')) + '</h4>' +
        ul(must.map(m => esc(m.skill || '') + (m.topic ? ' <a class="link-btn" href="#/bank/' + esc(m.topic) + '">' + esc((App.topic(m.topic) || {}).name || m.topic) + '</a>' : '') +
          (m.weight ? ' <span class="badge">(' + esc(tr('weight', { n: Number(m.weight) })) + ')</span>' : '')), '—') : '') +
      (nice.length ? '<h4>' + esc(tr('niceToHave')) + '</h4>' + ul(nice.map(x => esc(x)), '—') : '') +
      (likely.length ? '<h4>' + esc(tr('likelyQ')) + '</h4>' +
        ul(likely.map(q => esc(q.q || '') + (q.why ? ' <span class="muted small">— ' + esc(q.why) + '</span>' : '')), '—') : '') +
      (tips.length ? '<h4>' + esc(tr('prepTips')) + '</h4>' + ul(tips.map(x => esc(x)), '—') : '') +
      (ask.length ? '<h4>' + esc(tr('askBack')) + '</h4>' + ul(ask.map(x => esc(x)), '—') : '') +
      (links ? '<div class="jb-review"><h4>📚 ' + esc(tr('reviewTitle')) + '</h4><div class="chips">' + links + '</div></div>' : '') +
      '</div>';
  }

  function mineCard(j) {
    const meta = statusMeta(j.status);
    const left = daysUntil(j.deadline);
    const closed = !!CLOSED[j.status];
    const overdue = left !== null && left < 0 && !closed;
    const soon = left !== null && left >= 0 && left <= 7 && !closed;
    const url = safeUrl(j.url);
    const busy = aiBusyId === j.id;
    return '<article class="card jb-mine-card" data-id="' + esc(j.id) + '">' +
      '<header class="jb-card-head">' +
        '<div class="jb-titles">' +
          '<h3 class="jb-title">' + (url
            ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(j.title || '') + '</a>'
            : esc(j.title || tr('newJob'))) + '</h3>' +
          '<p class="jb-company">' + esc(j.company || '') + '</p>' +
        '</div>' +
        '<span class="badge ' + meta.cls + '">' + esc(statusLabel(j.status)) + '</span>' +
      '</header>' +
      '<div class="chips jb-meta">' +
        (j.level ? '<span class="badge accent">' + esc(levelLabel(j.level)) + '</span>' : '') +
        (j.location ? '<span class="badge">📍 ' + esc(j.location) + '</span>' : '') +
        (j.salary ? '<span class="badge ok">💰 ' + esc(j.salary) + '</span>' : '') +
        (j.deadline ? '<span class="badge ' + (overdue ? 'bad' : soon ? 'warn' : '') + '">🗓 ' + esc(j.deadline) +
          (overdue ? ' · ' + esc(tr('overdue')) : soon ? ' · ' + esc(tr('dueIn', { n: left })) : '') + '</span>' : '') +
        (j.from === 'digest' ? '<span class="badge">' + esc(tr('followedFrom')) + '</span>' : '') +
        (j.from === 'import' ? '<span class="badge">' + esc(tr('followedImport', { src: j.source || 'link' })) + '</span>' : '') +
      '</div>' +
      (j.notes ? '<div class="jb-notes"><span class="small muted">' + esc(tr('notesCol')) + ':</span> ' + esc(j.notes) + '</div>' : '') +
      '<div class="jb-actions row">' +
        '<button type="button" class="btn sm primary" data-act="analyse" data-id="' + esc(j.id) + '"' +
          (busy ? ' disabled' : '') + '>' + esc(busy ? tr('analyzing') : (j.analysis ? tr('reanalyze') : tr('analyze'))) + '</button>' +
        (busy ? '<span class="ai-loading">' + esc(tr('analyzing')) + '</span>' : '') +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn sm" data-act="edit" data-id="' + esc(j.id) + '">' + esc(tr('edit')) + '</button>' +
        '<button type="button" class="btn sm bad" data-act="delete" data-id="' + esc(j.id) + '">' + esc(tr('del')) + '</button>' +
      '</div>' +
      (aiErr && aiErr.id === j.id ? App.ui.error(aiErr.e) : '') +
      (busy ? '' : analysisHtml(j)) +
      '</article>';
  }

  function renderMine() {
    const all = visibleJobs();
    const counts = {};
    STATUSES.forEach(s => { counts[s.id] = 0; });
    all.forEach(j => { counts[statusMeta(j.status).id] = (counts[statusMeta(j.status).id] || 0) + 1; });
    const chips = '<div class="chips" role="group" aria-label="' + esc(tr('fStatus')) + '">' +
      '<button type="button" class="chip' + (!mineFilter ? ' active' : '') + '" data-status="" aria-pressed="' + (!mineFilter) + '">' +
        esc(tr('stAll')) + ' (' + all.length + ')</button>' +
      STATUSES.map(s => '<button type="button" class="chip' + (mineFilter === s.id ? ' active' : '') + '" data-status="' + esc(s.id) +
        '" aria-pressed="' + (mineFilter === s.id) + '">' + esc(tr(s.key)) + ' (' + (counts[s.id] || 0) + ')</button>').join('') +
      '</div>';
    const shown = all
      .filter(j => !mineFilter || statusMeta(j.status).id === mineFilter)
      .slice()
      .sort((a, b) => {
        const da = a.deadline || '9999-99-99';
        const db = b.deadline || '9999-99-99';
        return da.localeCompare(db) || (b.updatedAt || 0) - (a.updatedAt || 0);
      });
    root.innerHTML =
      viewTabsHtml('nav.jobs', JOBS_TABS, 'jobs') +
      '<div class="page-head"><div><h1>🔎 ' + esc(tr('mineTab')) + '</h1><p class="muted">' + esc(tr('mineSubtitle')) + '</p></div></div>' +
      tabsHtml() +
      formHtml() +
      '<div class="jb-mine-tools card">' + chips + '</div>' +
      (shown.length
        ? '<div class="jb-list">' + shown.map(mineCard).join('') + '</div>'
        : '<div class="empty card">' + esc(all.length ? tr('noMatch') : tr('mineEmpty')) + '</div>') +
      '<p class="small muted jb-shortcuts">' + esc(tr('shortcut')) + '</p>';
    fillReviewCounts();
  }

  /** Count of questions still to revise per topic; needs the light index (App.stats). */
  function fillReviewCounts() {
    const slots = root.querySelectorAll('[data-count]');
    if (!slots.length) return;
    const paint = () => {
      slots.forEach(el => {
        const t = el.getAttribute('data-count');
        let s;
        try { s = App.stats(t); } catch (e) { s = null; }
        if (!s) { el.textContent = '—'; return; }
        el.textContent = s.total ? tr('reviewCount', { need: (s.unknown || 0) + (s.unseen || 0), total: s.total }) : '—';
      });
    };
    if (statsReady) { paint(); return; }
    if (!App.need) { paint(); return; }
    App.need(['index']).then(() => {
      statsReady = true;
      if (alive && tab === 'mine') paint();
    }).catch(() => { if (alive) slots.forEach(el => { el.textContent = '—'; }); });
  }

  // ---------------- actions ----------------

  let prepJobId = null;
  const prepTried = {};   // topic ids joined → 'loading' | true (App.needTopics already ran once)

  // ---------------- import link: #/jobs/import/<base64url(JSON)> ----------------
  // Payload { v: 1, src: 'Upwork', jobs: [{ title, company, url, location?, level?, salary?, notes? }] } (≤ 30 jobs).
  // Made outside the app (e.g. a personal Upwork match list) and opened by the user: the jobs land in THEIR
  // "Jobs I follow" list only (local store, synced to their own account), never in the public digest.
  function decodeImport(s) {
    try {
      const b64 = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64 + '='.repeat((4 - b64.length % 4) % 4));
      const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
      if (!d || d.v !== 1 || !Array.isArray(d.jobs)) return 'invalid';
      const src = String(d.src || 'link').slice(0, 40);
      const items = d.jobs.slice(0, 30).map(j => ({
        title: String((j && j.title) || '').slice(0, 200),
        company: String((j && j.company) || '').slice(0, 120),
        url: safeUrl(j && j.url),
        location: String((j && j.location) || '').slice(0, 120),
        level: LEVELS.indexOf(j && j.level) >= 0 ? j.level : '',
        salary: String((j && j.salary) || '').slice(0, 80),
        notes: String((j && j.notes) || '').slice(0, 1000),
      })).filter(j => j.title && j.url);
      return items.length ? { src, items } : 'invalid';
    } catch (e) { return 'invalid'; }
  }

  function renderImport() {
    const head = '<div class="page-head"><div><h1>📥 ' + esc(tr('importTitle')) + '</h1></div></div>';
    if (importDraft === 'invalid') {
      root.innerHTML = head + '<div class="card"><p>' + esc(tr('importInvalid')) + '</p>' +
        '<button type="button" class="btn" data-act="import-cancel">' + esc(tr('importCancel')) + '</button></div>';
      return;
    }
    const { src, items } = importDraft;
    const fresh = items.filter(j => !isWatched(j.url));
    const user = App.auth && App.auth.enabled && App.auth.user;
    root.innerHTML = head +
      '<div class="card">' +
        '<p>' + esc(tr('importIntro', { n: items.length, src })) + '</p>' +
        '<p class="small muted">' + esc(user ? tr('importAs', { email: user.email || user.name || '' }) : tr('importLocal')) + '</p>' +
        '<ul class="jb-import-list">' + items.map(j =>
          '<li><a href="' + esc(j.url) + '" target="_blank" rel="noopener noreferrer">' + esc(j.title) + '</a>' +
            (j.salary ? ' <span class="badge ok">💰 ' + esc(j.salary) + '</span>' : '') +
            (isWatched(j.url) ? ' <span class="badge">' + esc(tr('importDup')) + '</span>' : '') +
            (j.notes ? '<div class="small muted">' + esc(j.notes) + '</div>' : '') + '</li>').join('') +
        '</ul>' +
        '<div class="row">' +
          '<button type="button" class="btn primary" data-act="import-ok"' + (fresh.length ? '' : ' disabled') + '>' +
            esc(tr('importAdd', { n: fresh.length })) + '</button>' +
          '<button type="button" class="btn" data-act="import-cancel">' + esc(tr('importCancel')) + '</button>' +
        '</div>' +
      '</div>';
  }

  function doImport() {
    if (!importDraft || importDraft === 'invalid') return;
    const now = Date.now();
    importDraft.items.filter(j => !isWatched(j.url)).forEach((j, i) => {
      jobsList().push({
        id: uid(), updatedAt: now + i,
        title: j.title, company: j.company, url: j.url, location: j.location, level: j.level, salary: j.salary,
        deadline: '', status: 'watch', from: 'import', source: importDraft.src, notes: j.notes, jd: '', topics: [],
      });
    });
    persist();
    importDraft = null;
    App.navigate('#/jobs/mine');
  }

  function render() {
    if (!root) return;
    if (importDraft) renderImport();
    else if (prepJobId) renderPrep(prepJobId);
    else if (tab === 'mine') renderMine();
    else renderToday();
  }

  function focusSearch() {
    const input = root.querySelector('.jb-search');
    if (!input) return;
    input.focus();
    try { input.select(); } catch (e) { /* some browsers refuse */ }
  }

  function reRenderKeepFocus() {
    const search = root.querySelector('.jb-search');
    const wasSearch = search && document.activeElement === search;
    const caret = wasSearch ? search.selectionStart : null;
    render();
    if (wasSearch) {
      const again = root.querySelector('.jb-search');
      if (again) {
        again.focus();
        try { again.setSelectionRange(caret, caret); } catch (e) { /* type=search may not support it */ }
      }
    }
  }

  async function loadDigest(date) {
    const req = ++digestReq;
    digestDate = date || null;
    digestState = { loading: true };
    render();
    try {
      const data = await App.news.digest({ kind: 'jobs', date: digestDate });
      if (!alive || req !== digestReq) return;
      digestState = { loading: false, data: data };
    } catch (e) {
      if (!alive || req !== digestReq) return;
      digestState = { loading: false, error: e };
    }
    if (!alive || req !== digestReq) return;
    render();
  }

  function addFromDigest(url) {
    const it = digestItems().find(x => safeUrl(x.url) === url);
    if (!it || isWatched(url)) return;
    const now = Date.now();
    jobsList().push({
      id: uid(),
      updatedAt: now,
      title: String(it.title || '').slice(0, 200),
      company: String(it.company || '').slice(0, 120),
      url: String(it.url || ''),
      location: String(it.location || ''),
      level: String(it.level || ''),
      salary: String(it.salary || ''),
      deadline: '',
      status: 'watch',
      from: 'digest',
      notes: '',
      jd: '',
      topics: arr(it.topics),
    });
    persist();
    render();
  }

  function openAdd(prefill) {
    draft = { mode: 'add', item: Object.assign({ status: 'watch', level: 'senior' }, prefill || {}) };
    tab = 'mine';
    render();
    const el = root.querySelector('.jb-form [name=title]');
    if (el) el.focus();
  }

  function openEdit(id) {
    const j = findJob(id);
    if (!j) return;
    draft = { mode: 'edit', item: Object.assign({}, j) };
    aiErr = null;
    render();
    const el = root.querySelector('.jb-form [name=title]');
    if (el) el.focus();
  }

  function saveForm(form) {
    const f = new FormData(form);
    const get = k => String(f.get(k) || '').trim();
    if (!get('title')) return;
    const now = Date.now();
    const url = get('url');
    const jd = get('jd');
    const base = draft && draft.mode === 'edit' ? jobsList().find(x => x && x.id === draft.item.id) : null;
    const item = base || { id: uid(), updatedAt: now, from: 'manual' };
    item.title = get('title').slice(0, 200);
    item.company = get('company').slice(0, 120);
    item.url = safeUrl(url) || url;
    item.location = get('location').slice(0, 120);
    item.level = get('level');
    item.salary = get('salary').slice(0, 80);
    item.deadline = get('deadline');
    item.status = statusMeta(get('status')).id;
    item.notes = get('notes');
    if (item.jd !== jd) { item.analysis = undefined; }
    item.jd = jd;
    item.updatedAt = now;
    if (!base) jobsList().push(item);
    persist();
    draft = null;
    aiErr = null;
    render();
  }

  async function analyse(id, button) {
    const j = findJob(id);
    if (!j || aiBusyId) return;
    if ((j.jd || '').trim().length < 200) {
      aiErr = { id, e: { message: tr('jdTooShort'), code: 'jd_too_short' } };
      render();
      return;
    }
    aiBusyId = id;
    aiErr = null;
    if (button) button.disabled = true;
    render();
    try {
      const a = await App.ai.jd(j.jd);
      const now = Date.now();
      // Keep the result even if the user left the view meanwhile: the credit is already spent.
      j.analysis = Object.assign({}, a, { analysed_at: now });
      j.updatedAt = now;
      persist();
    } catch (e) {
      aiErr = { id, e };
    } finally {
      aiBusyId = '';
      if (alive) render();
    }
  }

  function prepFromDigest(url) {
    let job = visibleJobs().find(x => keyOf(x.url) === keyOf(url));
    if (!job) {
      addFromDigest(url);
      job = visibleJobs().find(x => keyOf(x.url) === keyOf(url));
    }
    if (job) App.navigate('#/jobs/prep/' + job.id);
  }

  /** Topic trọng tâm của việc: ưu tiên must_have của AI (kèm weight), nếu chưa phân tích thì lấy topics từ bản tin. */
  function planTopics(j) {
    const seen = {}, out = [];
    const add = (t, w) => {
      if (!t || seen[t]) return;
      seen[t] = 1;
      out.push({ id: t, weight: Math.max(1, Math.min(3, Number(w) || 1)) });
    };
    const a = j.analysis;
    if (a && Array.isArray(a.must_have)) a.must_have.forEach(m => add(m && m.topic, m && m.weight));
    if (!out.length) arr(j.topics).forEach(t => add(t, 1));
    return out;
  }

  /** Rút gọn đáp án thành đoạn tóm tắt ngắn (ưu tiên mục **Tóm tắt:**). */
  function summaryOf(q) {
    const a = String((q && q.a) || '');
    const m = /\*\*Tóm tắt:\*\*\s*([\s\S]*?)(?:\n###|\n\n|$)/.exec(a);
    let text = m ? m[1] : a.replace(/###[^\n]*/g, '').replace(/~~~[\s\S]*?~~~/g, '');
    text = text.replace(/\{\{([\s\S]*?)\}\}/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\s+/g, ' ').trim();
    if (text.length > 240) text = text.slice(0, 240) + '…';
    return text || (q && q.q) || '';
  }

  /** Kế hoạch ôn chia theo ngày + tiến độ (số câu đã thuộc trên tổng số câu của các topic trọng tâm). */
  function buildPlan(j) {
    const topics = planTopics(j);
    const level = (j.analysis && j.analysis.level) || j.level || 'senior';
    const days = Math.max(3, Math.min(30, Number(j.prepDays) || 14));
    const byTopic = {};
    topics.forEach(t => {
      let qs = [];
      try { qs = App.filterQuestions({ topic: t.id }) || []; } catch (e) { qs = []; }
      byTopic[t.id] = qs;
    });
    // Chia topic đều cho các ngày học (ngày cuối để dành phỏng vấn thử).
    const studyDays = Math.max(1, days - 1);
    const plan = [];
    for (let i = 0; i < studyDays; i++) {
      const dayTopics = topics.filter((t, ti) => ti % studyDays === i);
      const questions = [];
      dayTopics.forEach(t => (byTopic[t.id] || []).slice(0, 4).forEach(q => questions.push({ id: q.id, q: q.q })));
      plan.push({ day: i + 1, topics: dayTopics.map(t => ({ id: t.id })), questions: questions });
    }
    plan.push({ day: days, mock: true, topics: [], questions: [] });
    return { days: days, level: level, topics: topics, plan: plan };
  }

  /** Tiến độ ôn: đếm câu đã thuộc / tổng số câu trong các topic trọng tâm. */
  function prepProgress(j) {
    const topics = planTopics(j);
    if (!topics.length) return { known: 0, total: 0 };
    const seen = {}, qs = [];
    topics.forEach(t => {
      let list = [];
      try { list = App.filterQuestions({ topic: t.id }) || []; } catch (e) { list = []; }
      list.forEach(q => { if (!seen[q.id]) { seen[q.id] = 1; qs.push(q); } });
    });
    let known = 0;
    qs.forEach(q => { if (App.store.getStatus(q.id) === 'known') known++; });
    return { known: known, total: qs.length };
  }

  function renderPrep(jobId) {
    const j = findJob(jobId);
    if (!j) {
      root.innerHTML = '<div class="page-head"><div><h1>🎯 ' + esc(tr('prepPageTitle')) + '</h1></div></div>' +
        '<div class="empty card"><p>' + esc(tr('prepNotFound')) + '</p><p><a class="btn" href="#/jobs/mine">' + esc(tr('prepBack')) + '</a></p></div>';
      return;
    }
    // The plan and the knowledge summary need full question text, but only for the job's focus topics:
    // load their question files (App.needTopics), not the whole ~22 MB bank. One try per topic set; if a file
    // fails, render with what is loaded instead of retrying in a loop.
    const ids = planTopics(j).map(t => t.id);
    const key = ids.join(',');
    if (App.needTopics && !App.hasTopics(ids) && prepTried[key] !== true) {
      root.innerHTML = '<div class="page-head"><div><a class="link-btn" href="#/jobs/mine">' + esc(tr('prepBack')) + '</a>' +
        '<h1>🎯 ' + esc(tr('prepPageTitle')) + '</h1></div></div>' +
        '<p class="muted jb-state" role="status">' + esc(tr('prepLoading')) + '</p>';
      if (!prepTried[key]) {
        prepTried[key] = 'loading';
        App.needTopics(ids).then(() => {
          prepTried[key] = true;
          if (alive && prepJobId === jobId) renderPrep(jobId);
        });
      }
      return;
    }
    const info = buildPlan(j);
    const a = j.analysis;
    const pp = prepProgress(j);
    const pct = pp.total ? Math.round((pp.known / pp.total) * 100) : 0;
    const daysOpts = [7, 14, 21, 30].map(d => '<option value="' + d + '"' + (Number(info.days) === d ? ' selected' : '') + '>' + d + '</option>').join('');
    const topicChips = info.topics.map(t => {
      const tp = App.topic(t.id) || { id: t.id, name: t.id, icon: '•' };
      return '<a class="chip" href="#/bank/' + esc(t.id) + '">' + esc(tp.icon || '') + ' ' + esc(tp.name || t.id) +
        ' <span class="badge">' + esc(tr('prepWeight', { n: t.weight })) + '</span></a>';
    }).join('');
    const doneMap = j.prepDone || {};
    const planHtml = info.plan.map((d, idx) => {
      const done = !!doneMap[idx];
      if (d.mock) {
        return '<div class="card jb-prep-day' + (done ? ' is-done' : '') + '">' +
          '<div class="jb-prep-day-head"><h3>🏁 ' + esc(tr('prepDay', { n: d.day })) + ' — ' + esc(tr('prepMockDay')) + '</h3>' +
          '<label class="jb-day-check"><input type="checkbox" data-act="prep-day-done" data-idx="' + idx + '"' + (done ? ' checked' : '') + '> ' + esc(tr('prepDoneDay')) + '</label></div>' +
          '<div class="row"><a class="btn sm primary" href="#/interview">🎙️ ' + esc(tr('prepMockDay')) + ' (Interview)</a>' +
          ' <a class="btn sm" href="#/mock">🧪 Mock</a></div></div>';
      }
      const tLinks = d.topics.map(t => {
        const tp = App.topic(t.id) || { name: t.id, icon: '•' };
        return '<span class="chip">' + esc(tp.icon || '') + ' ' + esc(tp.name || t.id) + '</span>' +
          ' <a class="btn sm" href="#/quiz/' + esc(t.id) + '">' + esc(tr('prepQuiz')) + '</a>' +
          ' <a class="btn sm" href="#/flash/' + esc(t.id) + '">' + esc(tr('prepFlash')) + '</a>';
      }).join(' ');
      const qList = d.questions.length
        ? '<ul class="jb-prep-qlist">' + d.questions.map(q => '<li>' + esc(q.q) + ' <span class="badge ' + ((App.store.getStatus(q.id) === 'known') ? 'ok' : '') + '">' + esc((App.STATUS[App.store.getStatus(q.id) || 'unseen'] || {}).label || '') + '</span></li>').join('') + '</ul>'
        : '<p class="small muted">' + esc(tr('prepNoQuestions')) + '</p>';
      return '<div class="card jb-prep-day' + (done ? ' is-done' : '') + (idx === 0 ? ' is-today' : '') + '">' +
        '<div class="jb-prep-day-head"><h3>' + esc(tr('prepDay', { n: d.day })) + (idx === 0 ? ' <span class="badge accent">' + esc(tr('prepToday')) + '</span>' : '') + '</h3>' +
        '<label class="jb-day-check"><input type="checkbox" data-act="prep-day-done" data-idx="' + idx + '"' + (done ? ' checked' : '') + '> ' + esc(tr('prepDoneDay')) + '</label></div>' +
        '<div class="chips jb-prep-day-topics">' + tLinks + '</div>' + qList + '</div>';
    }).join('');

    const knowledgeHtml = info.topics.map(t => {
      const tp = App.topic(t.id) || { id: t.id, name: t.id, icon: '•' };
      let qs = [];
      try { qs = App.filterQuestions({ topic: t.id }) || []; } catch (e) { qs = []; }
      const level = info.level;
      qs = qs.slice().sort((x, y) => {
        const sx = (App.store.getStatus(x.id) === 'known' ? 2 : 0) - (App.store.getStatus(y.id) === 'known' ? 2 : 0);
        if (sx) return sx;
        const lx = x.level === level ? 0 : 1;
        const ly = y.level === level ? 0 : 1;
        if (lx !== ly) return lx - ly;
        return (arr(x.tags).indexOf('core') >= 0 ? 0 : 1) - (arr(y.tags).indexOf('core') >= 0 ? 0 : 1);
      }).slice(0, 8);
      const qHtml = qs.length ? qs.map(q => {
        const st = App.store.getStatus(q.id) || 'unseen';
        const stMeta = App.STATUS[st] || { label: st, cls: '' };
        const sum = summaryOf(q);
        return '<div class="jb-kq card" data-qid="' + esc(q.id) + '">' +
          '<div class="jb-kq-head"><div class="jb-kq-q">' + esc(q.q) + '</div>' +
          '<span class="badge ' + esc(stMeta.cls || '') + '" data-kq-status>' + esc(stMeta.label || st) + '</span></div>' +
          '<div class="md jb-kq-summary">' + App.md(sum) + '</div>' +
          '<div class="jb-kq-actions row">' +
            '<button type="button" class="btn sm" data-act="toggle-answer" data-qid="' + esc(q.id) + '">' + esc(tr('prepShowAnswer')) + '</button>' +
            '<span class="spacer"></span>' +
            '<button type="button" class="btn sm ok" data-act="mark" data-qid="' + esc(q.id) + '" data-status="known">' + esc((App.STATUS.known || {}).label || 'Known') + '</button>' +
            '<button type="button" class="btn sm warn" data-act="mark" data-qid="' + esc(q.id) + '" data-status="review">' + esc((App.STATUS.review || {}).label || 'Review') + '</button>' +
            '<button type="button" class="btn sm bad" data-act="mark" data-qid="' + esc(q.id) + '" data-status="unknown">' + esc((App.STATUS.unknown || {}).label || 'Unknown') + '</button>' +
          '</div>' +
          '<div class="jb-kq-answer" data-answer-wrap hidden>' + App.ui.answer(App.md(q.a || ''), { lang: q.lang }) + '</div>' +
          '</div>';
      }).join('') : '<p class="small muted">' + esc(tr('prepNoQuestions')) + '</p>';
      return '<section class="jb-prep-topic"><h3>' + esc(tp.icon || '') + ' ' + esc(tp.name || t.id) + ' <span class="badge">' + esc(tr('prepWeight', { n: t.weight })) + '</span></h3>' + qHtml + '</section>';
    }).join('');

    const likely = a && Array.isArray(a.likely_questions) ? a.likely_questions : [];
    const tips = a && arr(a.prep_tips);
    const likelyHtml = likely.length ? '<section class="card jb-prep-extra"><h2>' + esc(tr('prepLikely')) + '</h2><ul>' +
      likely.map(q => '<li><strong>' + esc(q.q || '') + '</strong>' + (q.why ? '<div class="small muted">' + esc(q.why) + '</div>' : '') + '</li>').join('') + '</ul></section>' : '';
    const tipsHtml = tips && tips.length ? '<section class="card jb-prep-extra"><h2>' + esc(tr('prepTips2')) + '</h2><ul>' + tips.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></section>' : '';
    const analyseHint = !a ? '<div class="card jb-prep-hint"><p>' + esc(tr('noJd')) + '</p>' +
      ((j.jd || '').trim().length >= 200 ? '<button type="button" class="btn primary" data-act="analyse-prep" data-id="' + esc(j.id) + '">' + esc(tr('prepSuggestAnalyse')) + '</button>' : '') + '</div>' : '';

    root.innerHTML =
      viewTabsHtml('nav.jobs', JOBS_TABS, 'jobs') +
      '<div class="page-head jb-prep-head"><div><a class="link-btn" href="#/jobs/mine">' + esc(tr('prepBack')) + '</a>' +
        '<h1>🎯 ' + esc(tr('prepPageTitle')) + '</h1>' +
        '<p class="muted">' + esc(j.title || '') + (j.company ? ' — ' + esc(j.company) : '') + '</p></div></div>' +
      '<section class="card jb-prep-progress"><h2>' + esc(tr('prepProgress')) + '</h2>' +
        '<div class="progress" aria-label="' + esc(tr('prepProgress')) + '"><div style="width:' + pct + '%"></div></div>' +
        '<p class="small muted">' + esc(tr('prepProgressBadge', { known: pp.known, total: pp.total })) + ' (' + pct + '%)</p></section>' +
      analyseHint +
      '<section class="card"><h2>' + esc(tr('prepTopics')) + '</h2><div class="chips">' + topicChips + '</div></section>' +
      '<section class="jb-prep-plan"><div class="jb-prep-plan-head"><h2>' + esc(tr('prepPlan')) + '</h2>' +
        '<label class="jb-days-pick"><span class="small muted">' + esc(tr('prepDays')) + '</span> ' +
        '<select class="select sm" data-act="prep-days" data-id="' + esc(j.id) + '">' + daysOpts + '</select></label></div>' +
        planHtml + '</section>' +
      likelyHtml + tipsHtml +
      '<section class="jb-prep-knowledge"><h2>' + esc(tr('prepKnowledge')) + '</h2>' + knowledgeHtml + '</section>';
  }

  function removeJob(id) {
    const j = jobsList().find(x => x && x.id === id);
    if (!j) return;
    if (!window.confirm(tr('deleteConfirm', { title: j.title || '' }))) return;
    j.deleted = true;
    j.updatedAt = Date.now();
    if (draft && draft.item && draft.item.id === id) draft = null;
    persist();
    render();
  }

  // ---------------- events ----------------

  function onClick(e) {
    const t = e.target;
    const level = t.closest('[data-level]');
    if (level) { fLevel = level.dataset.level; reRenderKeepFocus(); return; }
    const place = t.closest('[data-place]');
    if (place) { fPlace = place.dataset.place || 'all'; reRenderKeepFocus(); return; }
    const jt = t.closest('[data-jtype]');
    if (jt) { fType = jt.dataset.jtype || ''; reRenderKeepFocus(); return; }
    const st = t.closest('[data-status]');
    if (st) { mineFilter = st.dataset.status || ''; render(); return; }

    const act = t.closest('[data-act]');
    if (!act) return;
    switch (act.dataset.act) {
      case 'watch': addFromDigest(act.dataset.url || ''); break;
      case 'import-ok': doImport(); break;
      case 'import-cancel': importDraft = null; App.navigate('#/jobs/mine'); break;
      case 'prep-digest': prepFromDigest(act.dataset.url || ''); break;
      case 'prep': App.navigate('#/jobs/prep/' + (act.dataset.id || '')); break;
      case 'add': openAdd(); break;
      case 'cancel': draft = null; render(); break;
      case 'edit': openEdit(act.dataset.id); break;
      case 'delete': removeJob(act.dataset.id); break;
      case 'analyse': analyse(act.dataset.id, act); break;
      case 'analyse-prep': analyse(act.dataset.id, act); break;
      case 'toggle-answer': {
        const qid = act.dataset.qid;
        const card = act.closest('.jb-kq');
        if (!card) break;
        const wrap = card.querySelector('[data-answer-wrap]');
        if (!wrap) break;
        const show = wrap.hasAttribute('hidden');
        if (show) wrap.removeAttribute('hidden'); else wrap.setAttribute('hidden', '');
        act.textContent = show ? tr('prepHideAnswer') : tr('prepShowAnswer');
        break;
      }
      case 'mark': {
        const qid = act.dataset.qid;
        const status = act.dataset.status;
        if (qid && status) {
          App.store.setStatus(qid, status);
          const card = act.closest('.jb-kq');
          if (card) {
            const badge = card.querySelector('[data-kq-status]');
            const stMeta = App.STATUS[status] || { label: status, cls: '' };
            if (badge) { badge.textContent = stMeta.label || status; badge.className = 'badge ' + (stMeta.cls || ''); }
          }
          // refresh progress bar if present
          const prog = root.querySelector('.jb-prep-progress .progress div');
          const progText = root.querySelector('.jb-prep-progress .small');
          const jid = (root.querySelector('[data-act="prep-days"]') || {}).dataset && root.querySelector('[data-act="prep-days"]').dataset.id;
          if (jid) {
            const jj = findJob(jid);
            if (jj) {
              const p = prepProgress(jj);
              const pct = p.total ? Math.round((p.known / p.total) * 100) : 0;
              if (prog) prog.style.width = pct + '%';
              if (progText) progText.textContent = tr('prepProgressBadge', { known: p.known, total: p.total }) + ' (' + pct + '%)';
            }
          }
        }
        break;
      }
      case 'prep-day-done': break; // handled in change
      default: break;
    }
  }

  function onInput(e) {
    if (e.target.classList.contains('jb-search')) {
      fTerm = e.target.value;
      reRenderKeepFocus();
    }
  }

  function onChange(e) {
    if (e.target.matches('[data-digest-date]')) {
      const v = e.target.value;
      loadDigest(/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
      return;
    }
    const daysSel = e.target.closest('[data-act="prep-days"]');
    if (daysSel) {
      const j = findJob(daysSel.dataset.id);
      if (j) {
        j.prepDays = Math.max(3, Math.min(30, Number(daysSel.value) || 14));
        j.updatedAt = Date.now();
        persist();
        render();
      }
      return;
    }
    const dayCb = e.target.closest('[data-act="prep-day-done"]');
    if (dayCb) {
      const jid = (root.querySelector('[data-act="prep-days"]') || {}).dataset && root.querySelector('[data-act="prep-days"]').dataset.id;
      const j = jid ? findJob(jid) : null;
      if (j) {
        j.prepDone = j.prepDone || {};
        j.prepDone[dayCb.dataset.idx] = !!dayCb.checked;
        j.updatedAt = Date.now();
        persist();
        const dayEl = dayCb.closest('.jb-prep-day');
        if (dayEl) dayEl.classList.toggle('is-done', !!dayCb.checked);
      }
    }
  }

  function onSubmit(e) {
    if (!e.target.matches('.jb-form')) return;
    e.preventDefault();
    saveForm(e.target);
  }

  App.registerView('jobs', {
    get title() { return App.t('jobs.viewTitle'); },
    render(rootEl, params) {
      root = rootEl;
      alive = true;
      prepJobId = (params && params[0] === 'prep' && params[1]) ? params[1] : null;
      importDraft = (params && params[0] === 'import') ? decodeImport(params.slice(1).join('/')) : null;
      tab = (params && params[0] === 'mine') || importDraft ? 'mine' : 'today';
      draft = null;
      aiBusyId = '';
      aiErr = null;

      root.innerHTML = '';
      root.addEventListener('click', onClick);
      root.addEventListener('input', onInput);
      root.addEventListener('change', onChange);
      root.addEventListener('submit', onSubmit);

      if (!prepJobId && tab === 'mine' && pendingAdd) {
        pendingAdd = false;
        openAdd();
      } else {
        render();
      }
      // Reuse a loaded digest between visits; reload if the last attempt failed or was cut off mid-flight.
      if (!prepJobId && tab === 'today' && (!digestState || digestState.loading || digestState.error)) loadDigest(digestDate);

      keyCleanup = App.onKey(e => {
        if (prepJobId) return;
        if (e.key === '1') { e.preventDefault(); App.navigate('#/jobs'); }
        else if (e.key === '2') { e.preventDefault(); App.navigate('#/jobs/mine'); }
        else if (e.key === 'n' || e.key === 'N') {
          e.preventDefault();
          if (tab === 'mine') openAdd();
          else { pendingAdd = true; App.navigate('#/jobs/mine'); }
        }
        else if (e.key === '/' && tab === 'today') { e.preventDefault(); focusSearch(); }
      });

      return () => {
        alive = false;
        digestReq++;
        if (keyCleanup) keyCleanup();
        keyCleanup = null;
        root.removeEventListener('click', onClick);
        root.removeEventListener('input', onInput);
        root.removeEventListener('change', onChange);
        root.removeEventListener('submit', onSubmit);
        root = null;
        prepJobId = null;
      };
    },
  });
})();
