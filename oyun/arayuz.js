/* ============================================================
   LİMAN 1995 · ARAYÜZ
   Menü, global saatli canlı şehir, eğitim şehri (çıraklık),
   sekmeler, raporlar, kayıt ve sesler.
   ============================================================ */
/* Arayüz · temel (arayuz.js)
   Ortak yardımcılar, ikonlar, durum (mode, G, T, tab...), açılış ve kayıt, canlı saat döngüsü, harita görünümü, sekme yönlendirme, toast.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  Object.assign(U, { tam, ls, lsDel, medalSvg, boot, loadLive, archiveSeason, recordCareer, saveLive, tick1s, awaySnap, afterAdvance, syncDev, can3D, want3D, mount3D, on3DFail, useView, initView, setView, redrawMap, drawPreview, mapState, renderTab, renderAll, toast, actionDone });

  const M = window.LimanMotor, S = window.LimanSaat;

  /* iki harita aynı dili konuşur: 3D şehir (varsayılan) ve klasik çizim harita (yedek) */
  const MAP2 = window.LimanHarita, MAP3 = window.LimanSehir3D;

  U.MAP = MAP2; let view = '2d';

  const $ = s => document.querySelector(s);

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const fmt = M.fmt;

  const money = n => fmt(n) + ' ₺';

  const sgn = n => (n > 0 ? '+' : '') + fmt(n) + ' ₺';

  const tl2 = n => Math.abs(n) >= 1000 ? fmt(n) + ' ₺' : Number(n).toFixed(2).replace('.', ',') + ' ₺';

  const QN = ['', 'Ekonomik', 'Standart', 'Lüks'];

  const pc1 = x => '%' + (Math.round(x * 1000) / 10).toString().replace('.', ',');

  /* çeyrek sayısını tam altın olarak yaz: 37¾ tam. Puan küsuratlıdır, çeyreğe yuvarlanır (aşağı). */
  const FR = ['', '¼', '½', '¾'];

  function tam(q) {
    q = Number(q) || 0; const neg = q < 0, per = C().gold.perTam; q = Math.floor(Math.abs(q) + 1e-9);
    const t = Math.floor(q / per), r = q % per, fr = per === 4 ? FR[r] : (r ? ' ' + r + '/' + per : '');
    return (neg && q ? '−' : '') + (t || !fr ? fmt(t) : '') + fr + ' tam';
  }

  const ceyrek = n => fmt(n) + ' çeyrek';

  const logoSvg = (id, sz) => '<svg class="logo" width="' + (sz || 18) + '" height="' + (sz || 18) + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' + esc(M.LOGO(id).path) + '"/></svg>';

  /* sıralamada şirket işareti: oyuncu domates kırmızısı logosuyla, rakip kendi rengiyle */
  const firmMark = f => f.isPlayer || f.me ? '<span class="pmark">' + logoSvg(f.logo, 12) + '</span>' : '<span class="fmark" style="background:' + esc(f.color) + '"></span>';

  const myLogo = () => M.logoId(ls('marka'));

  const KEY = S.testSpeed() ? 'liman.v2.test.' : 'liman.v2.';

  function ls(k, v) {
    try { if (v === undefined) { const x = localStorage.getItem(KEY + k); return x ? JSON.parse(x) : null; } localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { return null; }
    return null;
  }

  function lsDel(k) { try { localStorage.removeItem(KEY + k); } catch (e) { } }

  /* ---------- ikonlar ---------- */
  const ICONS = {
    kahve: '<path d="M4 7h10v4a5 5 0 0 1 -5 5a5 5 0 0 1 -5 -5z"/><path d="M14 9h1.5a2 2 0 0 1 0 4H14"/><path d="M7 4c0-1 1-1 1-2M10 4c0-1 1-1 1-2"/>',
    bufe: '<path d="M4 9a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v7H4z"/><path d="M4 12h12"/>',
    video: '<rect x="2.5" y="5" width="15" height="10" rx="1.5"/><circle cx="7" cy="10" r="2"/><circle cx="13" cy="10" r="2"/>',
    atari: '<rect x="3" y="12" width="14" height="5" rx="1.5"/><path d="M10 12V6"/><circle cx="10" cy="5" r="2.2"/>',
    netkafe: '<rect x="3" y="3.5" width="14" height="10" rx="1.5"/><path d="M7 17h6M10 13.5V17"/>',
    gsm: '<rect x="6" y="3" width="8" height="14" rx="1.8"/><path d="M8 6h4M14 3V1.5"/>',
    inv: '<path d="M10 2.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.8l5-.7z"/>',
    ekis: '<rect x="3" y="7" width="14" height="10" rx="1.5"/><path d="M7.5 7V5.5a2.5 2.5 0 0 1 5 0V7M3 11.5h14"/>'
  };

  const icon = sid => '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + (ICONS[sid] || ICONS.inv) + '</svg>';

  const secIcon = sec => icon(sec && sec.invented ? 'inv' : sec ? sec.id : 'inv');

  function medalSvg(gold) {
    const c = gold ? '#ffc83d' : '#d9e3e7', r = gold ? '#ff4d2e' : '#2b88a8';
    return '<svg width="34" height="40" viewBox="0 0 34 40" aria-hidden="true"><path d="M8 0h7l3 14H11z" fill="' + r + '"/><path d="M26 0h-7l-3 14h7z" fill="' + r + '" opacity=".8"/><circle cx="17" cy="26" r="12" fill="' + c + '" stroke="#1d2b36" stroke-width="1.5"/><path d="M17 19l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7z" fill="#1d2b36" opacity=".75"/></svg>';
  }

  const USTA = '<svg class="av" viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="19.5" fill="#ffc83d" stroke="#1d2b36" stroke-width="2"/><circle cx="21" cy="24" r="11" fill="#f2c9a0" stroke="#1d2b36" stroke-width="1.5"/><path d="M8.5 18q12.5-11 25 0l2 2.5h-29z" fill="#5d4a3a" stroke="#1d2b36" stroke-width="1.5" stroke-linejoin="round"/><path d="M14.5 28.5q3.2 2.2 6.5 0q3.3 2.2 6.5 0" fill="none" stroke="#1d2b36" stroke-width="2.4" stroke-linecap="round"/><circle cx="17" cy="23.5" r="1.3" fill="#1d2b36"/><circle cx="25" cy="23.5" r="1.3" fill="#1d2b36"/></svg>';

  /* ---------- durum ---------- */
  U.mode = 'menu'; U.T = null; U.G = null; U.tab = 'is'; U.sel = 'carsi'; U.bubble = null; U.clk = null;

  let settings = Object.assign({ sound: true }, ls('ayar') || {});

  U.tut = { on: false, i: 0, mark: 0, sal: 0, ctx: {} }; U.TUT = [];

  U.sample = null;

  U.lastTick = Date.now(); let hiddenSnap = null;

  U.confirmClose = null; U.confirmQuit = false; let endShown = {};

  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

  const W = () => U.mode === 'egitim' ? U.T : U.G;

  const C = () => M.config();

  const D = id => C().DIST[id];

  const SEC = id => M.SEC(W(), id);

  const devStore = () => M.normDev(ls('gelisim'));

  const tutDone = () => !!ls('ciraklik');

  const playerName = () => (ls('isim') || '').trim() || 'Yeni Esnaf';

  /* ---------- açılış ---------- */
  function boot() {
    const r = M.init();
    if (r.errors.length) { const b = $('#errbar'); b.hidden = false; b.innerHTML = '<b>Veri dosyalarında sorun var.</b> Oyun açılıyor ama şunları düzelt: ' + r.errors.map(esc).join(' · ') + ' <a href="takvim.html">Takvimde gör</a>'; }
    initView();
    U.TUT = window.LimanCiraklik(U.uiApi);
    U.bindEvents();
    loadLive();
    U.showMenu();
    setInterval(tick1s, 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { saveLive(); hiddenSnap = U.mode === 'canli' && U.G ? awaySnap() : null; return; }
      const hs = hiddenSnap; hiddenSnap = null;
      tick1s();
      if (hs && U.mode === 'canli' && U.G && Date.now() - hs.at >= awayMs() && U.G.H > hs.H && $('#awayOv').hidden) U.showAway(hs);
    });
    window.addEventListener('pagehide', saveLive);
    U.initSample();
  }

  function loadLive() {
    U.clk = S.now();
    if (U.clk.before) { U.G = null; return; }
    const saved = ls('dunya'), ok = saved && saved.v === 2;
    /* kayıt aynı sezona ve aynı başlangıç anına aitse devam; ayarlar.js'de başlangıç değiştiyse şehir yeni saate göre kurulur */
    if (ok && saved.season === U.clk.season && Math.abs(saved.startMs - U.clk.seasonStart) < 2) { U.G = M.reconcile(saved); }
    else {
      if (ok && saved.season < U.clk.season && Math.abs(saved.startMs - (U.clk.seasonStart - (U.clk.season - saved.season) * (U.clk.seasonEnd - U.clk.seasonStart))) < 2) archiveSeason(M.reconcile(saved));
      U.G = M.createWorld({ mode: 'canli', seed: (Number(C().A.dunyaTohumu) || 1995) + U.clk.season - 1, season: U.clk.season, name: playerName(), dev: devStore(), logo: myLogo() });
      U.G.startMs = U.clk.seasonStart;
    }
    U.G.dev = devStore();
    M.advanceTo(U.G, Math.floor(U.clk.H)); M.peekHour(U.G);
  }

  function archiveSeason(old) {
    if (!old.final) { M.advanceTo(old, C().HOURS); }
    recordCareer(old);
  }

  function recordCareer(world) {
    if (!world || !world.final) return;
    const c = ls('kariyer') || { seasons: {} };
    if (c.seasons[world.season]) return;
    const f = world.final, d = M.devSummary(devStore());
    c.seasons[world.season] = { rank: f.cityRank, of: f.of, nw: f.nw, score: f.score, gold: f.gold, medals: f.medals, title: d.title, bankrupt: f.bankrupt, shops: M.shopsOf(world, 'p').length };
    ls('kariyer', c);
  }

  function saveLive() { if (!U.G) return; ls('dunya', U.G); if (U.mode === 'canli') ls('sonGiris', awaySnap()); }

  /* ---------- canlı saat ---------- */
  function tick1s() {
    if (U.mode === 'menu') {
      U.clk = S.now();
      if (!U.G && !U.clk.before) { loadLive(); renderAll(); U.renderMenu(); }
      U.updateMenuClock(); U.renderClock();
      if (U.G && !U.clk.before) { if (Math.floor(U.clk.H) > U.G.H && !U.G.over) { M.advanceTo(U.G, Math.floor(U.clk.H)); U.MAP.draw(U.G, mapState()); } U.MAP.setTime(U.clk.H, false); }
      return;
    }
    if (U.mode !== 'canli' || !U.G) return;
    U.clk = S.now();
    if (U.clk.before) return;
    if (U.clk.season !== U.G.season) { if (!U.G.over) M.advanceTo(U.G, C().HOURS); afterAdvance(1); return; }
    const target = Math.floor(U.clk.H), nowMs = Date.now(), idle = nowMs - U.lastTick;
    U.lastTick = nowMs;
    if (target > U.G.H && !U.G.over) {
      const gap = target - U.G.H, snap = idle >= awayMs() ? awaySnap(nowMs - idle) : null, t0 = U.G.t;
      M.advanceTo(U.G, target);
      if (snap && $('#awayOv').hidden) U.showAway(snap);
      afterAdvance(gap, false, U.G.t !== t0);
    }
    U.renderClock();
    U.MAP.setTime(U.clk.H, false);
  }

  function awaySnap(at) { const p = M.player(U.G); return { season: U.G.season, H: U.G.H, t: U.G.t, cash: p.cash, sal: p.salaries, nw: M.netWorth(U.G, p), gold: p.gold || 0, score: M.scoreOf(U.G, p), at: at || Date.now() }; }

  /* 'Sen yokken' özeti en az 10 dakikalık aradan sonra çıkar (test modunda hızla orantılı kısalır) */
  const awayMs = () => U.clk && U.clk.test ? Math.max(4000, 600000 * 60 / U.clk.test) : 600000;

  function afterAdvance(gap, full, weekClosed) {
    const w = W(); if (!w) return;
    syncDev(w);
    if (U.mode === 'canli') { recordCareer(w); saveLive(); }
    U.renderTop(); U.renderReport(); U.MAP.draw(w, mapState()); renderTab(); U.applyTut(false);
    if (gap > 0 || full) U.MAP.pulse(w, U.mode === 'egitim');
    if (weekClosed) { U.kaching(); }
    if (U.mode === 'canli') U.dailyNotice(w, weekClosed);
    if (w.over && U.mode === 'canli' && !endShown[w.season]) { endShown[w.season] = 1; U.showEnd(); }
  }

  function syncDev(w) {
    if (!w || !w.dev) return;
    if (w === U.T && !U.tut.keepDev) { w.devLog = []; return; }
    ls('gelisim', w.dev);
    if (w.devLog && w.devLog.length) {
      const ups = w.devLog.filter(x => x.up);
      if (ups.length) { const u = ups[ups.length - 1], sk = C().dev.skills.find(s => s.id === u.skill); toast((sk ? sk.ad : u.skill) + ' becerin ' + u.up + '. seviyeye çıktı! ' + (sk ? sk.aciklama : '')); }
      w.devLog = [];
    }
  }

  /* ---------- harita görünümü: 3D ya da klasik ---------- */
  function can3D() { return !!(MAP3 && MAP3.supported()); }

  function want3D() {
    const q = location.search;
    if (/[?&]harita=(klasik|2d)/.test(q)) return false;
    if (/[?&]harita=3d/.test(q)) return true;
    return settings.harita !== '2d';
  }

  function mount3D() {
    if (MAP3.mounted()) return !MAP3.failed();
    try { MAP3.mount($('#map3d'), { onSelect: U.selectPlate, esc, onView: v => setView(v, true), onFail: on3DFail }); return true; }
    catch (e) { console.error(e); return false; }
  }

  function on3DFail() {
    useView('2d'); redrawMap();
    toast('3D şehir bu cihazda sorun çıkardı; klasik haritaya geçildi. Menüden tekrar deneyebilirsin.');
  }

  function useView(v) {
    view = v; U.MAP = v === '3d' ? MAP3 : MAP2;
    $('#map').style.display = v === '3d' ? 'none' : '';
    $('#map3d').hidden = v !== '3d';
    if (MAP2.pause) MAP2.pause(v === '3d');
    if (MAP3 && MAP3.mounted()) MAP3.pause(v !== '3d');
    $('#to3d').hidden = v === '3d' || !can3D();
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  }

  function initView() {
    MAP2.mount($('#map'), { onSelect: U.selectPlate, esc });
    if (!(can3D() && want3D())) { useView('2d'); return; }
    /* 3D şehir ilk ekrandan sonra kurulur; kurulana kadar harita alanında kısa bir yazı görünür */
    $('#map').style.display = 'none'; $('.mapwrap').classList.add('loading3d');
    setTimeout(() => {
      $('.mapwrap').classList.remove('loading3d');
      if (mount3D()) useView('3d'); else useView('2d');
      redrawMap();
    }, 40);
  }

  function setView(v, save) {
    if (v === '3d' && (!can3D() || !mount3D())) { toast('3D şehir bu cihazda açılamıyor; klasik harita kullanılıyor.'); v = '2d'; }
    useView(v);
    if (save) { settings.harita = v; ls('ayar', settings); }
    redrawMap();
  }

  function redrawMap() {
    const w = W();
    if (w) { U.MAP.draw(w, mapState()); if (U.mode !== 'egitim' && U.clk && !U.clk.before) U.MAP.setTime(U.clk.H, false); }
    else if (U.mode === 'menu') drawPreview();
    U.applyTut(false);
  }

  function drawPreview() {
    const pw = M.createWorld({ mode: 'canli', seed: Number(C().A.dunyaTohumu) || 1995, season: 1, name: playerName() });
    U.MAP.draw(pw, { sel: null, H: 10, fixedDay: true, preview: true, secPerHour: 112 });
  }

  function mapState() {
    const live = U.mode !== 'egitim';
    return { sel: U.sel, H: live && U.clk && !U.clk.before ? U.clk.H : 12, fixedDay: !live, bubble: U.bubble, preview: U.mode === 'menu', secPerHour: U.clk ? U.clk.msPerHour / 1000 : 112 };
  }

  function renderTab() {
    const el = $('#tab'), w = W(); if (!w) return;
    const fk = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null, st = el.scrollTop;
    el.innerHTML = U.tab === 'hayal' && U.tabHayal ? U.tabHayal() : U.tab === 'is' ? U.tabIs() : U.tab === 'semt' ? U.tabSemt() : U.tab === 'dukkan' ? U.tabDukkan() : U.tab === 'soz' ? U.tabSoz() : U.tab === 'sehir' ? U.tabSehir() : U.tab === 'gazete' ? U.tabGazete() : U.tab === 'banka' ? U.tabBanka() : U.tabGelisim();
    if (U.tab === 'gazete' && U.paperUnread(w)) { U.paperSeen(w); const gb = $('#tabs button[data-tab="gazete"]'); if (gb) gb.textContent = 'Gazete'; }
    el.scrollTop = st;
    if (fk) { const f = el.querySelector('[data-k="' + fk + '"]'); if (f) f.focus({ preventScroll: true }); }
    if (U.tab === 'banka') { const c = document.getElementById('chart'); if (c) { if (U.chartRO) { U.chartRO.disconnect(); U.chartRO.observe(c); } U.drawChart(); } }
  }

  function renderAll() { if (!W()) return; U.renderTop(); U.renderReport(); U.MAP.draw(W(), mapState()); renderTab(); U.applyTut(false); }

  /* ---------- açılır pencereler ---------- */
  let toastT = null;

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 4600); }

  function actionDone() {
    const w = W(); if (!w) return;
    if (U.mode === 'canli') { M.peekHour(w); saveLive(); }
    syncDev(w);
    U.renderTop(); U.renderReport(); U.MAP.draw(w, mapState()); renderTab(); U.applyTut(false); U.checkTut();
  }

  Object.assign(U, { M, S, MAP2, MAP3, $, esc, fmt, money, sgn, tl2, QN, pc1, FR, ceyrek, logoSvg, firmMark, myLogo, KEY, ICONS, icon, secIcon, USTA, settings, endShown, KONAMI, W, C, D, SEC, devStore, tutDone, playerName, awayMs });
})();
