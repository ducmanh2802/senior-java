/* Diagrams drawn as inline SVG from text: ~~~seq (sequence, below) and ~~~flow (architecture / flowchart,
 * see parseFlow further down and docs/DIAGRAMS.md). Sequence diagrams are shared by App.md (~~~seq blocks), the projects view
 * (business.diagrams) and scripts/validate.js. Colours come from CSS classes (.sq-*) in css/base.css, so
 * light/dark mode just work. Classic script (no modules): exposes window.Diagram; module.exports in Node.
 *
 * ~~~seq text syntax (one statement per line):
 *   title: Chuyển tiền nội bộ            optional
 *   actors: App | Wallet API | DB         optional; otherwise actors appear in order of first use
 *   App -> Wallet API: POST /transfers    request (solid arrow)
 *   Wallet API --> App: 201 Created       reply (dashed arrow)
 *   DB -> DB: kiểm tra số dư              self call
 *   note Wallet API..DB: BEGIN … COMMIT   note spanning actors (or "note DB: …" for one actor)
 */
(function (root) {
  'use strict';
  const escX = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // text → {title, actors[], steps[]}; throws Error with a readable message on bad lines
  function parseSeq(text) {
    const d = { title: '', actors: [], steps: [] };
    const idx = name => {
      name = name.trim();
      if (!name) throw new Error('thiếu tên actor');
      let i = d.actors.indexOf(name);
      if (i < 0) { d.actors.push(name); i = d.actors.length - 1; }
      return i;
    };
    String(text).replace(/\r/g, '').split('\n').forEach((raw, n) => {
      const l = raw.trim();
      if (!l || l.startsWith('#')) return;
      let m;
      if ((m = l.match(/^title:\s*(.+)$/i))) d.title = m[1].trim();
      else if ((m = l.match(/^actors:\s*(.+)$/i))) m[1].split('|').forEach(idx);
      else if ((m = l.match(/^note\s+([^:]+?)(?:\.\.([^:]+?))?\s*:\s*(.+)$/i))) {
        const a = idx(m[1]), b = m[2] ? idx(m[2]) : a;
        d.steps.push({ note: m[3].trim(), over: [a, b] });
      } else if ((m = l.match(/^(.+?)\s*(-->|->)\s*(.+?)\s*:\s*(.+)$/))) {
        d.steps.push({ from: idx(m[1]), to: idx(m[3]), text: m[4].trim(), reply: m[2] === '-->' });
      } else throw new Error('dòng ' + (n + 1) + ' không hiểu được: "' + l.slice(0, 40) + '" (dùng A -> B: text, A --> B: text, note A..B: text)');
    });
    if (d.actors.length < 2 || d.actors.length > 6) throw new Error('cần 2–6 actors (đang có ' + d.actors.length + ')');
    if (d.steps.length < 2) throw new Error('cần ít nhất 2 bước');
    return d;
  }

  function wrap(text, max) {
    const lines = []; let cur = '';
    String(text).split(/\s+/).forEach(w => {
      if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  let uid = 0;
  // {title, actors[], steps[]} → '<svg …>'; step numbers are prefixed to messages
  function seqSvg(d) {
    const id = 'sqa' + (++uid);   // unique marker id: markers inside a hidden SVG would not render elsewhere
    const n = d.actors.length, COL = 180, HEAD = 46, W = n * COL;
    const cx = i => COL / 2 + i * COL;
    let y = HEAD + 26, body = '', num = 0;
    d.steps.forEach((s, k) => {
      const g = (label, inner) => '<g class="sq-step" data-i="' + k + '" data-label="' + escX(label) + '">' + inner + '</g>';
      if (s.note != null) {
        const over = (s.over && s.over.length ? s.over : [0]).map(Number);
        const a = Math.min(...over), b = Math.max(...over);
        const x1 = cx(a) - COL / 2 + 12, x2 = cx(b) + COL / 2 - 12;
        const lines = wrap(s.note, Math.max(18, Math.floor((x2 - x1) / 7)));
        const h = lines.length * 16 + 12;
        body += g('📝 ' + s.note, '<rect class="sq-note" x="' + x1 + '" y="' + y + '" width="' + (x2 - x1) + '" height="' + h + '" rx="6"/>' +
          lines.map((l, i) => '<text class="sq-note-t" x="' + (x1 + x2) / 2 + '" y="' + (y + 20 + i * 16) + '" text-anchor="middle">' + escX(l) + '</text>').join(''));
        y += h + 16; return;
      }
      num++;
      const f = Number(s.from), t = Number(s.to), x1 = cx(f), x2 = cx(t), label = num + '. ' + s.text;
      if (f === t) {
        const lines = wrap(label, 24);
        const top = y + (lines.length - 1) * 15 + 6;
        body += g(d.actors[f] + ': ' + s.text, lines.map((l, i) => '<text class="sq-label" x="' + (x1 + 8) + '" y="' + (y + i * 15) + '">' + escX(l) + '</text>').join('') + '<path class="sq-line" d="M' + x1 + ' ' + top + ' h34 v18 h-34" marker-end="url(#' + id + ')"/>');
        y = top + 36; return;
      }
      const lines = wrap(label, Math.max(16, Math.floor(Math.abs(x2 - x1) / 7)));
      const ly = y + (lines.length - 1) * 15 + 8;
      body += g(d.actors[f] + ' → ' + d.actors[t] + ': ' + s.text, lines.map((l, i) => '<text class="sq-label" x="' + (x1 + x2) / 2 + '" y="' + (y + i * 15) + '" text-anchor="middle">' + escX(l) + '</text>').join('') + '<line class="sq-line' + (s.reply ? ' sq-reply' : '') + '" x1="' + x1 + '" y1="' + ly + '" x2="' + (x2 + (x2 > x1 ? -4 : 4)) + '" y2="' + ly + '" marker-end="url(#' + id + ')"/>');
      y = ly + 30;
    });
    const H = y + 6;
    const heads = d.actors.map((a, i) => {
      const lines = wrap(a, 20).slice(0, 2);
      return '<line class="sq-life" x1="' + cx(i) + '" y1="' + HEAD + '" x2="' + cx(i) + '" y2="' + H + '"/>' +
        '<rect class="sq-actor" x="' + (cx(i) - COL / 2 + 14) + '" y="4" width="' + (COL - 28) + '" height="' + (HEAD - 8) + '" rx="8"/>' +
        lines.map((l, k) => '<text class="sq-actor-t" x="' + cx(i) + '" y="' + ((lines.length === 1 ? 30 : 22) + k * 15) + '" text-anchor="middle">' + escX(l) + '</text>').join('');
    }).join('');
    return '<svg class="sq" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + escX(d.title || d.actors.join(', ')) + '">' +
      '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="sq-head"/></marker></defs>' +
      heads + body + '</svg>';
  }

  // <figure> with ◀ ▶ controls that walk through the steps (captionHtml must already be safe HTML)
  function seqFigure(d, captionHtml) {
    const cap = captionHtml != null ? captionHtml : (d.title ? escX(d.title) : '');
    return '<figure class="diagram" data-at="-1">' + (cap ? '<figcaption>' + cap + '</figcaption>' : '') +
      '<div class="diagram-ctl"><button type="button" class="btn sm" data-sq="prev" aria-label="Bước trước">◀</button>' +
      '<button type="button" class="btn sm" data-sq="next" aria-label="Bước tiếp">▶ Đi từng bước</button>' +
      '<button type="button" class="btn sm" data-sq="all">Xem hết</button><span class="diagram-now" aria-live="polite"></span></div>' +
      '<div class="diagram-scroll">' + seqSvg(d) + '</div></figure>';
  }
  // one delegated listener for every diagram on the page (classic script, loaded once)
  function onStepClick(e) {
    const b = e.target.closest && e.target.closest('[data-sq]');
    if (!b) return;
    const fig = b.closest('.diagram');
    if (!fig) return;
    const steps = fig.querySelectorAll('.sq-step'), n = steps.length;
    if (!n) return;
    let at = Number(fig.dataset.at);
    if (isNaN(at)) at = -1;
    if (b.dataset.sq === 'next') at = at < 0 ? 0 : Math.min(at + 1, n - 1);
    else if (b.dataset.sq === 'prev') at = at < 0 ? n - 1 : Math.max(at - 1, 0);
    else at = -1;
    fig.dataset.at = at;
    steps.forEach((g, i) => { g.classList.toggle('sq-dim', at >= 0 && i > at); g.classList.toggle('sq-cur', i === at); });
    const nextBtn = fig.querySelector('[data-sq="next"]'), now = fig.querySelector('.diagram-now');
    if (nextBtn) nextBtn.textContent = at < 0 ? '▶ Đi từng bước' : '▶';
    if (now) now.textContent = at < 0 ? '' : 'Bước ' + (at + 1) + '/' + n + ': ' + steps[at].getAttribute('data-label');
    if (at >= 0) follow(fig, steps[at]);
  }
  // wide diagrams scroll sideways (phones): keep the current step inside the visible part of the scroller
  function follow(fig, step) {
    const sc = fig.querySelector('.diagram-scroll');
    if (!sc || sc.scrollWidth <= sc.clientWidth || !step.getBoundingClientRect) return;
    const r = step.getBoundingClientRect(), s = sc.getBoundingClientRect();
    if (r.left >= s.left && r.right <= s.right) return;
    const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    sc.scrollBy({ left: (r.left + r.right - s.left - s.right) / 2, behavior: reduce ? 'auto' : 'smooth' });
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', onStepClick);

  // figure HTML for a ~~~seq block; a bad block shows its error instead of breaking the page
  function seqBlock(text) {
    try {
      return seqFigure(parseSeq(text));
    } catch (e) {
      return '<pre class="code" data-lang="seq"><code>' + escX(text) + '\n\n⚠ ' + escX(e.message) + '</code></pre>';
    }
  }

  /* ---------------------------------------------------------------------------------------------------
   * ~~~flow: architecture / flowchart / data-flow diagrams (layered layout, drawn as inline SVG).
   * Syntax (one statement per line, # = comment):
   *   title: Luồng put() của HashMap          optional (shown as figcaption)
   *   dir: TB                                  optional: TB (top → bottom, default) or LR (left → right)
   *   api[Order API]                           box          (id = letters/digits/_ ; label ≤ 40 chars)
   *   user((Người dùng))                       circle/actor
   *   db[(PostgreSQL)]                         database cylinder
   *   ok{Bucket trống?}                        decision diamond
   *   group VPC: api, db                       dashed container around existing/later nodes
   *   user -> api: HTTPS                       solid arrow with optional label (≤ 40 chars)
   *   api --> kafka: event                     dashed arrow (async)
   *   api <-> cache                            two-way arrow  (<--> = dashed two-way)
   *   user -> api -> db                        chain (no label allowed on a chain)
   * Nodes may be declared inline in edges: lb[ALB] -> api[Order API].
   * --------------------------------------------------------------------------------------------------- */
  const FLOW_MAX_NODES = 16, FLOW_MAX_LABEL = 40, FLOW_MAX_GROUPS = 4, FLOW_MAX_EDGES = 32;

  function parseFlow(text) {
    const d = { title: '', dir: 'TB', nodes: [], edges: [], groups: [] };
    const byId = {};
    const node = (id, shape, label, n) => {
      let nd = byId[id];
      if (!nd) { nd = byId[id] = { id, label: id, shape: 'box', declared: false }; d.nodes.push(nd); }
      if (label != null) {
        if (label.length > FLOW_MAX_LABEL) throw new Error('dòng ' + n + ': nhãn "' + label.slice(0, 30) + '…" dài ' + label.length + ' ký tự (tối đa ' + FLOW_MAX_LABEL + ')');
        if (nd.declared && (nd.label !== label || nd.shape !== shape)) throw new Error('dòng ' + n + ': node "' + id + '" đã khai báo khác ("' + nd.label + '")');
        nd.label = label; nd.shape = shape; nd.declared = true;
      }
      return d.nodes.indexOf(nd);
    };
    const SHAPES = [['((', '))', 'circle'], ['[(', ')]', 'db'], ['[', ']', 'box'], ['{', '}', 'dec']];
    String(text).replace(/\r/g, '').split('\n').forEach((raw, k) => {
      const n = k + 1, l = raw.trim();
      if (!l || l.startsWith('#')) return;
      let m;
      if ((m = l.match(/^title:\s*(.+)$/i))) { d.title = m[1].trim(); return; }
      if ((m = l.match(/^dir:\s*(\w+)\s*$/i))) {
        const v = m[1].toUpperCase();
        if (v !== 'TB' && v !== 'LR') throw new Error('dòng ' + n + ': dir chỉ nhận TB hoặc LR');
        d.dir = v; return;
      }
      if ((m = l.match(/^group\s+([^:>]+?)\s*:\s*(.+)$/i))) {
        const ids = m[2].split(',').map(s => s.trim()).filter(Boolean);
        ids.forEach(id => { if (!/^[A-Za-z_]\w*$/.test(id)) throw new Error('dòng ' + n + ': id "' + id + '" trong group không hợp lệ'); });
        if (!ids.length) throw new Error('dòng ' + n + ': group cần ít nhất 1 node');
        d.groups.push({ name: m[1].trim(), ids, line: n });
        return;
      }
      // statement: ref (arrow ref)* (: label)?
      let i = 0;
      const ws = () => { while (i < l.length && /\s/.test(l[i])) i++; };
      const ref = () => {
        ws();
        const mm = l.slice(i).match(/^[A-Za-z_]\w*/);
        if (!mm) throw new Error('dòng ' + n + ' không hiểu được: "' + l.slice(0, 40) + '" (cần id node, ví dụ api[Order API] -> db[(MySQL)]: SQL)');
        i += mm[0].length;
        let shape = 'box', label = null;
        for (const [open, close, sh] of SHAPES) {
          // "[(" is a database only when the label really ends with ")]": "[(n - 1) & hash]" stays a box
          if (sh === 'db' && l.startsWith(open, i) && l.indexOf(')]', i) + 1 !== l.indexOf(']', i)) continue;
          if (l.startsWith(open, i)) {
            const end = l.indexOf(close, i + open.length);
            if (end < 0) throw new Error('dòng ' + n + ': thiếu "' + close + '" để đóng nhãn của "' + mm[0] + '"');
            label = l.slice(i + open.length, end).trim(); shape = sh; i = end + close.length;
            if (!label) throw new Error('dòng ' + n + ': nhãn của "' + mm[0] + '" rỗng');
            break;
          }
        }
        return node(mm[0], shape, label, n);
      };
      const refs = [ref()], ops = [];
      let label = null;
      for (;;) {
        ws();
        if (i >= l.length) break;
        if (l[i] === ':') { label = l.slice(i + 1).trim(); break; }
        const am = l.slice(i).match(/^(<-->|<->|-->|->)/);
        if (!am) throw new Error('dòng ' + n + ' không hiểu được gần "' + l.slice(i, i + 20) + '" (mũi tên hợp lệ: ->, -->, <->, <-->)');
        i += am[0].length; ops.push(am[0]); refs.push(ref());
      }
      if (!ops.length) { if (label != null) throw new Error('dòng ' + n + ': khai báo node không có ": nhãn" (dùng id[Nhãn])'); return; }
      if (label != null && ops.length > 1) throw new Error('dòng ' + n + ': chuỗi nhiều mũi tên không được gắn nhãn, hãy tách thành từng dòng a -> b: nhãn');
      if (label != null && !label) throw new Error('dòng ' + n + ': nhãn mũi tên rỗng sau dấu ":"');
      if (label && label.length > FLOW_MAX_LABEL) throw new Error('dòng ' + n + ': nhãn mũi tên dài ' + label.length + ' ký tự (tối đa ' + FLOW_MAX_LABEL + ')');
      ops.forEach((op, j) => {
        if (refs[j] === refs[j + 1]) throw new Error('dòng ' + n + ': không hỗ trợ mũi tên tự trỏ về chính node "' + d.nodes[refs[j]].id + '"');
        d.edges.push({ from: refs[j], to: refs[j + 1], dashed: op.includes('--'), both: op.startsWith('<'), label: label || '' });
      });
    });
    const seen = {};
    d.groups.forEach(g => {
      g.members = g.ids.map(id => {
        if (!byId[id]) throw new Error('dòng ' + g.line + ': group "' + g.name + '" chứa node "' + id + '" chưa được khai báo');
        if (seen[id]) throw new Error('dòng ' + g.line + ': node "' + id + '" đã thuộc group "' + seen[id] + '" (mỗi node tối đa 1 group)');
        seen[id] = g.name;
        return d.nodes.indexOf(byId[id]);
      });
      delete g.ids; delete g.line;
    });
    d.nodes.forEach(nd => { delete nd.declared; });
    if (d.nodes.length < 2 || d.nodes.length > FLOW_MAX_NODES) throw new Error('cần 2–' + FLOW_MAX_NODES + ' node (đang có ' + d.nodes.length + ')');
    if (!d.edges.length) throw new Error('cần ít nhất 1 mũi tên');
    if (d.edges.length > FLOW_MAX_EDGES) throw new Error('tối đa ' + FLOW_MAX_EDGES + ' mũi tên (đang có ' + d.edges.length + ')');
    if (d.groups.length > FLOW_MAX_GROUPS) throw new Error('tối đa ' + FLOW_MAX_GROUPS + ' group');
    return d;
  }

  // word wrap that also hard-splits words longer than max; at most maxLines lines (last one gets "…")
  function fitLines(text, max, maxLines) {
    const words = [];
    String(text).split(/\s+/).filter(Boolean).forEach(w => { while (w.length > max) { words.push(w.slice(0, max)); w = w.slice(max); } if (w) words.push(w); });
    const lines = wrap(words.join(' '), max);
    if (lines.length > maxLines) {
      lines.length = maxLines;
      const last = lines[maxLines - 1];
      lines[maxLines - 1] = (last.length >= max ? last.slice(0, max - 1) : last) + '…';
    }
    return lines;
  }

  // {nodes, edges, groups, dir} → '<svg …>'
  function flowSvg(d) {
    const id = 'fla' + (++uid);
    const N = d.nodes.length, LR = d.dir === 'LR', CH = 7;   // CH ≈ px per character at 13px
    const groupOf = new Array(N).fill(-1);
    (d.groups || []).forEach((g, gi) => g.members.forEach(v => { groupOf[v] = gi; }));
    const hasGroups = (d.groups || []).length > 0;

    // ---- node sizes: one width per diagram, so ranks line up ----
    const lines = d.nodes.map(nd => fitLines(nd.label, nd.shape === 'dec' ? 16 : 20, 2));
    const longest = Math.max(...d.nodes.map((nd, i) => nd.shape === 'dec' ? 0 : Math.max(...lines[i].map(s => s.length))));
    const W = Math.max(96, Math.min(164, longest * CH + 26)), H = 50;
    const ext = d.nodes.map(nd => nd.shape === 'dec' ? { hw: W / 2 + 12, hh: H / 2 + 9 } : { hw: W / 2, hh: H / 2 });
    const maxHW = Math.max(...ext.map(e => e.hw)), maxHH = Math.max(...ext.map(e => e.hh));

    // ---- 1. ranks: DFS marks back edges (cycles), longest path over the rest ----
    const out = d.nodes.map(() => []);
    d.edges.forEach((e, k) => out[e.from].push(k));
    const back = new Array(d.edges.length).fill(false), state = new Array(N).fill(0);
    const dfs = u => { state[u] = 1; out[u].forEach(k => { const v = d.edges[k].to; if (state[v] === 1) back[k] = true; else if (!state[v]) dfs(v); }); state[u] = 2; };
    for (let v = 0; v < N; v++) if (!state[v]) dfs(v);
    const fwd = d.edges.filter((e, k) => !back[k]);
    const rank = new Array(N).fill(0);
    for (let it = 0; it < N; it++) fwd.forEach(e => { if (rank[e.to] < rank[e.from] + 1) rank[e.to] = rank[e.from] + 1; });
    // pull pure sources next to their first consumer (a config DB feeding the last step should not sit at rank 0)
    for (let v = 0; v < N; v++) {
      if (fwd.some(e => e.to === v)) continue;
      const succ = fwd.filter(e => e.from === v).map(e => rank[e.to]);
      if (succ.length) rank[v] = Math.max(rank[v], Math.min(...succ) - 1);
    }
    const R = Math.max(...rank) + 1;
    // an edge that skips ranks gets one invisible "dummy" vertex per skipped rank: dummies are ordered and placed
    // like nodes, so long edges bend around boxes instead of cutting through them
    let V = N;
    const chains = d.edges.map((e, k) => {
      if (back[k]) return null;
      const c = [e.from];
      for (let r = rank[e.from] + 1; r < rank[e.to]; r++) { rank.push(r); groupOf.push(-1); c.push(V++); }
      c.push(e.to);
      return c;
    });
    const preds = [], succs = [], segs = [];
    for (let v = 0; v < V; v++) { preds.push([]); succs.push([]); }
    chains.forEach(c => { if (c) for (let i = 1; i < c.length; i++) { preds[c[i]].push(c[i - 1]); succs[c[i - 1]].push(c[i]); segs.push([c[i - 1], c[i]]); } });

    // ---- 2. order inside ranks: first appearance, then barycenter sweeps; group members stay adjacent ----
    let layers = [];
    for (let r = 0; r < R; r++) layers.push([]);
    for (let v = 0; v < V; v++) layers[rank[v]].push(v);
    const sortLayer = (layer, key) => {
      const gk = {};
      layer.forEach(v => { const g = groupOf[v]; if (g >= 0) (gk[g] = gk[g] || []).push(key[v]); });
      Object.keys(gk).forEach(g => { gk[g] = gk[g].reduce((a, b) => a + b, 0) / gk[g].length; });
      const sk = v => groupOf[v] >= 0 ? gk[groupOf[v]] : key[v];
      layer.sort((a, b) => sk(a) - sk(b) || groupOf[a] - groupOf[b] || key[a] - key[b] || a - b);
    };
    const idx = new Array(V);
    const reindex = () => layers.forEach(L => L.forEach((v, i) => { idx[v] = i; }));
    layers.forEach(L => sortLayer(L, L.reduce((o, v) => { o[v] = v; return o; }, {})));
    reindex();
    const crossings = () => {
      let c = 0;
      for (let a = 0; a < segs.length; a++) for (let b = a + 1; b < segs.length; b++) {
        const e = segs[a], g = segs[b];
        if (rank[e[0]] !== rank[g[0]]) continue;
        if ((idx[e[0]] - idx[g[0]]) * (idx[e[1]] - idx[g[1]]) < 0) c++;
      }
      return c;
    };
    let best = layers.map(L => L.slice()), bestC = crossings();
    for (let it = 0; it < 8 && bestC > 0; it++) {
      const down = it % 2 === 0;
      for (let s = 0; s < R - 1; s++) {
        const r = down ? s + 1 : R - 2 - s, nb = down ? preds : succs, key = {};
        layers[r].forEach(v => { const ns = nb[v]; key[v] = ns.length ? ns.reduce((a, u) => a + idx[u], 0) / ns.length : idx[v]; });
        sortLayer(layers[r], key);
        layers[r].forEach((v, i) => { idx[v] = i; });
      }
      const c = crossings();
      if (c < bestC) { bestC = c; best = layers.map(L => L.slice()); }
    }
    layers = best; reindex();

    // ---- 3. coordinates: cross axis = barycenter placement with minimum spacing, rank axis = fixed columns ----
    const crossGap = hasGroups ? 44 : 26;
    const half = v => v >= N ? 4 : (LR ? ext[v].hh : ext[v].hw);
    const md = (u, v) => half(u) + half(v) + (u >= N || v >= N ? 14 : crossGap);   // minimum centre distance
    const cross = new Array(V).fill(0);
    layers.forEach(L => {
      L.forEach((v, i) => { cross[v] = i ? cross[L[i - 1]] + md(L[i - 1], v) : 0; });
      const mid = L.length ? (cross[L[0]] + cross[L[L.length - 1]]) / 2 : 0;
      L.forEach(v => { cross[v] -= mid; });
    });
    // two greedy sweeps (push right / push left) both keep the minimum spacing, so does their average
    const place = (L, des) => {
      const n = L.length; if (!n) return;
      const a = des.slice(), b = des.slice();
      for (let i = 1; i < n; i++) a[i] = Math.max(des[i], a[i - 1] + md(L[i - 1], L[i]));
      for (let i = n - 2; i >= 0; i--) b[i] = Math.min(des[i], b[i + 1] - md(L[i], L[i + 1]));
      L.forEach((v, i) => { cross[v] = (a[i] + b[i]) / 2; });
    };
    const pass = (r, nb) => place(layers[r], layers[r].map(v => nb[v].length ? nb[v].reduce((s, u) => s + cross[u], 0) / nb[v].length : cross[v]));
    for (let r = 1; r < R; r++) pass(r, preds);
    for (let r = R - 2; r >= 0; r--) pass(r, succs);
    for (let r = 1; r < R; r++) pass(r, preds);

    const pills = d.edges.map(e => {
      if (!e.label) return null;
      const ls = fitLines(e.label, 22, 2);
      return { lines: ls, w: Math.max(...ls.map(s => s.length)) * 6.3 + 14, h: ls.length * 14 + 8 };
    });
    const maxPW = Math.max(0, ...pills.map(p => p ? p.w : 0)), maxPH = Math.max(0, ...pills.map(p => p ? p.h : 0));
    const gap = LR ? Math.max(hasGroups ? 64 : 56, Math.min(190, maxPW + 28)) : Math.max(hasGroups ? 72 : 48, maxPH ? maxPH + 30 : 0);
    const step = LR ? 2 * maxHW + gap : 2 * maxHH + gap;
    const pos = [];
    for (let v = 0; v < V; v++) pos.push(LR ? { x: rank[v] * step, y: cross[v] } : { x: cross[v], y: rank[v] * step });

    // ---- 4. draw ----
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const box = (x1, y1, x2, y2) => { minX = Math.min(minX, x1); minY = Math.min(minY, y1); maxX = Math.max(maxX, x2); maxY = Math.max(maxY, y2); };
    const f = x => Math.round(x * 10) / 10;
    for (let v = 0; v < N; v++) box(pos[v].x - ext[v].hw, pos[v].y - ext[v].hh, pos[v].x + ext[v].hw, pos[v].y + ext[v].hh);
    const nodeMaxX = maxX, nodeMaxY = maxY;

    let groups = '';
    (d.groups || []).forEach(g => {
      const xs = g.members.map(v => [pos[v].x - ext[v].hw, pos[v].x + ext[v].hw]), ys = g.members.map(v => [pos[v].y - ext[v].hh, pos[v].y + ext[v].hh]);
      const x1 = Math.min(...xs.map(a => a[0])) - 12, x2 = Math.max(...xs.map(a => a[1])) + 12;
      const y1 = Math.min(...ys.map(a => a[0])) - 24, y2 = Math.max(...ys.map(a => a[1])) + 12;
      box(x1, y1, x2, y2);
      groups += '<rect class="fl-group" x="' + f(x1) + '" y="' + f(y1) + '" width="' + f(x2 - x1) + '" height="' + f(y2 - y1) + '" rx="10"/>' +
        '<text class="fl-group-t" x="' + f(x1 + 10) + '" y="' + f(y1 + 16) + '">' + escX(fitLines(g.name, 40, 1)[0]) + '</text>';
    });

    let edges = '', labels = '', nBack = 0;
    d.edges.forEach((e, k) => {
      const s = pos[e.from], t = pos[e.to], es = ext[e.from], et = ext[e.to];
      let p0, c1, c2, p3, segsK = null;
      if (chains[k]) {
        // forward edge: start at the source's outgoing side, pass through its dummies, end at the target's side;
        // each hop is a cubic curve whose tangents follow the rank axis, so the joins at dummies are smooth
        const pts = [LR ? [s.x + es.hw + (e.both ? 3 : 0), s.y] : [s.x, s.y + es.hh + (e.both ? 3 : 0)]];
        chains[k].slice(1, -1).forEach(v => pts.push([pos[v].x, pos[v].y]));
        pts.push(LR ? [t.x - et.hw - 3, t.y] : [t.x, t.y - et.hh - 3]);
        segsK = [];
        for (let i = 1; i < pts.length; i++) {
          const A = pts[i - 1], B = pts[i];
          if (LR) { const dx = (B[0] - A[0]) / 2; segsK.push([A, [A[0] + dx, A[1]], [B[0] - dx, B[1]], B]); }
          else { const dy = (B[1] - A[1]) / 2; segsK.push([A, [A[0], A[1] + dy], [B[0], B[1] - dy], B]); }
        }
        [p0, c1, c2, p3] = segsK[Math.floor((segsK.length - 1) / 2)];   // the label sits on the middle hop
      } else {   // back edge (cycle) or same rank: arc around the outside of the drawing
        // the curve's midpoint lies at 1/4 start + 3/4 control line: push the control line out far enough
        // that a label pill centred on that midpoint clears every node
        const depth = 30 + 18 * nBack++, pl = pills[k];
        if (LR) {
          p0 = [s.x, s.y + es.hh + (e.both ? 3 : 0)]; p3 = [t.x, t.y + et.hh + 3];
          const need = pl ? (nodeMaxY + 8 + pl.h / 2 - (p0[1] + p3[1]) / 8) / 0.75 : -Infinity;
          const yy = Math.max(nodeMaxY + depth, need); c1 = [p0[0], yy]; c2 = [p3[0], yy];
        } else {
          p0 = [s.x + es.hw + (e.both ? 3 : 0), s.y]; p3 = [t.x + et.hw + 3, t.y];
          const need = pl ? (nodeMaxX + 8 + pl.w / 2 - (p0[0] + p3[0]) / 8) / 0.75 : -Infinity;
          const xx = Math.max(nodeMaxX + depth, need); c1 = [xx, p0[1]]; c2 = [xx, p3[1]];
        }
      }
      const all = segsK || [[p0, c1, c2, p3]];
      all.forEach(sg => sg.forEach(p => box(p[0], p[1], p[0], p[1])));
      const pt = p => f(p[0]) + ' ' + f(p[1]);
      edges += '<path class="fl-edge' + (e.dashed ? ' fl-async' : '') + '" d="M' + pt(all[0][0]) + all.map(sg => ' C' + pt(sg[1]) + ' ' + pt(sg[2]) + ' ' + pt(sg[3])).join('') + '"' +
        (e.both ? ' marker-start="url(#' + id + ')"' : '') + ' marker-end="url(#' + id + ')"/>';
      const p = pills[k];
      if (p) {
        const mx = (p0[0] + 3 * c1[0] + 3 * c2[0] + p3[0]) / 8, my = (p0[1] + 3 * c1[1] + 3 * c2[1] + p3[1]) / 8;
        box(mx - p.w / 2, my - p.h / 2, mx + p.w / 2, my + p.h / 2);
        labels += '<g class="fl-lbl"><rect class="fl-pill" x="' + f(mx - p.w / 2) + '" y="' + f(my - p.h / 2) + '" width="' + f(p.w) + '" height="' + f(p.h) + '" rx="' + f(Math.min(9, p.h / 2)) + '"/>' +
          p.lines.map((s2, i) => '<text class="fl-elabel" x="' + f(mx) + '" y="' + f(my - p.h / 2 + 15 + i * 14) + '" text-anchor="middle">' + escX(s2) + '</text>').join('') + '</g>';
      }
    });

    let nodes = '';
    d.nodes.forEach((nd, v) => {
      const { x, y } = pos[v], { hw, hh } = ext[v];
      let shape;
      if (nd.shape === 'circle') shape = '<ellipse class="fl-node fl-actor" cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(hw) + '" ry="' + f(hh) + '"/>';
      else if (nd.shape === 'db') {
        const e = 7, x1 = x - hw, x2 = x + hw, y1 = y - hh, y2 = y + hh;
        shape = '<path class="fl-node fl-db" d="M' + f(x1) + ' ' + f(y1 + e) + ' A' + f(hw) + ' ' + e + ' 0 0 1 ' + f(x2) + ' ' + f(y1 + e) + ' V' + f(y2 - e) + ' A' + f(hw) + ' ' + e + ' 0 0 1 ' + f(x1) + ' ' + f(y2 - e) + ' Z"/>' +
          '<path class="fl-rim" d="M' + f(x1) + ' ' + f(y1 + e) + ' A' + f(hw) + ' ' + e + ' 0 0 0 ' + f(x2) + ' ' + f(y1 + e) + '"/>';
      } else if (nd.shape === 'dec') shape = '<polygon class="fl-node fl-dec" points="' + f(x) + ',' + f(y - hh) + ' ' + f(x + hw) + ',' + f(y) + ' ' + f(x) + ',' + f(y + hh) + ' ' + f(x - hw) + ',' + f(y) + '"/>';
      else shape = '<rect class="fl-node" x="' + f(x - hw) + '" y="' + f(y - hh) + '" width="' + f(2 * hw) + '" height="' + f(2 * hh) + '" rx="8"/>';
      const ls = lines[v], ty = y + (nd.shape === 'db' ? 3 : 0) + (ls.length === 1 ? 4.5 : -3.5);
      nodes += '<g class="fl-n">' + shape + ls.map((s2, i) => '<text class="fl-node-t' + (nd.shape === 'dec' ? ' fl-dec-t' : '') + '" x="' + f(x) + '" y="' + f(ty + i * 16) + '" text-anchor="middle">' + escX(s2) + '</text>').join('') + '</g>';
    });

    const M = 8;
    minX -= M; minY -= M; maxX += M; maxY += M;
    const VW = Math.ceil(maxX - minX), VH = Math.ceil(maxY - minY);
    const minW = Math.min(VW, Math.max(300, Math.round(VW * 0.62)));   // phones: shrink to ~62% at most, then scroll
    const aria = d.title || d.nodes.map(nd => nd.label).join(', ');
    return '<svg class="fl" viewBox="' + f(minX) + ' ' + f(minY) + ' ' + VW + ' ' + VH + '" width="' + VW + '" height="' + VH + '" style="max-width:' + VW + 'px;min-width:' + minW + 'px" role="img" aria-label="' + escX(aria) + '">' +
      '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fl-head"/></marker></defs>' +
      groups + edges + nodes + labels + '</svg>';
  }

  function flowFigure(d, captionHtml) {
    const cap = captionHtml != null ? captionHtml : (d.title ? escX(d.title) : '');
    return '<figure class="diagram diagram-flow">' + (cap ? '<figcaption>' + cap + '</figcaption>' : '') +
      '<div class="diagram-scroll">' + flowSvg(d) + '</div></figure>';
  }

  // figure HTML for a ~~~flow block; a bad block shows its error instead of breaking the page
  function flowBlock(text) {
    try {
      return flowFigure(parseFlow(text));
    } catch (e) {
      return '<pre class="code" data-lang="flow"><code>' + escX(text) + '\n\n⚠ ' + escX(e.message) + '</code></pre>';
    }
  }

  const api = { parseSeq, seqSvg, seqFigure, seqBlock, parseFlow, flowSvg, flowFigure, flowBlock };
  root.Diagram = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
