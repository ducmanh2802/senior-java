/* View "sim" — owner: task T4027. Contract: see AGENTS.md "Views". */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'sim.title': 'Mô phỏng OS',
      'sim.subtitle': 'Mô phỏng trực quan: CPU scheduling (biểu đồ Gantt) + Race condition (thread interleaving).',
      'sim.card.cpu': 'CPU Scheduling',
      'sim.card.cpuDesc': 'FCFS, SJF, SRTF, Round Robin, Priority. Vẽ biểu đồ Gantt, tính waiting/turnaround/response, đếm context switch.',
      'sim.card.race': 'Race Condition',
      'sim.card.raceDesc': '2 thread tăng counter++ (LOAD/ADD/STORE). Chế độ: không khoá, synchronized, AtomicInteger (CAS).',
      'sim.listTitle': 'Chọn một mô phỏng',
      'sim.back': '← Danh sách',
      'sim.controls.play': '▶ Chạy',
      'sim.controls.pause': '⏸ Tạm dừng',
      'sim.controls.step': 'Bước →',
      'sim.controls.reset': '↺ Đặt lại',
      'sim.controls.speed': 'Tốc độ',
      'sim.controls.speedAria': 'Tốc độ chạy (1–10)',
      'sim.controls.shortcuts': 'Phím tắt: <kbd>Space</kbd> Chạy/Tạm dừng · <kbd>→</kbd> Bước · <kbd>R</kbd> Reset',
      'sim.cpu.title': 'CPU Scheduling',
      'sim.cpu.processTable': 'Bảng tiến trình',
      'sim.cpu.processName': 'Tên',
      'sim.cpu.processArrival': 'Arrival',
      'sim.cpu.processBurst': 'Burst',
      'sim.cpu.processPriority': 'Priority',
      'sim.cpu.addProcess': 'Thêm tiến trình',
      'sim.cpu.removeProcess': 'Xoá',
      'sim.cpu.algorithm': 'Thuật toán',
      'sim.cpu.algo.fcfs': 'FCFS',
      'sim.cpu.algo.sjf': 'SJF (non-preemptive)',
      'sim.cpu.algo.srtf': 'SRTF (preemptive)',
      'sim.cpu.algo.rr': 'Round Robin',
      'sim.cpu.algo.priority': 'Priority (non-preemptive)',
      'sim.cpu.quantum': 'Quantum',
      'sim.cpu.quantumAria': 'Quantum cho Round Robin (1–10)',
      'sim.cpu.loadSample': 'Tải mẫu',
      'sim.cpu.ganttTitle': 'Biểu đồ Gantt',
      'sim.cpu.metricsTitle': 'Chỉ số',
      'sim.cpu.waiting': 'Waiting',
      'sim.cpu.turnaround': 'Turnaround',
      'sim.cpu.response': 'Response',
      'sim.cpu.avg': 'TB',
      'sim.cpu.contextSwitches': 'Context switches',
      'sim.cpu.legend': 'Chú thích',
      'sim.race.title': 'Race Condition: counter++',
      'sim.race.increments': 'Số lần tăng mỗi thread',
      'sim.race.incrementsAria': 'Số lần tăng mỗi thread (1–20)',
      'sim.race.mode': 'Chế độ',
      'sim.race.mode.none': 'Không khoá (lost update)',
      'sim.race.mode.synchronized': 'synchronized (mutex)',
      'sim.race.mode.atomic': 'AtomicInteger (CAS)',
      'sim.race.seed': 'Seed',
      'sim.race.seedAria': 'Seed ngẫu nhiên cho interleaving',
      'sim.race.stepTitle': 'Các bước thực thi',
      'sim.race.thread': 'Thread',
      'sim.race.action': 'Hành động',
      'sim.race.value': 'Giá trị counter',
      'sim.race.expected': 'Mong đợi',
      'sim.race.note': 'Ghi chú',
      'sim.race.finalValue': 'Giá trị cuối',
      'sim.race.expectedValue': 'Mong đợi',
      'sim.race.lostUpdate': '⚠ Lost update!',
      'sim.race.noLostUpdate': '✓ Đúng (không lost update)',
      'sim.relatedTitle': 'Liên hệ phỏng vấn',
      'sim.relatedEmpty': 'Chưa có câu hỏi liên quan.',
    },
    en: {
      'sim.title': 'OS Simulation',
      'sim.subtitle': 'Interactive visualizations: CPU scheduling (Gantt chart) + Race condition (thread interleaving).',
      'sim.card.cpu': 'CPU Scheduling',
      'sim.card.cpuDesc': 'FCFS, SJF, SRTF, Round Robin, Priority. Gantt chart, waiting/turnaround/response, context switches.',
      'sim.card.race': 'Race Condition',
      'sim.card.raceDesc': '2 threads increment counter++ (LOAD/ADD/STORE). Modes: no lock, synchronized, AtomicInteger (CAS).',
      'sim.listTitle': 'Choose a simulation',
      'sim.back': '← List',
      'sim.controls.play': '▶ Play',
      'sim.controls.pause': '⏸ Pause',
      'sim.controls.step': 'Step →',
      'sim.controls.reset': '↺ Reset',
      'sim.controls.speed': 'Speed',
      'sim.controls.speedAria': 'Playback speed (1–10)',
      'sim.controls.shortcuts': 'Shortcuts: <kbd>Space</kbd> Play/Pause · <kbd>→</kbd> Step · <kbd>R</kbd> Reset',
      'sim.cpu.title': 'CPU Scheduling',
      'sim.cpu.processTable': 'Process Table',
      'sim.cpu.processName': 'Name',
      'sim.cpu.processArrival': 'Arrival',
      'sim.cpu.processBurst': 'Burst',
      'sim.cpu.processPriority': 'Priority',
      'sim.cpu.addProcess': 'Add Process',
      'sim.cpu.removeProcess': 'Remove',
      'sim.cpu.algorithm': 'Algorithm',
      'sim.cpu.algo.fcfs': 'FCFS',
      'sim.cpu.algo.sjf': 'SJF (non-preemptive)',
      'sim.cpu.algo.srtf': 'SRTF (preemptive)',
      'sim.cpu.algo.rr': 'Round Robin',
      'sim.cpu.algo.priority': 'Priority (non-preemptive)',
      'sim.cpu.quantum': 'Quantum',
      'sim.cpu.quantumAria': 'Quantum for Round Robin (1–10)',
      'sim.cpu.loadSample': 'Load Sample',
      'sim.cpu.ganttTitle': 'Gantt Chart',
      'sim.cpu.metricsTitle': 'Metrics',
      'sim.cpu.waiting': 'Waiting',
      'sim.cpu.turnaround': 'Turnaround',
      'sim.cpu.response': 'Response',
      'sim.cpu.avg': 'Avg',
      'sim.cpu.contextSwitches': 'Context switches',
      'sim.cpu.legend': 'Legend',
      'sim.race.title': 'Race Condition: counter++',
      'sim.race.increments': 'Increments per thread',
      'sim.race.incrementsAria': 'Increments per thread (1–20)',
      'sim.race.mode': 'Mode',
      'sim.race.mode.none': 'No lock (lost update)',
      'sim.race.mode.synchronized': 'synchronized (mutex)',
      'sim.race.mode.atomic': 'AtomicInteger (CAS)',
      'sim.race.seed': 'Seed',
      'sim.race.seedAria': 'Random seed for interleaving',
      'sim.race.stepTitle': 'Execution Steps',
      'sim.race.thread': 'Thread',
      'sim.race.action': 'Action',
      'sim.race.value': 'Counter Value',
      'sim.race.expected': 'Expected',
      'sim.race.note': 'Note',
      'sim.race.finalValue': 'Final Value',
      'sim.race.expectedValue': 'Expected',
      'sim.race.lostUpdate': '⚠ Lost update!',
      'sim.race.noLostUpdate': '✓ Correct (no lost update)',
      'sim.relatedTitle': 'Interview Relevance',
      'sim.relatedEmpty': 'No related questions yet.',
    },
  });

  // Registry of simulations
  const SIMS = [
    {
      id: 'cpu-sched',
      titleKey: 'sim.card.cpu',
      descKey: 'sim.card.cpuDesc',
      related: ['concurrency-001', 'concurrency-002', 'concurrency-003', 'osnet-001', 'osnet-002'],
      mount: mountCpuSched,
    },
    {
      id: 'race',
      titleKey: 'sim.card.race',
      descKey: 'sim.card.raceDesc',
      related: ['concurrency-001', 'concurrency-002', 'concurrency-003', 'concurrency-004', 'concurrency-005'],
      mount: mountRace,
    },
  ];

  let keyCleanup = null;
  let currentSim = null;
  let animationId = null;
  let animationTimer = null;

  function validateRelatedIds(ids) {
    const allQuestions = (window.QUESTIONS || []).concat(App.lite ? App.lite('questions') : []);
    const valid = [];
    const seen = new Set();
    for (const id of ids) {
      if (seen.has(id)) continue;
      const found = allQuestions.find(q => q.id === id);
      if (found) {
        valid.push(id);
        seen.add(id);
      }
    }
    return valid;
  }

  function renderRelated(root, relatedIds) {
    const valid = validateRelatedIds(relatedIds);
    if (!valid.length) return '<p class="small muted">' + App.t('sim.relatedEmpty') + '</p>';
    const links = valid.map(id => {
      const q = (window.QUESTIONS || []).find(x => x.id === id);
      const topic = q ? App.topic(q.topic) : null;
      const href = topic ? '#/bank/' + topic.id : '#/' + id; // fallback
      return '<a class="chip" href="' + App.esc(href) + '">' + App.esc(id) + '</a>';
    }).join('');
    return '<div class="sim-related"><h3>' + App.t('sim.relatedTitle') + '</h3><div class="chips">' + links + '</div></div>';
  }

  // ============================================================
  // LIST VIEW
  // ============================================================
  function renderList(root) {
    root.innerHTML =
      '<div class="page-head">' +
        '<h1>' + App.t('sim.title') + '</h1>' +
        '<p>' + App.t('sim.subtitle') + '</p>' +
      '</div>' +
      '<div class="card sim-list" role="list">' +
        SIMS.map(sim =>
          '<a class="sim-card" href="#/sim/' + sim.id + '" role="listitem" tabindex="0">' +
            '<h3>' + App.t(sim.titleKey) + '</h3>' +
            '<p>' + App.t(sim.descKey) + '</p>' +
          '</a>'
        ).join('') +
      '</div>';
  }

  // ============================================================
  // CPU SCHEDULING MOUNT
  // ============================================================
  function mountCpuSched(root) {
    // State
    const state = {
      processes: SimCore.CPU_SAMPLE_PROCESSES.map((p, i) => ({ ...p, _id: i })),
      nextId: SimCore.CPU_SAMPLE_PROCESSES.length,
      algorithm: 'fcfs',
      quantum: 2,
      playing: false,
      speed: 3, // 1-10
      currentStep: 0,
      result: null,
      timeline: [],
    };

    function render() {
      const t = App.t.bind(App);
      const algoOptions = [
        { id: 'fcfs', label: t('sim.cpu.algo.fcfs') },
        { id: 'sjf', label: t('sim.cpu.algo.sjf') },
        { id: 'srtf', label: t('sim.cpu.algo.srtf') },
        { id: 'rr', label: t('sim.cpu.algo.rr') },
        { id: 'priority', label: t('sim.cpu.algo.priority') },
      ];

      // Recompute result if needed
      if (!state.result || state._dirty) {
        state.result = SimCore.runScheduling(state.algorithm, state.processes.map(p => ({ name: p.name, arrival: p.arrival, burst: p.burst, priority: p.priority })), { quantum: state.quantum });
        state.timeline = state.result.timeline;
        state.currentStep = 0;
        state._dirty = false;
      }

      const maxTime = state.timeline.length ? Math.max(...state.timeline.map(e => e.end)) : 0;
      const progress = state.playing ? (state.currentStep / state.timeline.length) : 0;

      root.innerHTML =
        '<div class="page-head sim-head">' +
          '<div><a class="link-btn" href="#/sim">' + App.t('sim.back') + '</a>' +
          '<h1>' + App.t('sim.cpu.title') + '</h1></div>' +
        '</div>' +
        '<div class="sim-layout">' +
          '<section class="card sim-controls">' +
            '<div class="sim-control-row">' +
              '<label><span>' + App.t('sim.cpu.algorithm') + '</span>' +
              '<select class="select sim-algo" id="simAlgo" aria-label="' + App.t('sim.cpu.algorithm') + '">' +
                algoOptions.map(o => '<option value="' + o.id + '"' + (o.id === state.algorithm ? ' selected' : '') + '>' + App.esc(o.label) + '</option>').join('') +
              '</select></label>' +
              '<label id="quantumLabel" class="sim-quantum-wrap" style="' + (state.algorithm === 'rr' ? '' : 'display:none') + '">' +
                '<span>' + App.t('sim.cpu.quantum') + '</span>' +
                '<input type="range" class="input sim-quantum" id="simQuantum" min="1" max="10" value="' + state.quantum + '" aria-label="' + App.t('sim.cpu.quantumAria') + '">' +
                '<span class="sim-quantum-value" id="quantumValue">' + state.quantum + '</span>' +
              '</label>' +
            '</div>' +
            '<div class="sim-control-row">' +
              '<button type="button" class="btn primary sim-play" id="simPlay" aria-label="' + (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '">' +
                (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '</button>' +
              '<button type="button" class="btn sim-step" id="simStep" aria-label="' + t('sim.controls.step') + '"' + (state.currentStep >= state.timeline.length ? ' disabled' : '') + '>' + t('sim.controls.step') + '</button>' +
              '<button type="button" class="btn sim-reset" id="simReset" aria-label="' + t('sim.controls.reset') + '">' + t('sim.controls.reset') + '</button>' +
              '<label class="sim-speed-wrap">' +
                '<span>' + t('sim.controls.speed') + '</span>' +
                '<input type="range" class="input sim-speed" id="simSpeed" min="1" max="10" value="' + state.speed + '" aria-label="' + t('sim.controls.speedAria') + '">' +
                '<span class="sim-speed-value">' + state.speed + 'x</span>' +
              '</label>' +
            '</div>' +
            '<p class="small muted sim-shortcuts">' + t('sim.controls.shortcuts') + '</p>' +
          '</section>' +
          '<section class="card sim-process-table">' +
            '<h3>' + t('sim.cpu.processTable') + '</h3>' +
            '<div class="sim-table-wrap">' +
              '<table class="sim-table">' +
                '<thead><tr>' +
                  '<th>' + t('sim.cpu.processName') + '</th>' +
                  '<th>' + t('sim.cpu.processArrival') + '</th>' +
                  '<th>' + t('sim.cpu.processBurst') + '</th>' +
                  '<th>' + t('sim.cpu.processPriority') + '</th>' +
                  '<th></th>' +
                '</tr></thead>' +
                '<tbody>' +
                  state.processes.map((p, i) =>
                    '<tr>' +
                      '<td><input type="text" class="input sim-proc-name" data-idx="' + i + '" value="' + App.esc(p.name) + '" aria-label="' + t('sim.cpu.processName') + '"></td>' +
                      '<td><input type="number" class="input sim-proc-arrival" data-idx="' + i + '" value="' + p.arrival + '" min="0" max="100" aria-label="' + t('sim.cpu.processArrival') + '"></td>' +
                      '<td><input type="number" class="input sim-proc-burst" data-idx="' + i + '" value="' + p.burst + '" min="1" max="100" aria-label="' + t('sim.cpu.processBurst') + '"></td>' +
                      '<td><input type="number" class="input sim-proc-priority" data-idx="' + i + '" value="' + p.priority + '" min="1" max="10" aria-label="' + t('sim.cpu.processPriority') + '"></td>' +
                      '<td><button type="button" class="btn sm bad sim-proc-remove" data-idx="' + i + '" aria-label="' + t('sim.cpu.removeProcess') + '">' + t('sim.cpu.removeProcess') + '</button></td>' +
                    '</tr>'
                  ).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
            '<div class="sim-table-actions">' +
              '<button type="button" class="btn sm" id="simAddProc">' + t('sim.cpu.addProcess') + '</button>' +
              '<button type="button" class="btn sm" id="simLoadSample">' + t('sim.cpu.loadSample') + '</button>' +
            '</div>' +
          '</section>' +
          '<section class="card sim-gantt">' +
            '<h3>' + t('sim.cpu.ganttTitle') + '</h3>' +
            '<div class="sim-gantt-wrap" role="img" aria-label="' + t('sim.cpu.ganttTitle') + '">' +
              renderGanttSVG(state) +
            '</div>' +
            '<div class="sim-progress-bar" role="progressbar" aria-valuenow="' + Math.round(progress * 100) + '" aria-valuemin="0" aria-valuemax="100">' +
              '<i style="width:' + (progress * 100) + '%"></i>' +
            '</div>' +
            '<div class="sim-legend" id="simLegend">' + renderLegend(state) + '</div>' +
          '</section>' +
          '<section class="card sim-metrics">' +
            '<h3>' + t('sim.cpu.metricsTitle') + '</h3>' +
            renderMetricsTable(state) +
            '<p class="sim-ctx"><strong>' + t('sim.cpu.contextSwitches') + ':</strong> ' + state.result.contextSwitches + '</p>' +
          '</section>' +
        '</div>' +
        renderRelated(root, SIMS[0].related);

    // Bind events
    bindCpuEvents(root, state);
  }

  function renderGanttSVG(state) {
    if (!state.timeline.length) {
      return '<div class="sim-gantt-empty">' + App.t('sim.cpu.ganttTitle') + ': ' + App.t('sim.relatedEmpty') + '</div>';
    }

    const maxTime = Math.max(...state.timeline.map(e => e.end));
    const width = Math.max(800, maxTime * 60);
    const rowHeight = 36;
    const labelWidth = 80;
    const headerHeight = 30;
    const totalHeight = headerHeight + state.processes.length * rowHeight + 20;

    // Color map for processes
    const colors = ['#e8650c', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#06b6d4', '#84cc16'];
    const procColors = {};
    state.processes.forEach((p, i) => { procColors[p.name] = colors[i % colors.length]; });

    // Build SVG
    let svg = '<svg class="sim-gantt-svg" viewBox="0 0 ' + width + ' ' + totalHeight + '" preserveAspectRatio="none">';
    // Time axis
    svg += '<g class="sim-gantt-axis">';
    for (let t = 0; t <= maxTime; t++) {
      const x = labelWidth + t * 60;
      svg += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + totalHeight + '" stroke="var(--border)" stroke-width="0.5"/>';
      svg += '<text x="' + x + '" y="' + (headerHeight - 4) + '" font-size="10" fill="var(--muted)" text-anchor="middle" font-family="var(--mono)">' + t + '</text>';
    }
    svg += '</g>';

    // Process rows
    state.processes.forEach((p, i) => {
      const y = headerHeight + i * rowHeight;
      const color = procColors[p.name];
      svg += '<rect x="0" y="' + y + '" width="' + labelWidth + '" height="' + rowHeight + '" fill="var(--surface-2)" rx="4"/>';
      svg += '<text x="' + (labelWidth - 8) + '" y="' + (y + rowHeight / 2 + 4) + '" font-size="12" fill="var(--text)" text-anchor="end" font-family="var(--mono)" font-weight="600">' + App.esc(p.name) + '</text>';

      // Timeline bars for this process
      state.timeline.filter(e => e.pid === p.name).forEach(entry => {
        const x = labelWidth + entry.start * 60;
        const w = (entry.end - entry.start) * 60;
        svg += '<rect class="sim-gantt-bar" x="' + x + '" y="' + (y + 4) + '" width="' + w + '" height="' + (rowHeight - 8) + '" fill="' + color + '" rx="3" opacity="0.9"/>';
        if (w > 30) {
          svg += '<text x="' + (x + w / 2) + '" y="' + (y + rowHeight / 2 + 4) + '" font-size="11" fill="white" text-anchor="middle" font-weight="600" font-family="var(--mono)">' + (entry.end - entry.start) + '</text>';
        }
      });

      // Highlight current step during playback
      if (state.playing && state.currentStep < state.timeline.length) {
        const current = state.timeline[state.currentStep];
        if (current.pid === p.name) {
          const x = labelWidth + current.start * 60;
          const w = (current.end - current.start) * 60;
          svg += '<rect x="' + x + '" y="' + (y + 4) + '" width="' + w + '" height="' + (rowHeight - 8) + '" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4,4" rx="3"/>';
        }
      }
    });

    // Current time marker during playback
    if (state.playing && state.currentStep < state.timeline.length) {
      const current = state.timeline[state.currentStep];
      const x = labelWidth + current.end * 60;
      svg += '<line class="sim-gantt-cursor" x1="' + x + '" y1="0" x2="' + x + '" y2="' + totalHeight + '" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4,4"/>';
      svg += '<text x="' + x + '" y="16" font-size="10" fill="var(--accent)" text-anchor="middle" font-family="var(--mono)" font-weight="600">t=' + current.end + '</text>';
    }

    svg += '</svg>';
    return svg;
  }

  function renderLegend(state) {
    const colors = ['#e8650c', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#06b6d4', '#84cc16'];
    return state.processes.map((p, i) =>
      '<span class="sim-legend-item"><span class="sim-legend-color" style="background:' + colors[i % colors.length] + '"></span>' + App.esc(p.name) + '</span>'
    ).join('');
  }

  function renderMetricsTable(state) {
    const t = App.t.bind(App);
    const metrics = state.result.metrics;
    const avg = state.result.avg;
    const rows = state.processes.map(p => {
      const m = metrics[p.name];
      return '<tr>' +
        '<td>' + App.esc(p.name) + '</td>' +
        '<td>' + (m ? m.waiting.toFixed(2) : '-') + '</td>' +
        '<td>' + (m ? m.turnaround.toFixed(2) : '-') + '</td>' +
        '<td>' + (m ? m.response.toFixed(2) : '-') + '</td>' +
      '</tr>';
    }).join('');
    return '<table class="sim-metrics-table">' +
      '<thead><tr><th>' + t('sim.cpu.processName') + '</th><th>' + t('sim.cpu.waiting') + '</th><th>' + t('sim.cpu.turnaround') + '</th><th>' + t('sim.cpu.response') + '</th></tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td><strong>' + t('sim.cpu.avg') + '</strong></td><td><strong>' + avg.waiting.toFixed(2) + '</strong></td><td><strong>' + avg.turnaround.toFixed(2) + '</strong></td><td><strong>' + avg.response.toFixed(2) + '</strong></td></tr></tfoot>' +
    '</table>';
  }

  function bindCpuEvents(root, state) {
    const t = App.t.bind(App);

    root.querySelector('#simAlgo').addEventListener('change', e => {
      state.algorithm = e.target.value;
      state._dirty = true;
      const quantumWrap = root.querySelector('.sim-quantum-wrap');
      quantumWrap.style.display = state.algorithm === 'rr' ? '' : 'none';
      render();
    });

    root.querySelector('#simQuantum').addEventListener('input', e => {
      state.quantum = parseInt(e.target.value, 10);
      root.querySelector('#quantumValue').textContent = state.quantum;
      state._dirty = true;
      render();
    });

    root.querySelector('#simSpeed').addEventListener('input', e => {
      state.speed = parseInt(e.target.value, 10);
      root.querySelector('.sim-speed-value').textContent = state.speed + 'x';
    });

    root.querySelector('#simPlay').addEventListener('click', () => togglePlay(state, root));
    root.querySelector('#simStep').addEventListener('click', () => step(state, root));
    root.querySelector('#simReset').addEventListener('click', () => reset(state, root));

    root.querySelector('#simAddProc').addEventListener('click', () => {
      const name = 'P' + (state.processes.length + 1);
      state.processes.push({ name, arrival: 0, burst: 1, priority: 1, _id: state.nextId++ });
      state._dirty = true;
      render();
    });

    root.querySelector('#simLoadSample').addEventListener('click', () => {
      state.processes = SimCore.CPU_SAMPLE_PROCESSES.map((p, i) => ({ ...p, _id: i }));
      state.nextId = SimCore.CPU_SAMPLE_PROCESSES.length;
      state._dirty = true;
      render();
    });

    root.querySelectorAll('.sim-proc-remove').forEach(btn => {
      btn.addEventListener('click', e => {
        const idx = parseInt(e.currentTarget.dataset.idx, 10);
        if (state.processes.length > 1) {
          state.processes.splice(idx, 1);
          state._dirty = true;
          render();
        }
      });
    });

    root.querySelectorAll('.sim-proc-name').forEach(input => {
      input.addEventListener('change', e => {
        const idx = parseInt(e.currentTarget.dataset.idx, 10);
        state.processes[idx].name = e.currentTarget.value.trim() || 'P' + (idx + 1);
        state._dirty = true;
        render();
      });
    });

    ['arrival', 'burst', 'priority'].forEach(field => {
      root.querySelectorAll('.sim-proc-' + field).forEach(input => {
        input.addEventListener('change', e => {
          const idx = parseInt(e.currentTarget.dataset.idx, 10);
          const val = parseInt(e.currentTarget.value, 10);
          if (!isNaN(val)) {
            state.processes[idx][field] = Math.max(field === 'burst' ? 1 : 0, val);
            state._dirty = true;
            render();
          }
        });
      });
    });

    // Keyboard shortcuts
    keyCleanup = App.onKey(e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(state, root); }
      else if (e.code === 'ArrowRight') { step(state, root); }
      else if (e.code === 'KeyR') { reset(state, root); }
    });
  }

  function togglePlay(state, root) {
    state.playing = !state.playing;
    const btn = root.querySelector('#simPlay');
    if (btn) btn.textContent = state.playing ? App.t('sim.controls.pause') : App.t('sim.controls.play');
    if (state.playing) startAnimation(state, root);
    else stopAnimation();
  }

  function step(state, root) {
    if (state.currentStep < state.timeline.length) {
      state.currentStep++;
      render();
    }
  }

  function reset(state, root) {
    stopAnimation();
    state.playing = false;
    state.currentStep = 0;
    state._dirty = true;
    render();
  }

  function startAnimation(state, root) {
    stopAnimation();
    const interval = 1000 / state.speed;
    animationTimer = setInterval(() => {
      if (state.currentStep >= state.timeline.length) {
        stopAnimation();
        state.playing = false;
        const btn = root.querySelector('#simPlay');
        if (btn) btn.textContent = App.t('sim.controls.play');
        return;
      }
      state.currentStep++;
      // Re-render just the gantt for performance
      const wrap = root.querySelector('.sim-gantt-wrap');
      const progressBar = root.querySelector('.sim-progress-bar i');
      if (wrap) wrap.innerHTML = renderGanttSVG(state);
      if (progressBar) progressBar.style.width = ((state.currentStep / state.timeline.length) * 100) + '%';
    }, interval);
  }

  function stopAnimation() {
    if (animationTimer) { clearInterval(animationTimer); animationTimer = null; }
    if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
  }

  // Cleanup
  const cleanup = () => {
    stopAnimation();
    if (keyCleanup) { keyCleanup(); keyCleanup = null; }
  };

  return cleanup;
}

// ============================================================
// RACE CONDITION MOUNT
// ============================================================
function mountRace(root) {
  const state = {
    increments: 5,
    mode: 'none',
    seed: 42,
    playing: false,
    speed: 3,
    currentStep: 0,
    result: null,
    steps: [],
  };

  function render() {
    const t = App.t.bind(App);
    const modeOptions = [
      { id: 'none', label: t('sim.race.mode.none') },
      { id: 'synchronized', label: t('sim.race.mode.synchronized') },
      { id: 'atomic', label: t('sim.race.mode.atomic') },
    ];

    if (!state.result || state._dirty) {
      state.result = SimCore.runRace(state.mode, state.increments, { seed: state.seed });
      state.steps = state.result.steps;
      state.currentStep = 0;
      state._dirty = false;
    }

    const progress = state.playing ? (state.currentStep / state.steps.length) : 0;

    root.innerHTML =
      '<div class="page-head sim-head">' +
        '<div><a class="link-btn" href="#/sim">' + App.t('sim.back') + '</a>' +
        '<h1>' + App.t('sim.race.title') + '</h1></div>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<section class="card sim-controls">' +
          '<div class="sim-control-row">' +
            '<label><span>' + t('sim.race.increments') + '</span>' +
            '<input type="range" class="input sim-increments" id="simIncrements" min="1" max="20" value="' + state.increments + '" aria-label="' + t('sim.race.incrementsAria') + '">' +
            '<span class="sim-increments-value" id="incrementsValue">' + state.increments + '</span></label>' +
            '<label><span>' + t('sim.race.mode') + '</span>' +
            '<select class="select sim-mode" id="simMode" aria-label="' + t('sim.race.mode') + '">' +
              modeOptions.map(o => '<option value="' + o.id + '"' + (o.id === state.mode ? ' selected' : '') + '>' + App.esc(o.label) + '</option>').join('') +
            '</select></label>' +
          '</div>' +
          '<div class="sim-control-row">' +
            '<label id="seedLabel" class="sim-seed-wrap" style="' + (state.mode === 'none' || state.mode === 'atomic' ? '' : 'display:none') + '">' +
              '<span>' + t('sim.race.seed') + '</span>' +
              '<input type="number" class="input sim-seed" id="simSeed" min="0" max="999999" value="' + state.seed + '" aria-label="' + t('sim.race.seedAria') + '">' +
            '</label>' +
            '<button type="button" class="btn primary sim-play" id="simPlay" aria-label="' + (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '">' +
              (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '</button>' +
            '<button type="button" class="btn sim-step" id="simStep" aria-label="' + t('sim.controls.step') + '"' + (state.currentStep >= state.steps.length ? ' disabled' : '') + '>' + t('sim.controls.step') + '</button>' +
            '<button type="button" class="btn sim-reset" id="simReset" aria-label="' + t('sim.controls.reset') + '">' + t('sim.controls.reset') + '</button>' +
            '<label class="sim-speed-wrap">' +
              '<span>' + t('sim.controls.speed') + '</span>' +
              '<input type="range" class="input sim-speed" id="simSpeed" min="1" max="10" value="' + state.speed + '" aria-label="' + t('sim.controls.speedAria') + '">' +
              '<span class="sim-speed-value">' + state.speed + 'x</span>' +
            '</label>' +
          '</div>' +
          '<p class="small muted sim-shortcuts">' + t('sim.controls.shortcuts') + '</p>' +
        '</section>' +
        '<section class="card sim-race-steps">' +
          '<h3>' + t('sim.race.stepTitle') + '</h3>' +
          '<div class="sim-steps-table-wrap">' +
            renderStepsTable(state) +
          '</div>' +
          '<div class="sim-progress-bar" role="progressbar" aria-valuenow="' + Math.round(progress * 100) + '" aria-valuemin="0" aria-valuemax="100">' +
            '<i style="width:' + (progress * 100) + '%"></i>' +
          '</div>' +
          '<div class="sim-race-result">' +
            '<strong>' + t('sim.race.finalValue') + ':</strong> ' + state.result.finalValue +
            ' | <strong>' + t('sim.race.expectedValue') + ':</strong> ' + state.result.expectedValue +
            ' | ' + (state.result.lostUpdate ?
              '<span class="bad">' + t('sim.race.lostUpdate') + '</span>' :
              '<span class="ok">' + t('sim.race.noLostUpdate') + '</span>') +
          '</div>' +
        '</section>' +
      '</div>' +
      renderRelated(root, SIMS[1].related);

    bindRaceEvents(root, state);
  }

  function renderStepsTable(state) {
    const t = App.t.bind(App);
    if (!state.steps.length) return '<p class="muted">' + t('sim.relatedEmpty') + '</p>';

    const rows = state.steps.map((s, i) => {
      const isCurrent = state.playing && i === state.currentStep;
      const actionCls = s.action === 'STORE' ? 'store' : s.action === 'LOAD' ? 'load' : s.action === 'ADD' ? 'add' : s.action === 'BLOCKED' ? 'blocked' : s.action === 'CAS_SUCCESS' ? 'cas-ok' : 'cas-retry';
      return '<tr class="' + (isCurrent ? 'sim-step-current' : '') + '">' +
        '<td>' + (s.thread === 0 ? 'T1' : 'T2') + '</td>' +
        '<td><span class="sim-action ' + actionCls + '">' + App.esc(s.action) + '</span></td>' +
        '<td class="sim-value">' + s.value + '</td>' +
        '<td class="sim-expected">' + s.expected + '</td>' +
        '<td class="sim-note">' + App.esc(s.note || '') + '</td>' +
      '</tr>';
    }).join('');

    return '<table class="sim-steps-table">' +
      '<thead><tr><th>' + t('sim.race.thread') + '</th><th>' + t('sim.race.action') + '</th><th>' + t('sim.race.value') + '</th><th>' + t('sim.race.expected') + '</th><th>' + t('sim.race.note') + '</th></tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
    '</table>';
  }

  function bindRaceEvents(root, state) {
    const t = App.t.bind(App);

    root.querySelector('#simIncrements').addEventListener('input', e => {
      state.increments = parseInt(e.target.value, 10);
      root.querySelector('#incrementsValue').textContent = state.increments;
      state._dirty = true;
      render();
    });

    root.querySelector('#simMode').addEventListener('change', e => {
      state.mode = e.target.value;
      root.querySelector('#seedLabel').style.display = (state.mode === 'none' || state.mode === 'atomic') ? '' : 'none';
      state._dirty = true;
      render();
    });

    root.querySelector('#simSeed').addEventListener('change', e => {
      state.seed = parseInt(e.target.value, 10) || 0;
      state._dirty = true;
      render();
    });

    root.querySelector('#simSpeed').addEventListener('input', e => {
      state.speed = parseInt(e.target.value, 10);
      root.querySelector('.sim-speed-value').textContent = state.speed + 'x';
    });

    root.querySelector('#simPlay').addEventListener('click', () => togglePlay(state, root));
    root.querySelector('#simStep').addEventListener('click', () => step(state, root));
    root.querySelector('#simReset').addEventListener('click', () => reset(state, root));

    keyCleanup = App.onKey(e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(state, root); }
      else if (e.code === 'ArrowRight') { step(state, root); }
      else if (e.code === 'KeyR') { reset(state, root); }
    });
  }

  function togglePlay(state, root) {
    state.playing = !state.playing;
    const btn = root.querySelector('#simPlay');
    if (btn) btn.textContent = state.playing ? App.t('sim.controls.pause') : App.t('sim.controls.play');
    if (state.playing) startAnimation(state, root);
    else stopAnimation();
  }

  function step(state, root) {
    if (state.currentStep < state.steps.length) {
      state.currentStep++;
      render();
    }
  }

  function reset(state, root) {
    stopAnimation();
    state.playing = false;
    state.currentStep = 0;
    state._dirty = true;
    render();
  }

  function startAnimation(state, root) {
    stopAnimation();
    const interval = 1000 / state.speed;
    animationTimer = setInterval(() => {
      if (state.currentStep >= state.steps.length) {
        stopAnimation();
        state.playing = false;
        const btn = root.querySelector('#simPlay');
        if (btn) btn.textContent = App.t('sim.controls.play');
        return;
      }
      state.currentStep++;
      const wrap = root.querySelector('.sim-steps-table-wrap');
      const progressBar = root.querySelector('.sim-progress-bar i');
      if (wrap) wrap.innerHTML = renderStepsTable(state);
      if (progressBar) progressBar.style.width = ((state.currentStep / state.steps.length) * 100) + '%';
    }, interval);
  }

  function stopAnimation() {
    if (animationTimer) { clearInterval(animationTimer); animationTimer = null; }
    if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
  }

  const cleanup = () => {
    stopAnimation();
    if (keyCleanup) { keyCleanup(); keyCleanup = null; }
  };

  return cleanup;
}

// ============================================================
// VIEW REGISTRATION
// ============================================================
App.registerView('sim', {
  title: 'Mô phỏng OS',
  render(root, params) {
    const simId = params[0];
    if (!simId) {
      renderList(root);
      return () => {};
    }

    const sim = SIMS.find(s => s.id === simId);
    if (!sim) {
      root.innerHTML = '<div class="empty"><h2>' + App.t('sim.notFoundTitle') + '</h2><p>' + App.t('sim.notFoundHint', {id: App.esc(simId)}) + '</p><p><a class="btn" href="#/sim">' + App.t('sim.back') + '</a></p></div>';
      return () => {};
    }

    root.innerHTML = '<div class="sim-mount" id="simMount"></div>';
    const mountEl = root.querySelector('#simMount');
    const cleanup = sim.mount(mountEl);
    return cleanup;
  },
});
})();