(function () {
  'use strict';

  const PROJECTS_TABS = [['projects', 'nav.projects'], ['sdlc', 'nav.sdlc']];
  function viewTabsHtml(ariaKey, tabs, cur) {
    return '<nav class="view-tabs" aria-label="' + App.esc(App.t(ariaKey)) + '">' + tabs.map(([r, key]) =>
      '<a href="#/' + r + '"' + (r === cur ? ' class="active" aria-current="page"' : '') + '>' + App.esc(App.t(key)) + '</a>').join('') + '</nav>';
  }

  App.i18n.add({
    vi: {
      'projects.title': 'Pet project',
      'projects.filterBySkill': 'Lọc theo kỹ năng',
      'projects.allSkills': 'Tất cả kỹ năng',
      'projects.weeks': 'tuần',
      'projects.milestones': 'mốc',
      'projects.percent': '%',
      'projects.pitch': 'Tóm tắt ý tưởng',
      'projects.requirements': 'Yêu cầu',
      'projects.architecture': 'Kiến trúc',
      'projects.milestonesTitle': 'Các mốc thực hiện',
      'projects.guide': '🧭 Hướng dẫn từng bước',
      'projects.completionCriteria': 'Tiêu chí hoàn thành',
      'projects.technicalChallenges': 'Thách thức kỹ thuật',
      'projects.challenge': 'Thách thức',
      'projects.readmeTemplate': 'Mẫu README',
      'projects.copyReadme': 'Copy README',
      'projects.copied': 'Đã chép README.',
      'projects.copyFailed': 'Could not copy automatically; please select and copy the README content.',
      'projects.interviewStory': 'Interview Story',
      'projects.interviewQuestions': 'Interview Practice Questions',
      'projects.relatedStudy': 'Related Study',
      'projects.backToList': '← All Pet Projects',
      'projects.notFound': 'Pet Project Not Found',
      'projects.notFoundDesc': 'Pet project does not exist.',
      'projects.backToProjects': 'Back to Projects',
      'projects.design': 'Detailed Design',
      'projects.designHeading': 'Detailed Design',
      'projects.interviewAnswer': 'Suggested answer',
      'projects.toc': 'Table of contents',
      'projects.tocPitch': 'Pitch',
      'projects.tocRequirements': 'Requirements',
      'projects.tocArchitecture': 'Architecture',
      'projects.tocDesign': 'Detailed Design',
      'projects.tocMilestones': 'Milestones',
      'projects.tocChallenges': 'Challenges',
      'projects.tocReadme': 'README',
      'projects.tocInterview': 'Interview',
      'projects.business': '🏦 Hiểu nghiệp vụ',
      'projects.tocBusiness': 'Nghiệp vụ',
      'projects.journeys': 'Người dùng trải nghiệm thế nào',
      'projects.diagrams': 'Sơ đồ luồng xử lý',
      'projects.glossary': 'Thuật ngữ nghiệp vụ',
    },
    en: {
      'projects.title': 'Pet Projects',
      'projects.filterBySkill': 'Filter by skill',
      'projects.allSkills': 'All skills',
      'projects.weeks': 'weeks',
      'projects.milestones': 'milestones',
      'projects.percent': '%',
      'projects.pitch': 'Pitch',
      'projects.requirements': 'Requirements',
      'projects.architecture': 'Architecture',
      'projects.milestonesTitle': 'Milestones',
      'projects.guide': '🧭 Step-by-step guide',
      'projects.completionCriteria': 'Completion Criteria',
      'projects.technicalChallenges': 'Technical Challenges',
      'projects.challenge': 'Challenge',
      'projects.readmeTemplate': 'README Template',
      'projects.copyReadme': 'Copy README',
      'projects.copied': 'README copied.',
      'projects.copyFailed': 'Could not copy automatically; please select and copy the README content.',
      'projects.interviewStory': 'Interview Story',
      'projects.interviewQuestions': 'Interview Practice Questions',
      'projects.relatedStudy': 'Related Study',
      'projects.backToList': '← All Pet Projects',
      'projects.notFound': 'Pet Project Not Found',
      'projects.notFoundDesc': 'Pet project does not exist.',
      'projects.backToProjects': 'Back to Projects',
      'projects.design': 'Detailed Design',
      'projects.designHeading': 'Detailed Design',
      'projects.interviewAnswer': 'Suggested answer',
      'projects.toc': 'Table of contents',
      'projects.tocPitch': 'Pitch',
      'projects.tocRequirements': 'Requirements',
      'projects.tocArchitecture': 'Architecture',
      'projects.tocDesign': 'Detailed Design',
      'projects.tocMilestones': 'Milestones',
      'projects.tocChallenges': 'Challenges',
      'projects.tocReadme': 'README',
      'projects.tocInterview': 'Interview',
      'projects.business': '🏦 Understand the business',
      'projects.tocBusiness': 'Business',
      'projects.journeys': 'What the user experiences',
      'projects.diagrams': 'Flow diagrams',
      'projects.glossary': 'Business glossary',
    }
  });

  const esc = App.esc;
  const progress = p => p.milestones.reduce((n, _, i) => n + (App.store.getStatus(p.id + '#m' + i) === 'known' ? 1 : 0), 0);
  const pct = p => Math.round(progress(p) / p.milestones.length * 100);

  const state = { skill: '', page: 0 };
  try { const s = localStorage.getItem('sjp.projects.skill'); if (s !== null) state.skill = s; } catch (e) { /* */ }

  function list(root) {
    const all = window.PROJECTS || [];
    const skills = [...new Set(all.flatMap(p => p.skills))].sort();
    let filtered = all;
    if (state.skill) filtered = all.filter(p => p.skills.includes(state.skill));
    const PAGE = 12;
    const shown = filtered.slice(0, (state.page + 1) * PAGE);
    const more = filtered.length - shown.length;
    const skillOptions = skills.map(s => `<option value="${esc(s)}"${s === state.skill ? ' selected' : ''}>${esc(s)}</option>`).join('');
    root.innerHTML = viewTabsHtml('nav.project', PROJECTS_TABS, 'projects') +
      `<div class="page-head"><h1>${App.t('projects.title')}</h1></div>
      <label class="pr-filter-label" for="projectSkill">${App.t('projects.filterBySkill')}</label>
      <select class="select pr-filter" id="projectSkill"><option value="">${App.t('projects.allSkills')}</option>${skillOptions}</select>
      <div class="pr-grid">${shown.map(p => card(p)).join('')}</div>` +
      (more > 0 ? `<div class="pr-more"><button type="button" class="btn" data-more>${App.t('projects.showMore') || 'Xem thêm (còn ' + more + ')'}</button></div>` : '');
    // fix button text with count
    const btn = root.querySelector('[data-more]');
    if (btn) btn.textContent = 'Xem thêm (còn ' + more + ')';
    const onChange = e => {
      if (!e.target.matches('#projectSkill')) return;
      state.skill = e.target.value;
      state.page = 0;
      try { localStorage.setItem('sjp.projects.skill', state.skill); } catch (er) { /* */ }
      list(root);
    };
    const onClick = e => {
      if (!e.target.closest('[data-more]')) return;
      state.page += 1;
      list(root);
    };
    root.addEventListener('change', onChange);
    root.addEventListener('click', onClick);
    return () => { root.removeEventListener('change', onChange); root.removeEventListener('click', onClick); };
  }

  function card(p) {
    const n = progress(p), percent = pct(p);
    const skills = p.skills || [];
    const shownSkills = skills.slice(0, 6);
    const extra = skills.length - shownSkills.length;
    const chipsHtml = shownSkills.map(s => `<span class="chip">${esc(s)}</span>`).join('') +
      (extra > 0 ? `<span class="chip">+${extra}</span>` : '');
    return `<article class="card pr-card" data-skills="${esc(skills.join('|'))}">
      <div class="pr-card-head"><h2><a href="#/projects/${esc(p.id)}">${esc(p.title)}</a></h2><span class="badge">${esc(App.LEVELS[p.level] || p.level)}</span></div>
      <p class="muted">${p.weeks} ${App.t('projects.weeks')} · ${n}/${p.milestones.length} ${App.t('projects.milestones')} · ${percent}${App.t('projects.percent')}</p>
      <div class="progress" aria-label="${App.t('projects.percent')} ${percent}"><i style="width:${percent}%"></i></div>
      <div class="chips">${chipsHtml}</div>
      <p class="md pr-card-desc">${App.md(p.pitch)}</p><a class="btn sm" href="#/projects/${esc(p.id)}">${App.t('projects.pitch')}</a>
    </article>`;
  }

  // ---- "Hiểu nghiệp vụ": user journeys, sequence diagrams (SVG drawn from data), glossary ----
  function business(b) {
    const journeys = (b.journeys || []).map(j => `<div class="pr-journey"><h3>${esc(j.title)}</h3>${j.persona ? `<p class="muted">${esc(j.persona)}</p>` : ''}
      <ol class="pr-steps">${j.steps.map(s => `<li class="pr-step"><div class="pr-phone"><span class="pr-step-icon" aria-hidden="true">${esc(s.icon || '📱')}</span><b>${esc(s.screen)}</b></div><div class="md">${App.md(s.text)}</div></li>`).join('')}</ol></div>`).join('');
    const diagrams = (b.diagrams || []).map(d => window.Diagram.seqFigure(d, '<b>' + esc(d.title) + '</b>' + (d.caption ? '<div class="md">' + App.md(d.caption) + '</div>' : ''))).join('');
    const glossary = (b.glossary || []).length ? `<h3>${App.t('projects.glossary')}</h3><dl class="pr-glossary">${b.glossary.map(g => `<div><dt>${esc(g.term)}</dt><dd class="md">${App.md(g.meaning)}</dd></div>`).join('')}</dl>` : '';
    return `<section class="card pr-business" id="pr-business"><h2>${App.t('projects.business')}</h2><div class="md">${App.md(b.intro)}</div>
      ${journeys ? `<h3>${App.t('projects.journeys')}</h3>${journeys}` : ''}
      ${diagrams ? `<h3>${App.t('projects.diagrams')}</h3>${diagrams}` : ''}${glossary}</section>`;
  }

  function detail(root, p) {
    // titles only: lessons come from the light index (the ~9 MB lessons group is not awaited by this route);
    // question text loads below for just the topics of p.related (App.needTopics)
    const questions = App.lite('questions'), lessons = App.lite('lessons');
    const checked = p.milestones.map((_, i) => App.store.getStatus(p.id + '#m' + i) === 'known');
    const percent = Math.round(checked.filter(Boolean).length / checked.length * 100);
    const answers = Array.isArray(p.interview.answers) ? p.interview.answers : [];
    const hasDesign = typeof p.design === 'string' && p.design.trim();
    const toc = [
      p.business ? ['business', 'projects.tocBusiness'] : null,
      ['pitch', 'projects.tocPitch'],
      ['requirements', 'projects.tocRequirements'],
      ['architecture', 'projects.tocArchitecture'],
      hasDesign ? ['design', 'projects.tocDesign'] : null,
      ['milestones', 'projects.tocMilestones'],
      ['challenges', 'projects.tocChallenges'],
      ['readme', 'projects.tocReadme'],
      ['interview', 'projects.tocInterview'],
    ].filter(Boolean);
    root.innerHTML = viewTabsHtml('nav.project', PROJECTS_TABS, 'projects') +
      `<a class="link-btn" href="#/projects">${App.t('projects.backToList')}</a>
      <div class="page-head"><h1>${esc(p.title)}</h1><div class="row pr-meta"><span class="badge">${esc(App.LEVELS[p.level] || p.level)}</span><span class="badge">${p.weeks} ${App.t('projects.weeks')}</span><span class="badge" data-progress-label>${percent}${App.t('projects.percent')} ${App.t('projects.completionCriteria')}</span></div></div>
      <div class="chips pr-skills">${p.skills.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>
      <nav class="pr-toc"><span class="muted">${App.t('projects.toc')}</span>${toc.map(([sec, key]) => `<a href="#pr-${sec}" data-scroll="${sec}">${App.t(key)}</a>`).join('')}</nav>
      ${p.business ? business(p.business) : ''}
      <section class="card md" id="pr-pitch">${App.md(p.pitch)}</section>
      <section class="card md" id="pr-requirements">${App.md(p.requirements)}</section>
      <section class="card md" id="pr-architecture">${App.md(p.architecture)}</section>
      ${hasDesign ? `<section class="card md" id="pr-design"><h2>${App.t('projects.designHeading')}</h2>${App.md(p.design)}</section>` : ''}
      <section class="pr-milestones" id="pr-milestones"><h2>${App.t('projects.milestonesTitle')}</h2><div class="progress" aria-label="${App.t('projects.percent')} ${percent}"><i data-progress-bar style="width:${percent}%"></i></div>
      ${p.milestones.map((m, i) => `<article class="card pr-milestone"><label class="pr-check"><input type="checkbox" data-milestone="${i}"${checked[i] ? ' checked' : ''}><span><b>${i + 1}. ${esc(m.title)}</b></span></label>
        <div class="md">${App.md(m.tasks)}</div>${m.guide ? `<details class="pr-guide"><summary>${App.t('projects.guide')}</summary><div class="md">${App.md(m.guide)}</div></details>` : ''}<details><summary>${App.t('projects.completionCriteria')}</summary><div class="md">${App.md(m.done)}</div></details></article>`).join('')}</section>
      <section class="pr-challenges" id="pr-challenges"><h2>${App.t('projects.technicalChallenges')}</h2>${p.challenges.map((c, i) => `<details class="card"><summary>${App.t('projects.challenge')} ${i + 1}</summary><div class="md">${App.md(c)}</div></details>`).join('')}</section>
      <section class="card pr-readme" id="pr-readme"><h2>${App.t('projects.readmeTemplate')}</h2><button type="button" class="btn sm" data-copy>${App.t('projects.copyReadme')}</button><span class="muted" data-copy-status aria-live="polite"></span><pre class="pr-readme-text">${esc(p.readme)}</pre></section>
      <section class="card md" id="pr-interview">${App.md(p.interview.story)}<h3>${App.t('projects.interviewQuestions')}</h3><ol>${p.interview.questions.map((q, i) => {
        const body = App.md(q).replace(/^<p>|<\/p>$/g, '');
        const ans = answers[i];
        const ansHtml = ans ? `<details class="pr-answer"><summary>${App.t('projects.interviewAnswer')} ${i + 1}</summary><div class="md">${App.md(ans)}</div></details>` : '';
        return `<li>${body}${ansHtml}</li>`;
      }).join('')}</ol></section>
      ${p.related && p.related.length ? `<section class="card" id="pr-related"><h2>${App.t('projects.relatedStudy')}</h2>${relatedList()}</section>` : ''}`;

    // light question objects carry no text (only English ones do): show the id, then swap in the real question
    // once the files of those topics have loaded
    function relatedList() {
      const full = App.questions();
      return `<ul>${p.related.map(id => {
        const q = full.find(x => x.id === id) || questions.find(x => x.id === id);
        if (q) return `<li><a href="#/bank/${esc(q.topic)}">${q.q ? App.md(q.q).replace(/^<p>|<\/p>$/g, '') : esc(q.id)}</a></li>`;
        const l = lessons.find(x => x.id === id);
        return l ? `<li><a href="#/learn/${esc(l.id)}">${esc(l.title)}</a></li>` : '';
      }).join('')}</ul>`;
    }
    let alive = true;
    const relTopics = [...new Set((p.related || []).map(id => (questions.find(x => x.id === id) || {}).topic).filter(Boolean))];
    if (relTopics.length && !App.hasTopics(relTopics)) {
      App.needTopics(relTopics).then(() => {
        const sec = alive && root.querySelector('#pr-related');
        if (sec) sec.innerHTML = `<h2>${App.t('projects.relatedStudy')}</h2>${relatedList()}`;
      });
    }

    function updateProgress() {
      const boxes = [...root.querySelectorAll('[data-milestone]')];
      const done = boxes.filter(b => b.checked).length, value = Math.round(done / boxes.length * 100);
      root.querySelector('[data-progress-label]').textContent = value + App.t('projects.percent') + ' ' + App.t('projects.completionCriteria');
      root.querySelector('[data-progress-bar]').style.width = value + '%';
    }
    function onScroll(e) {
      const a = e.target.closest('[data-scroll]');
      if (!a) return;
      e.preventDefault();
      const target = root.querySelector('#' + esc(a.dataset.scroll));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    async function onClick(e) {
      const button = e.target.closest('[data-copy]');
      if (!button) return;
      const status = root.querySelector('[data-copy-status]');
      try {
        await navigator.clipboard.writeText(p.readme);
        status.textContent = App.t('projects.copied');
      } catch (_) {
        const area = document.createElement('textarea');
        area.value = p.readme; area.setAttribute('readonly', ''); area.className = 'pr-copy-fallback';
        root.appendChild(area); area.select();
        const copied = document.execCommand('copy'); area.remove();
        status.textContent = copied ? App.t('projects.copied') : App.t('projects.copyFailed');
      }
    }
    function onChange(e) {
      const box = e.target.closest('[data-milestone]');
      if (!box) return;
      App.store.setStatus(p.id + '#m' + box.dataset.milestone, box.checked ? 'known' : 'unknown');
      updateProgress();
    }
    root.addEventListener('click', onScroll);
    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    return () => { alive = false; root.removeEventListener('click', onScroll); root.removeEventListener('click', onClick); root.removeEventListener('change', onChange); };
  }

  App.registerView('projects', {
    get title() { return App.t('projects.title'); },
    render(root, params) {
      const id = params && params[0];
      if (!id) return list(root);
      const p = (window.PROJECTS || []).find(x => x.id === id);
      if (!p) { root.innerHTML = viewTabsHtml('nav.project', PROJECTS_TABS, 'projects') +
        '<div class="empty"><h2>' + App.t('projects.notFound') + '</h2><p><a href="#/projects">' + App.t('projects.backToProjects') + '</a></p></div>'; return () => {}; }
      return detail(root, p);
    },
  });
})();
