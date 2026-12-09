/* ============================================================
   LİMAN 1995 · ŞEHİR HARİTASI
   İzometrik liman şehri: beş semt, sektöre özel dükkân cepheleri,
   gece-gündüz, yürüyen müşteriler, kasaya düşen paralar.
   ============================================================ */
(function (root) {
  'use strict';
  const M = root.LimanMotor;
  const NS = 'http://www.w3.org/2000/svg';
  const PLATES = { sanayi: [-150, 75], kampus: [150, 75], carsi: [0, 150], sahil: [-150, 225], yeni: [150, 225] };
  const TOPS = { kampus: '#b5d895', carsi: '#ddd4c4', yeni: '#c8e3aa', sanayi: '#c6c0b3', sahil: '#f1d897' };
  const LABELS = { sanayi: [-228, 2], kampus: [228, 2], carsi: [0, 212], sahil: [-150, 338], yeni: [150, 338] };
  const ORDER = ['sanayi', 'kampus', 'carsi', 'sahil', 'yeni'];
  const HW = 140, HH = 70, DEP = 22, FOOT = 0.15;
  const HEIGHT = { kahve: 12, bufe: 12, video: 16, atari: 20, netkafe: 18, gsm: 14 };
  const AWN = { kahve: ['#6b4f3a', '#f3e6cf'], bufe: ['#d8402f', '#ffffff'], video: ['#2c4a7a', '#ffd23f'], atari: ['#7b2fa0', '#ff5fb3'], netkafe: ['#147a7a', '#bdf3ef'], gsm: ['#f08a24', '#fff3d6'] };
  const SHIRTS = ['#e85d4a', '#3f7cc7', '#f2b632', '#4caf7a', '#9b5fc0', '#e88bb0', '#5f8f9f', '#c98a4b'];
  const SLOTS = [];
  [0.25, 0.5, 0.75].forEach(b => [0.2, 0.4, 0.6, 0.8].forEach(a => SLOTS.push([a, b])));
  SLOTS.sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]) || p[0] - q[0]);

  let paused = false;
  let svg = null, wrap = null, onSelect = null, W = null, ST = {}, lastNight = -1, walkers = [], raf = 0, lastFrame = 0, geo = {}, lrects = [], esc = s => String(s);

  function mix(h, w, t) { const a = parseInt(h.slice(1), 16), b = parseInt(w.slice(1), 16); const f = s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); }
  const pt = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
  const poly = (ps, fill, extra) => '<polygon points="' + ps.map(pt).join(' ') + '" fill="' + fill + '"' + (extra || '') + '/>';
  const P = (cx, cy, a, b) => [cx + (a - b) * HW, cy - HH + (a + b) * HH];
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* gece seviyesi: 0 gündüz, 0.62 gece */
  function nightOf(H) {
    const h = ((H % 24) + 24) % 24;
    if (h < 5) return 0.62; if (h < 7) return 0.62 * (1 - (h - 5) / 2);
    if (h < 18) return 0; if (h < 20) return 0.62 * (h - 18) / 2; return 0.62;
  }
  const seaColor = n => mix('#2b8cb3', '#143a63', n / 0.62);

  function mount(el, opts) {
    svg = el; wrap = el.parentNode; onSelect = opts.onSelect; esc = opts.esc || esc;
    svg.addEventListener('click', e => { const g = e.target.closest('[data-d]'); if (g && onSelect) onSelect(g.getAttribute('data-d')); });
    svg.addEventListener('keydown', e => { const g = e.target.closest('.plate'); if (g && onSelect && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSelect(g.getAttribute('data-d')); } });
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function decor(n) {
    let s = '';
    [[-320, 10], [-60, -30], [210, -20], [-300, 300], [60, 330], [250, 300], [-330, 160], [285, 150], [-20, 300]].forEach(([x, y], i) => {
      s += '<path d="M' + x + ' ' + y + 'q10 -6 20 0t20 0t20 0" fill="none" stroke="' + mix('#7cc4dd', '#2a5c7a', n / 0.62) + '" stroke-width="2" stroke-linecap="round" opacity=".55"><animateTransform attributeName="transform" type="translate" values="0 0;' + (i % 2 ? 6 : -6) + ' 0;0 0" dur="' + (5 + i % 3) + 's" repeatCount="indefinite"/></path>';
    });
    const boat = (x, y, k, d) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><g class="boat" style="animation-duration:' + d + 's"><path d="M-18 0h36l-7 8h-22z" fill="' + mix('#f2efe8', '#1c3666', n) + '" stroke="#1d2b36" stroke-width="1"/><path d="M-18 0h36l-2 3h-32z" fill="#ff4d2e"/><path d="M0 0v-26" stroke="#1d2b36" stroke-width="1.6"/><path d="M1 -25l13 20H1z" fill="' + mix('#ffffff', '#1c3666', n) + '" stroke="#1d2b36" stroke-width=".8"/><path d="M-1 -22l-10 16h10z" fill="' + mix('#e8eef0', '#1c3666', n) + '" stroke="#1d2b36" stroke-width=".8"/>' + (n > 0.25 ? '<circle cx="0" cy="-27" r="1.8" fill="#ffd36b"/>' : '') + '</g></g>';
    s += boat(-305, 255, 1, 4) + boat(-250, 330, 0.8, 5) + boat(300, 60, 0.7, 4.5) + boat(40, 335, 0.6, 5.5);
    s += '<g transform="translate(-318 200)"><path d="M-9 0h18l-4 -46h-10z" fill="' + mix('#ffffff', '#1c3666', n * 0.8) + '" stroke="#1d2b36" stroke-width="1.2"/><path d="M-8 -12h16M-7 -26h14" stroke="#ff4d2e" stroke-width="5"/><rect x="-7" y="-54" width="14" height="9" fill="' + (n > 0.2 ? '#ffe28a' : '#ffc83d') + '" stroke="#1d2b36" stroke-width="1"/><path d="M-9 -54h18l-9 -8z" fill="#1d2b36"/><path d="M-16 4h32v6h-32z" fill="#8a96a0" stroke="#1d2b36" stroke-width="1"/></g>';
    if (n > 0.2) s += '<g opacity="' + Math.min(1, (n - 0.2) * 2.5).toFixed(2) + '"><path class="beam" d="M-318 146 L-150 120 L-150 172 Z" fill="#ffe9a8" opacity=".22"/></g>';
    return s;
  }

  function glyph(sid, x, y) {
    const c = '#ffffff';
    if (sid === 'kahve') return '<path d="M' + (x - 4) + ' ' + (y - 2) + 'h7v4a3 3 0 0 1 -3 3h-1a3 3 0 0 1 -3 -3z" fill="' + c + '"/><path d="M' + (x + 3) + ' ' + (y - 1) + 'h1.5a1.5 1.5 0 0 1 0 3h-1.5" fill="none" stroke="' + c + '" stroke-width="1"/>';
    if (sid === 'bufe') return '<rect x="' + (x - 5) + '" y="' + (y - 3) + '" width="10" height="6" rx="1.5" fill="' + c + '"/><path d="M' + (x - 4) + ' ' + y + 'h8" stroke="#d8402f" stroke-width="1.2"/>';
    if (sid === 'video') return '<rect x="' + (x - 5) + '" y="' + (y - 3) + '" width="10" height="6" rx="1" fill="' + c + '"/><circle cx="' + (x - 2) + '" cy="' + y + '" r="1.2" fill="#2c4a7a"/><circle cx="' + (x + 2) + '" cy="' + y + '" r="1.2" fill="#2c4a7a"/>';
    if (sid === 'atari') return '<rect x="' + (x - 5) + '" y="' + (y + 1) + '" width="10" height="3" rx="1" fill="' + c + '"/><path d="M' + x + ' ' + (y + 1) + 'v-3" stroke="' + c + '" stroke-width="1.4"/><circle cx="' + x + '" cy="' + (y - 3) + '" r="1.8" fill="#ff5fb3"/>';
    if (sid === 'netkafe') return '<text x="' + x + '" y="' + (y + 3.5) + '" text-anchor="middle" font-family="Rubik,sans-serif" font-weight="700" font-size="9" fill="' + c + '">@</text>';
    if (sid === 'gsm') return '<rect x="' + (x - 2.5) + '" y="' + (y - 4) + '" width="5" height="8" rx="1" fill="' + c + '"/><path d="M' + (x + 2) + ' ' + (y - 4) + 'v-2" stroke="' + c + '" stroke-width="1"/>';
    return '<path d="M' + x + ' ' + (y - 4) + 'l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill="' + c + '"/>';
  }

  function building(sh, f, sec, cx, cy, sl, n, open, isJob) {
    const [a, b] = sl, w = FOOT;
    const c0 = P(cx, cy, a - w / 2, b - w / 2), c1 = P(cx, cy, a + w / 2, b - w / 2), c2 = P(cx, cy, a + w / 2, b + w / 2), c3 = P(cx, cy, a - w / 2, b + w / 2);
    const h = (HEIGHT[sh.sector] || 15) + sh.staff * 2.4, up = p => [p[0], p[1] - h];
    const F = (p, q, u, v) => { const g0 = lerp(p, q, u); return [g0[0], g0[1] - v * h]; };
    const col = f.color, ol = ' stroke="#1d2b36" stroke-width=".9" stroke-linejoin="round"';
    let s = '';
    s += poly([c3, c2, up(c2), up(c3)], mix(mix(col, '#000000', 0.3), '#1c3666', n), ol);
    s += poly([c2, c1, up(c1), up(c2)], mix(col, '#1c3666', n), ol);
    s += poly([up(c0), up(c1), up(c2), up(c3)], mix(mix(col, '#ffffff', 0.35), '#1c3666', n), ol + (sh.auction ? ' stroke-dasharray="3 2"' : ''));
    const lit = open && n > 0.12, winDay = mix('#cfe8f3', '#1c3666', n * 0.9);
    const win = lit ? '#ffd36b' : (open ? winDay : mix('#7d8f99', '#1c3666', n));
    s += poly([F(c3, c2, 0.22, 0.32), F(c3, c2, 0.78, 0.32), F(c3, c2, 0.78, 0.68), F(c3, c2, 0.22, 0.68)], win, ' stroke="#1d2b36" stroke-width=".6"' + (lit ? ' filter="url(#glow)"' : ''));
    s += poly([F(c2, c1, 0.14, 0), F(c2, c1, 0.38, 0), F(c2, c1, 0.38, 0.56), F(c2, c1, 0.14, 0.56)], open ? (lit ? '#ffcf5a' : mix('#4a3a2c', '#1c3666', n)) : mix('#3a3a3a', '#1c3666', n), ' stroke="#1d2b36" stroke-width=".6"');
    s += poly([F(c2, c1, 0.5, 0.26), F(c2, c1, 0.88, 0.26), F(c2, c1, 0.88, 0.62), F(c2, c1, 0.5, 0.62)], win, ' stroke="#1d2b36" stroke-width=".6"' + (lit ? ' filter="url(#glow)"' : ''));
    const aw = AWN[sh.sector] || ['#5b7c99', '#ffffff'];
    for (let i = 0; i < 6; i++) {
      const u0 = 0.04 + i * 0.153, u1 = u0 + 0.153;
      s += poly([F(c2, c1, u0, 0.86), F(c2, c1, u1, 0.86), F(c2, c1, u1 + 0.02, 0.7), F(c2, c1, u0 + 0.02, 0.7)], mix(aw[i % 2], '#1c3666', n * 0.8), i === 0 ? ' stroke="#1d2b36" stroke-width=".5"' : '');
    }
    const tc = [(c0[0] + c2[0]) / 2, (c0[1] + c2[1]) / 2 - h];
    if (sh.sector === 'netkafe') s += '<path d="M' + (tc[0] + 6) + ' ' + (tc[1] - 2) + 'a5 4 0 0 1 8 -3" fill="none" stroke="#1d2b36" stroke-width="1.2"/><path d="M' + (tc[0] + 10) + ' ' + (tc[1] - 4) + 'v4" stroke="#1d2b36" stroke-width="1"/>';
    if (sh.sector === 'gsm') s += '<path d="M' + (tc[0] + 9) + ' ' + tc[1] + 'v-14M' + (tc[0] + 6) + ' ' + (tc[1] - 10) + 'h6" stroke="#1d2b36" stroke-width="1.2"/>' + (n > 0.15 ? '<circle cx="' + (tc[0] + 9) + '" cy="' + (tc[1] - 14) + '" r="1.6" fill="#ff4d2e"/>' : '');
    if (sh.sector === 'kahve') { const t0 = F(c2, c1, 1.12, 0); s += '<path d="M' + t0[0].toFixed(1) + ' ' + (t0[1] - 1).toFixed(1) + 'v-6" stroke="#1d2b36" stroke-width=".8"/><path d="M' + (t0[0] - 5).toFixed(1) + ' ' + (t0[1] - 7).toFixed(1) + 'q5 -5 10 0z" fill="' + mix('#e85d4a', '#1c3666', n) + '" stroke="#1d2b36" stroke-width=".6"/>'; }
    const sx = tc[0] - 10, sy = tc[1] - 17, signCol = f.isPlayer ? '#ff4d2e' : mix(col, '#1d2b36', 0.15);
    s += '<path d="M' + (tc[0] - 5) + ' ' + (tc[1] - 4) + 'v-3M' + (tc[0] + 5) + ' ' + (tc[1] - 4) + 'v-3" stroke="#1d2b36" stroke-width="1"/>';
    s += '<rect x="' + sx.toFixed(1) + '" y="' + sy.toFixed(1) + '" width="20" height="12" rx="3" fill="' + (open && n > 0.12 ? mix(signCol, '#ffffff', 0.15) : mix(signCol, '#1c3666', n * 0.7)) + '" stroke="#1d2b36" stroke-width="1"' + (open && n > 0.12 ? ' filter="url(#glow)"' : '') + '/>';
    s += glyph(sh.sector, tc[0], sy + 6);
    if (f.isPlayer) s += '<path d="M' + (tc[0] + 11).toFixed(1) + ' ' + (sy + 12).toFixed(1) + 'v-20" stroke="#1d2b36" stroke-width="1.3"/><path d="M' + (tc[0] + 11).toFixed(1) + ' ' + (sy - 8).toFixed(1) + 'l10 3.5-10 3.5z" fill="#ff4d2e" stroke="#1d2b36" stroke-width=".7"/>';
    if (isJob) s += '<g transform="translate(' + (tc[0] - 18).toFixed(1) + ' ' + (sy - 2).toFixed(1) + ')"><circle r="7" fill="#ffc83d" stroke="#1d2b36" stroke-width="1.2"/><path d="M0 -4.2l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill="#1d2b36"/></g>';
    geo[sh.id] = { top: tc, door: F(c2, c1, 0.26, 0), h, sign: [tc[0], sy] };
    return s;
  }

  function tree(cx, cy, sl, n) {
    const [a, b] = sl, base = P(cx, cy, a, b);
    return '<ellipse cx="' + base[0].toFixed(1) + '" cy="' + (base[1] + 1).toFixed(1) + '" rx="7" ry="3" fill="rgba(0,0,0,.12)"/><path d="M' + base[0].toFixed(1) + ' ' + base[1].toFixed(1) + 'v-8" stroke="#6b4f3a" stroke-width="2.2"/><circle cx="' + base[0].toFixed(1) + '" cy="' + (base[1] - 13).toFixed(1) + '" r="7.5" fill="' + mix('#4f9a5a', '#1c3666', n) + '" stroke="#1d2b36" stroke-width="1"/><circle cx="' + (base[0] - 2.5).toFixed(1) + '" cy="' + (base[1] - 15.5).toFixed(1) + '" r="2.5" fill="' + mix('#79bf7f', '#1c3666', n) + '"/>';
  }
  function lamp(p, n) {
    let s = '<path d="M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'v-14" stroke="#1d2b36" stroke-width="1.4"/><circle cx="' + p[0].toFixed(1) + '" cy="' + (p[1] - 15).toFixed(1) + '" r="2.4" fill="' + (n > 0.15 ? '#ffe28a' : '#e9eef1') + '" stroke="#1d2b36" stroke-width=".8"/>';
    if (n > 0.15) s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + (p[1] - 15).toFixed(1) + '" r="11" fill="#ffd36b" opacity="' + (0.25 * Math.min(1, n * 2)).toFixed(2) + '"/>';
    return s;
  }

  function draw(world, state) {
    if (!svg) return;
    W = world; ST = state || {};
    const n = ST.fixedDay ? 0 : nightOf(ST.H || 0);
    lastNight = n;
    if (!paused) wrap.style.background = seaColor(n);
    geo = {}; lrects = [];
    const bySlot = {}; ORDER.forEach(d => { bySlot[d] = world ? world.shops.filter(s => s.district === d).sort((a, b) => a.id - b.id) : []; });
    let s = '<defs><filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    s += decor(n);
    const jobShop = world && M.player(world).job ? M.player(world).job.shopId : null;
    const blds = [];
    ORDER.forEach(did => {
      const [cx, cy] = PLATES[did], isSel = did === ST.sel, top = mix(TOPS[did], '#1c3666', n);
      s += '<g class="plate" data-d="' + did + '" role="button" tabindex="0" aria-label="' + esc(M.config().DIST[did] ? M.config().DIST[did].name : did) + ' semtini seç">';
      s += poly([[cx - HW, cy], [cx, cy + HH], [cx, cy + HH + DEP], [cx - HW, cy + DEP]], mix(mix(TOPS[did], '#000000', 0.3), '#1c3666', n), ' stroke="#1d2b36" stroke-width="1.2"');
      s += poly([[cx, cy + HH], [cx + HW, cy], [cx + HW, cy + DEP], [cx, cy + HH + DEP]], mix(mix(TOPS[did], '#000000', 0.17), '#1c3666', n), ' stroke="#1d2b36" stroke-width="1.2"');
      s += poly([[cx, cy - HH], [cx + HW, cy], [cx, cy + HH], [cx - HW, cy]], top, ' class="ptop"' + (isSel ? ' stroke="#ffffff" stroke-width="4" stroke-linejoin="round"' : ' stroke="#1d2b36" stroke-width="1.2"'));
      s += poly([P(cx, cy, 0.06, 0.06), P(cx, cy, 0.94, 0.06), P(cx, cy, 0.94, 0.94), P(cx, cy, 0.06, 0.94)], mix(mix(TOPS[did], '#ffffff', 0.25), '#1c3666', n), ' opacity=".55"');
      s += '</g>';
      const list = bySlot[did];
      SLOTS.forEach((sl, i) => {
        const sh = list[i], [a, b] = sl;
        if (!sh) {
          if (hash(did + i) % 3 === 0) blds.push({ y: P(cx, cy, a, b)[1], html: '<g data-d="' + did + '">' + tree(cx, cy, sl, n) + '</g>' });
          else { const w = FOOT; s += poly([P(cx, cy, a - w / 2, b - w / 2), P(cx, cy, a + w / 2, b - w / 2), P(cx, cy, a + w / 2, b + w / 2), P(cx, cy, a - w / 2, b + w / 2)], 'none', ' stroke="rgba(29,43,54,.22)" stroke-dasharray="3 3"'); }
          return;
        }
        const f = M.firm(world, sh.firm), sec = M.SEC(world, sh.sector); if (!f || !sec) return;
        const open = ST.fixedDay ? true : M.isOpen(sec, ST.H || 0);
        blds.push({ y: P(cx, cy, a, b)[1], html: '<g data-d="' + did + '">' + building(sh, f, sec, cx, cy, sl, n, open, sh.id === jobShop) + '</g>' });
      });
      [[0.04, 0.5], [0.5, 0.04], [0.96, 0.5], [0.5, 0.96]].forEach(([a, b]) => blds.push({ y: P(cx, cy, a, b)[1] - 0.1, html: lamp(P(cx, cy, a, b), n) }));
      if (list.length > SLOTS.length) s += '<text x="' + (cx + HW - 30) + '" y="' + (cy + 6) + '" class="signsub">+' + (list.length - SLOTS.length) + '</text>';
    });
    blds.sort((p, q) => p.y - q.y).forEach(b => { s += b.html; });
    s += '<g id="walk"></g>';
    ORDER.forEach(did => {
      const D = M.config().DIST[did]; if (!D) return;
      const [lx, ly] = LABELS[did], list = bySlot[did], mine = list.filter(x => x.firm === 'p').length, isSel = did === ST.sel;
      const name = D.name, cnt = list.length + ' dükkân' + (mine ? ', ' + mine + ' senin' : '');
      const nw = name.length * 9.4, cw = cnt.length * 6.3, tw = nw + cw + 30, x0 = lx - tw / 2;
      lrects.push([x0 - 4, ly - 19, x0 + tw + 4, ly + 14]);
      s += '<g class="plate' + (isSel ? ' on' : '') + '" data-d="' + did + '"><rect x="' + x0.toFixed(1) + '" y="' + (ly - 15) + '" width="' + tw.toFixed(1) + '" height="25" rx="12.5" fill="' + (isSel ? '#1d2b36' : '#ffffff') + '" stroke="' + (mine ? '#ff4d2e' : '#1d2b36') + '" stroke-width="' + (mine ? 2.2 : 1.2) + '"/>';
      s += '<text x="' + (x0 + 12).toFixed(1) + '" y="' + (ly + 2) + '" class="sign">' + esc(name) + '</text><text x="' + (x0 + 18 + nw).toFixed(1) + '" y="' + (ly + 1.5) + '" class="signsub">' + esc(cnt) + '</text></g>';
    });
    s += bubbleSvg();
    s += '<g id="fx"></g>';
    svg.innerHTML = s;
    walkers.forEach(wk => { wk.el = null; });
  }

  function bubbleSvg() {
    const sh = ST.bubble; if (!sh || !geo[sh.id] || ST.preview) return '';
    const [x, y] = geo[sh.id].top, hb = geo[sh.id].h, txt = sh.thought || (sh.firm === 'p' ? 'Yeni açılmış, bir bakalım!' : '...');
    const w = Math.min(230, txt.length * 6.6 + 18), cl = v => Math.max(-330, Math.min(330 - w, v));
    const hit = (bx0, by0) => lrects.some(r => bx0 < r[2] && bx0 + w > r[0] && by0 < r[3] && by0 + 24 > r[1]);
    const cands = [];
    [y - 56, y - 92, y + hb + 16].forEach(cy => [x - w / 2, x - 16, x - w + 16].forEach(cx => { if (cy >= -48 && cy <= 324) cands.push([cl(cx), cy]); }));
    let bx = cl(x - w / 2), by = y - 56;
    for (const c of cands) { if (!hit(c[0], c[1])) { bx = c[0]; by = c[1]; break; } }
    const below = by > y, L = '" stroke="#1d2b36" stroke-width="1.2"';
    let s = '<g class="bub"><rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + w.toFixed(1) + '" height="24" rx="12" fill="#fff' + L + '/>';
    if (below) s += '<path d="M' + (x - 5).toFixed(1) + ' ' + by.toFixed(1) + 'l5 -9 5 9z" fill="#fff' + L + ' stroke-linejoin="round"/><rect x="' + (x - 6).toFixed(1) + '" y="' + (by - 1).toFixed(1) + '" width="12" height="4" fill="#fff"/>';
    else s += '<path d="M' + (x - 5).toFixed(1) + ' ' + (by + 24).toFixed(1) + 'l5 9 5-9z" fill="#fff' + L + ' stroke-linejoin="round"/><rect x="' + (x - 6).toFixed(1) + '" y="' + (by + 21).toFixed(1) + '" width="12" height="4" fill="#fff"/>' + (y - 20 - (by + 33) > 8 ? '<path d="M' + x.toFixed(1) + ' ' + (by + 33).toFixed(1) + 'V' + (y - 20).toFixed(1) + L + ' stroke-dasharray="2 3"/>' : '');
    return s + '<text x="' + (bx + w / 2).toFixed(1) + '" y="' + (by + 16).toFixed(1) + '" text-anchor="middle">' + esc(txt) + '</text></g>';
  }

  /* para efekti: dükkânın tepesinden kâr ya da zarar yükselir */
  function pulse(world, weekly) {
    const fx = svg && svg.querySelector('#fx'); if (!fx || !world) return;
    let s = '';
    world.shops.forEach(sh => {
      if (sh.firm !== 'p' || !geo[sh.id]) return;
      const v = weekly ? (sh.lw ? sh.lw.profit : 0) : sh.hProfit;
      if (!v || Math.abs(v) < 0.5) return;
      const [x, y] = geo[sh.id].sign;
      s += '<text class="coin" x="' + x.toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle" fill="' + (v > 0 ? '#1f9254' : '#cf3b3b') + '">' + (v > 0 ? '+' : '−') + M.fmt(Math.abs(v)) + ' ₺</text>';
    });
    fx.innerHTML = s;
  }

  /* yürüyen müşteriler: dükkânın o saatteki müşterisiyle orantılı */
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    if (!svg || !W || paused) return;
    const dt = lastFrame ? Math.min(0.1, (ts - lastFrame) / 1000) : 0; lastFrame = ts;
    if (document.hidden) return;
    const layer = svg.querySelector('#walk'); if (!layer) return;
    const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && walkers.length < 55 && !ST.preview) {
      const secPerHour = ST.secPerHour || 112;
      W.shops.forEach(sh => {
        const g = geo[sh.id]; if (!g) return;
        const perHour = ST.fixedDay ? (sh.lw ? sh.lw.sold / 100 : 0) : (sh.hSold || 0);
        const rate = perHour / 6 / secPerHour;
        if (Math.random() < rate * dt) {
          const pl = PLATES[sh.district], a = 0.08 + Math.random() * 0.84, b = 0.08 + Math.random() * 0.84;
          const from = P(pl[0], pl[1], a, b), to = g.door, d = Math.hypot(to[0] - from[0], to[1] - from[1]);
          walkers.push({ from, to, t: 0, dur: Math.max(1.2, d / 24), col: SHIRTS[Math.floor(Math.random() * SHIRTS.length)], el: null });
        }
      });
    }
    walkers = walkers.filter(wk => {
      wk.t += dt;
      const k = Math.min(1, wk.t / wk.dur), p = lerp(wk.from, wk.to, k), fade = k > 0.85 ? (1 - k) / 0.15 : Math.min(1, wk.t * 3);
      if (!wk.el || !wk.el.isConnected) {
        wk.el = document.createElementNS(NS, 'g');
        wk.el.innerHTML = '<rect x="-1.8" y="-6" width="3.6" height="5" rx="1.6" fill="' + wk.col + '" stroke="#1d2b36" stroke-width=".5"/><circle cy="-7.6" r="1.7" fill="#f2c9a0" stroke="#1d2b36" stroke-width=".5"/>';
        layer.appendChild(wk.el);
      }
      const bob = Math.sin(wk.t * 14) * 0.5;
      wk.el.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ' ' + (p[1] + bob).toFixed(1) + ')');
      wk.el.setAttribute('opacity', Math.max(0, fade).toFixed(2));
      if (k >= 1) { wk.el.remove(); return false; }
      return true;
    });
  }

  function setTime(H, fixedDay) {
    if (!svg) return;
    ST.H = H; ST.fixedDay = fixedDay;
    const n = fixedDay ? 0 : nightOf(H);
    if (Math.abs(n - lastNight) > 0.035 && W) draw(W, ST);
  }

  function pause(flag) { paused = !!flag; if (paused) { walkers.forEach(w => { if (w.el) w.el.remove(); }); walkers = []; } }
  root.LimanHarita = { mount, draw, pulse, setTime, nightOf, pause, PLATES };
})(typeof window !== 'undefined' ? window : globalThis);
