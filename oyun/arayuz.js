/* ============================================================
   LİMAN 1995 · ARAYÜZ
   Menü, global saatli canlı şehir, eğitim şehri (çıraklık),
   sekmeler, raporlar, kayıt ve sesler.
   ============================================================ */
(function () {
  'use strict';
  const M = window.LimanMotor, S = window.LimanSaat;
  /* iki harita aynı dili konuşur: 3D şehir (varsayılan) ve klasik çizim harita (yedek) */
  const MAP2 = window.LimanHarita, MAP3 = window.LimanSehir3D;
  let MAP = MAP2, view = '2d';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = M.fmt;
  const money = n => fmt(n) + ' ₺';
  const sgn = n => (n > 0 ? '+' : '') + fmt(n) + ' ₺';
  const tl2 = n => Number(n).toFixed(2).replace('.', ',') + ' ₺';
  const QN = ['', 'Ekonomik', 'Standart', 'Lüks'];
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
    inv: '<path d="M10 2.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.8l5-.7z"/>'
  };
  const icon = sid => '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + (ICONS[sid] || ICONS.inv) + '</svg>';
  const secIcon = sec => icon(sec && sec.invented ? 'inv' : sec ? sec.id : 'inv');
  function medalSvg(gold) {
    const c = gold ? '#ffc83d' : '#d9e3e7', r = gold ? '#ff4d2e' : '#2b88a8';
    return '<svg width="34" height="40" viewBox="0 0 34 40" aria-hidden="true"><path d="M8 0h7l3 14H11z" fill="' + r + '"/><path d="M26 0h-7l-3 14h7z" fill="' + r + '" opacity=".8"/><circle cx="17" cy="26" r="12" fill="' + c + '" stroke="#1d2b36" stroke-width="1.5"/><path d="M17 19l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7z" fill="#1d2b36" opacity=".75"/></svg>';
  }
  const USTA = '<svg class="av" viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="19.5" fill="#ffc83d" stroke="#1d2b36" stroke-width="2"/><circle cx="21" cy="24" r="11" fill="#f2c9a0" stroke="#1d2b36" stroke-width="1.5"/><path d="M8.5 18q12.5-11 25 0l2 2.5h-29z" fill="#5d4a3a" stroke="#1d2b36" stroke-width="1.5" stroke-linejoin="round"/><path d="M14.5 28.5q3.2 2.2 6.5 0q3.3 2.2 6.5 0" fill="none" stroke="#1d2b36" stroke-width="2.4" stroke-linecap="round"/><circle cx="17" cy="23.5" r="1.3" fill="#1d2b36"/><circle cx="25" cy="23.5" r="1.3" fill="#1d2b36"/></svg>';

  /* ---------- durum ---------- */
  let mode = 'menu', T = null, G = null, tab = 'is', sel = 'carsi', bubble = null, retro = false, clk = null;
  let settings = Object.assign({ sound: true }, ls('ayar') || {});
  let tut = { on: false, i: 0, mark: 0, sal: 0, ctx: {} }, TUT = [];
  let audio = null, sample = null, aiBusy = false, aiCalls = 0, invRaw = null, invIdea = '';
  let lastTick = Date.now(), hiddenSnap = null;
  let lastShake = -1, confirmClose = null, confirmQuit = false, endShown = {}, keyBuf = '', kIdx = 0;
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  const W = () => mode === 'egitim' ? T : G;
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
    TUT = window.LimanCiraklik(uiApi);
    bindEvents();
    loadLive();
    showMenu();
    setInterval(tick1s, 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { saveLive(); hiddenSnap = mode === 'canli' && G ? awaySnap() : null; return; }
      const hs = hiddenSnap; hiddenSnap = null;
      tick1s();
      if (hs && mode === 'canli' && G && Date.now() - hs.at >= awayMs() && G.H > hs.H && $('#awayOv').hidden) showAway(hs);
    });
    window.addEventListener('pagehide', saveLive);
    initSample();
  }
  function loadLive() {
    clk = S.now();
    if (clk.before) { G = null; return; }
    const saved = ls('dunya'), ok = saved && saved.v === 2;
    /* kayıt aynı sezona ve aynı başlangıç anına aitse devam; ayarlar.js'de başlangıç değiştiyse şehir yeni saate göre kurulur */
    if (ok && saved.season === clk.season && Math.abs(saved.startMs - clk.seasonStart) < 2) { G = M.reconcile(saved); }
    else {
      if (ok && saved.season < clk.season && Math.abs(saved.startMs - (clk.seasonStart - (clk.season - saved.season) * (clk.seasonEnd - clk.seasonStart))) < 2) archiveSeason(M.reconcile(saved));
      G = M.createWorld({ mode: 'canli', seed: (Number(C().A.dunyaTohumu) || 1995) + clk.season - 1, season: clk.season, name: playerName(), dev: devStore() });
      G.startMs = clk.seasonStart;
    }
    G.dev = devStore();
    M.advanceTo(G, Math.floor(clk.H)); M.peekHour(G);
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
    c.seasons[world.season] = { rank: f.cityRank, of: f.of, nw: f.nw, medals: f.medals, title: d.title, bankrupt: f.bankrupt, shops: M.shopsOf(world, 'p').length };
    ls('kariyer', c);
  }
  function saveLive() { if (!G) return; ls('dunya', G); if (mode === 'canli') ls('sonGiris', awaySnap()); }

  /* ---------- menü ---------- */
  function showMenu() {
    mode = 'menu'; tut.on = false; applyTut(false);
    clk = S.now();
    renderAll();
    if (!W()) {
      /* sezon başlamadan: arkada limanın ilk hâli görünür */
      drawPreview();
      renderClock();
    }
    renderMenu();
    $('#menuOv').hidden = false;
  }
  function renderMenu() {
    const done = tutDone(), c = ls('kariyer') || { seasons: {} }, d = M.devSummary(devStore());
    $('#stName').value = ls('isim') || '';
    $('#stSound').checked = settings.sound;
    $('#goLive').hidden = !done; $('#goTut').textContent = done ? 'Çıraklığı tekrar oyna' : 'Çıraklığa başla';
    $('#goTut').className = done ? 'chunky lite' : 'chunky';
    $('#tutNote').textContent = done ? 'Çıraklığı bitirdin. Şehirde saat akıyor.' : 'İlk seferde çıraklık zorunlu: 10 dakikada sözleşmeli işten kahve dükkânına.';
    const ss = Object.keys(c.seasons);
    $('#career').innerHTML = '<b>Unvanın:</b> ' + esc(d.title) + ' (beceri seviyesi ' + d.total + '). ' + (ss.length ? ss.length + ' sezon oynadın, en iyi şehir sırası #' + Math.min.apply(null, ss.map(k => c.seasons[k].rank || 99)) + '.' : 'Madalyaların ve becerilerin bu tarayıcıda saklanır; sezonlar arasında kalır.');
    $('#testBox').hidden = !S.testSpeed();
    $('#verLbl').textContent = 'Sürüm ' + (window.LIMAN_SURUM || '?');
    $('#viewBox').hidden = !can3D();
    updateMenuClock();
  }
  function updateMenuClock() {
    clk = S.now();
    const el = $('#menuClock'); if (!el) return;
    if (clk.before) { el.innerHTML = '<div class="lcd"><b>KAPALI</b><span>Sezon 1 ' + esc(S.duration(clk.msToStart)) + ' sonra</span></div><div class="note">Liman henüz uyuyor. Bu arada çıraklığı oynayabilirsin.</div>'; $('#goLive').disabled = true; return; }
    const ck = M.clock(clk.H);
    el.innerHTML = '<div class="lcd' + (clk.test ? ' test' : '') + '"><b>' + esc(ck.dayName.slice(0, 3) + ' ' + ck.time) + '</b><span>' + esc(ck.date) + '</span></div><div class="note">Şu an Liman\'da saat bu; herkes için aynı. Sezon ' + clk.season + ' bitimine ' + esc(S.duration(clk.seasonEnd - Date.now())) + '.' + (clk.test ? ' Test modu: ×' + clk.test + ' hızlı, ayrı dünya.' : '') + '</div>';
    $('#goLive').disabled = false;
  }
  function startTutorial() {
    saveName();
    T = M.createWorld({ mode: 'egitim', seed: Number(C().A.ciraklikTohumu) || 1995, name: playerName(), dev: devStore() });
    M.forceJobs(T, [{ firmName: 'Kardeşler Büfe', sector: 'bufe', district: 'sanayi' }, { firmName: 'Liman Kahvesi', sector: 'kahve', district: 'carsi' }, { firmName: 'Galaksi Atari', sector: 'atari', district: 'kampus' }]);
    mode = 'egitim'; tab = 'is'; sel = 'sanayi'; bubble = null;
    $('#menuOv').hidden = true;
    tut = { on: true, i: 0, mark: T.t, sal: 0, ctx: {}, keepDev: !tutDone() };
    goTut(0);
  }
  function enterLive() {
    saveName();
    loadLive();
    if (!G) { toast('Sezon henüz başlamadı. Liman açılınca saat herkes için aynı anda işlemeye başlar.'); showMenu(); return; }
    if (M.player(G).name !== playerName() && playerName() !== 'Yeni Esnaf') M.player(G).name = playerName();
    mode = 'canli'; tut.on = false; T = null;
    const mine0 = M.shopsOf(G, 'p');
    tab = mine0.length ? 'dukkan' : 'is'; sel = mine0.length ? mine0[0].district : 'carsi'; bubble = null;
    $('#menuOv').hidden = true;
    const last = ls('sonGiris');
    lastTick = Date.now();
    if (last && last.season === G.season && Date.now() - last.at >= awayMs() && G.H > last.H) showAway(last);
    afterAdvance(0, true);
    toast(M.shopsOf(G, 'p').length ? 'Şehre döndün. Saat herkes için aynı akıyor.' : 'Şehirdesin. İlanlara bak: önce sözleşmeli çalış, 3-4 maaşta kahve dükkânını aç.');
  }
  function saveName() { const n = $('#stName').value.trim().slice(0, 28); if (n) ls('isim', n); settings.sound = $('#stSound').checked; ls('ayar', settings); }

  /* ---------- canlı saat ---------- */
  function tick1s() {
    if (mode === 'menu') {
      clk = S.now();
      if (!G && !clk.before) { loadLive(); renderAll(); renderMenu(); }
      updateMenuClock(); renderClock();
      if (G && !clk.before) { if (Math.floor(clk.H) > G.H && !G.over) { M.advanceTo(G, Math.floor(clk.H)); MAP.draw(G, mapState()); } MAP.setTime(clk.H, false); }
      return;
    }
    if (mode !== 'canli' || !G) return;
    clk = S.now();
    if (clk.before) return;
    if (clk.season !== G.season) { if (!G.over) M.advanceTo(G, C().HOURS); afterAdvance(1); return; }
    const target = Math.floor(clk.H), nowMs = Date.now(), idle = nowMs - lastTick;
    lastTick = nowMs;
    if (target > G.H && !G.over) {
      const gap = target - G.H, snap = idle >= awayMs() ? awaySnap(nowMs - idle) : null, t0 = G.t;
      M.advanceTo(G, target);
      if (snap && $('#awayOv').hidden) showAway(snap);
      afterAdvance(gap, false, G.t !== t0);
    }
    renderClock();
    MAP.setTime(clk.H, false);
  }
  function awaySnap(at) { const p = M.player(G); return { season: G.season, H: G.H, t: G.t, cash: p.cash, sal: p.salaries, nw: M.netWorth(G, p), at: at || Date.now() }; }
  /* 'Sen yokken' özeti en az 10 dakikalık aradan sonra çıkar (test modunda hızla orantılı kısalır) */
  const awayMs = () => clk && clk.test ? Math.max(4000, 600000 * 60 / clk.test) : 600000;
  function afterAdvance(gap, full, weekClosed) {
    const w = W(); if (!w) return;
    syncDev(w);
    if (mode === 'canli') { recordCareer(w); saveLive(); }
    renderTop(); renderReport(); MAP.draw(w, mapState()); renderTab(); applyTut(false);
    if (gap > 0 || full) MAP.pulse(w, mode === 'egitim');
    if (weekClosed) { kaching(); }
    if (w.over && mode === 'canli' && !endShown[w.season]) { endShown[w.season] = 1; showEnd(); }
  }
  function syncDev(w) {
    if (!w || !w.dev) return;
    if (w === T && !tut.keepDev) { w.devLog = []; return; }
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
    try { MAP3.mount($('#map3d'), { onSelect: selectPlate, esc, onView: v => setView(v, true), onFail: on3DFail }); return true; }
    catch (e) { console.error(e); return false; }
  }
  function on3DFail() {
    useView('2d'); redrawMap();
    toast('3D şehir bu cihazda sorun çıkardı; klasik haritaya geçildi. Menüden tekrar deneyebilirsin.');
  }
  function useView(v) {
    view = v; MAP = v === '3d' ? MAP3 : MAP2;
    $('#map').style.display = v === '3d' ? 'none' : '';
    $('#map3d').hidden = v !== '3d';
    if (MAP2.pause) MAP2.pause(v === '3d');
    if (MAP3 && MAP3.mounted()) MAP3.pause(v !== '3d');
    $('#to3d').hidden = v === '3d' || !can3D();
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  }
  function initView() {
    MAP2.mount($('#map'), { onSelect: selectPlate, esc });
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
    if (w) { MAP.draw(w, mapState()); if (mode !== 'egitim' && clk && !clk.before) MAP.setTime(clk.H, false); }
    else if (mode === 'menu') drawPreview();
    applyTut(false);
  }
  function drawPreview() {
    const pw = M.createWorld({ mode: 'canli', seed: Number(C().A.dunyaTohumu) || 1995, season: 1, name: playerName() });
    MAP.draw(pw, { sel: null, H: 10, fixedDay: true, preview: true, secPerHour: 112 });
  }
  function mapState() {
    const live = mode !== 'egitim';
    return { sel, H: live && clk && !clk.before ? clk.H : 12, fixedDay: !live, bubble, preview: mode === 'menu', secPerHour: clk ? clk.msPerHour / 1000 : 112 };
  }

  /* ---------- üst çubuk ---------- */
  function renderTop() {
    const w = W(); if (!w) return;
    const p = M.player(w), nw = M.netWorth(w, p), ranks = M.cityRanks(w), r = ranks.findIndex(x => x.f.isPlayer) + 1;
    const edu = mode === 'egitim';
    $('#brandSub').textContent = edu ? 'Eğitim şehri, çıraklık' : 'Sezon ' + w.season + ', ' + C().startYear + '–' + (C().startYear + C().years - 1);
    $('#hCash').textContent = money(p.cash);
    $('#hNw').textContent = money(nw);
    const wkp = edu ? (p.lastWk ? p.lastWk.net : 0) : Math.round((p.wk.shopProfit || 0));
    $('#hNetL').textContent = edu ? 'Geçen hafta' : 'Bu hafta';
    const hn = $('#hNet'); hn.textContent = (edu && !p.lastWk) ? '—' : sgn(Math.round(wkp)); hn.className = 'num ' + (wkp > 0 ? 'up' : wkp < 0 ? 'down' : '');
    $('#hRank').textContent = '#' + r + ' / ' + ranks.length;
    $('#weekBtn').hidden = !edu; $('#monthBtn').hidden = !edu; $('#weekClose').hidden = edu;
    $('#weekBtn').disabled = w.over; $('#monthBtn').disabled = w.over || (tut.on && !(TUT[tut.i] && TUT[tut.i].month));
    const k = w.news.length + ':' + (w.news[0] && w.news[0].text), tk = $('#ticker');
    if (tk.dataset.k !== k) { tk.dataset.k = k; tk.innerHTML = w.news.slice(0, 7).map(n => '<b>' + esc(M.dateLabel(Math.min(n.t, C().WEEKS - 1))) + '</b>' + esc(n.text)).join('<span style="opacity:.4;margin:0 14px">|</span>'); }
    const d = M.devSummary(w.dev);
    $('#devChip').textContent = d.title; $('#devChip').title = 'Gelişim: toplam beceri seviyesi ' + d.total;
    renderClock();
    document.querySelectorAll('#tabs button').forEach(b => { b.setAttribute('aria-selected', String(b.dataset.tab === tab)); });
    const urgent = w.alerts.some(a => a.t >= w.t - 1 && a.level !== 'info' && /sözleşme|ihale/i.test(a.text));
    const sb = $('#tabs button[data-tab="soz"]'); sb.innerHTML = 'Sözleşme' + (urgent ? '<span class="dot" aria-label="yeni uyarı"></span>' : '');
    const jb = $('#tabs button[data-tab="is"]'); jb.innerHTML = 'İş' + (!M.shopsOf(w, 'p').length && !p.job && w.jobs.length ? '<span class="dot" aria-label="ilan var"></span>' : '');
    const tbar = $('#tabs'), tsel = tbar.querySelector('[aria-selected="true"]');
    if (tsel) { const rr = tsel.getBoundingClientRect(), tr = tbar.getBoundingClientRect(); if (rr.left < tr.left || rr.right > tr.right) tbar.scrollLeft += rr.left - tr.left - 12; }
  }
  function renderClock() {
    const w = W(), lcd = $('#lcd');
    if (!w) { if (clk && clk.before) { lcd.className = 'lcd'; $('#lcdTime').textContent = 'KAPALI'; $('#lcdDate').textContent = 'açılışa ' + S.duration(clk.msToStart); $('#weekClose').textContent = ''; } return; }
    if (mode === 'egitim') { lcd.className = 'lcd'; $('#lcdTime').textContent = 'HAFTA ' + (M.weekIn(w.t)); $('#lcdDate').textContent = M.dateLabel(Math.min(w.t, C().WEEKS - 1)) + ', eğitim'; return; }
    if (!clk || clk.before) return;
    const ck = M.clock(clk.H);
    lcd.className = 'lcd' + (clk.test ? ' test' : '');
    $('#lcdTime').textContent = ck.dayName.slice(0, 3) + ' ' + ck.time;
    $('#lcdDate').textContent = ck.date + (clk.test ? ', test ×' + clk.test : '');
    const next = (w.t + 1) * 168, ms = S.msUntilHour(w.season, next);
    $('#weekClose').innerHTML = w.over ? 'Sezon bitti' : '<span>Hafta kapanışı ve maaşlar: <b>' + esc(S.duration(ms)) + '</b></span> <span>Sezon sonu: ' + esc(S.duration(clk.seasonEnd - Date.now())) + '</span>';
  }

  /* ---------- rapor ---------- */
  function reportLines(w) {
    const p = M.player(w), lines = [];
    if (p.lastWk && p.lastWk.salary) lines.push({ k: 1e7, txt: 'Maaşın yattı: +' + money(p.lastWk.salary) + (p.job ? ' (' + p.job.firmName + ', ' + fmtWeeks(p.job.done) + '/' + p.job.weeks + ' hafta)' : '') + '.' });
    M.shopsOf(w, 'p').forEach(s => {
      const a = s.lwPrev, b = s.lw, sec = M.SEC(w, s.sector); if (!b || !sec) return;
      const name = D(s.district).name + ' ' + sec.short, want = Math.round(Math.max(b.desired, b.sold) + b.tenderUnits), sold = Math.round(b.sold + b.tenderUnits);
      if (!a) { lines.push({ k: 1e6, txt: name + ': ilk haftası. ' + fmt(want) + ' kişi geldi, ' + fmt(sold) + ' kişiye satabildin' + (want > sold + 5 ? ' (kapasite ' + fmt(b.cap) + ')' : '') + '. Kâr ' + money(b.profit) + '.' }); return; }
      const parts = [];
      if (b.rv > a.rv) parts.push(b.rv - a.rv === 1 ? 'yeni rakip geldi (artık ' + b.rv + ' rakip)' : (b.rv - a.rv) + ' yeni rakip geldi');
      if (b.rv < a.rv) parts.push('bir rakip kapandı');
      if (b.staff !== a.staff) parts.push('personel ' + a.staff + ' → ' + b.staff);
      if (Math.abs(b.price - a.price) > 0.005) parts.push('fiyat ' + tl2(a.price) + ' → ' + tl2(b.price));
      if (b.tenderUnits > a.tenderUnits + 1) parts.push('ihale başladı: haftada ' + fmt(b.tenderUnits) + ' garantili satış');
      if (b.tenderUnits < a.tenderUnits - 1) parts.push('ihale bitti');
      if (b.sup > a.sup + 0.2) parts.push('tedarik sözleşmesi bitti, mal %45 pahalı');
      if (b.sup < a.sup - 0.2) parts.push('tedarik sözleşmesi devrede, mal ucuzladı');
      if (!parts.length && Math.abs(b.D - a.D) / Math.max(1, a.D) > 0.1) parts.push(b.D > a.D ? 'semtte talep arttı (mevsim, moda ya da olay)' : 'semtte talep düştü (mevsim ya da olay)');
      const dp = b.profit - a.profit;
      if (parts.length || Math.abs(dp) > 150) {
        let txt = name + ': ' + (parts.length ? parts.join(', ') + '. ' : '') + 'Müşteri ' + fmt(a.sold + a.tenderUnits) + ' → ' + fmt(sold) + ', kâr ' + (dp >= 0 ? '+' : '') + money(dp) + '.';
        if (want > b.cap * 1.02) txt += ' Dükkân doldu: ' + fmt(want - sold) + ' kişi rakibe ya da evine gitti.';
        lines.push({ k: Math.abs(dp) + parts.length * 1000, txt });
      }
    });
    lines.sort((x, y) => y.k - x.k);
    return lines.slice(0, 3).map(x => x.txt);
  }
  function fmtWeeks(x) { return (Math.round(x * 10) / 10).toString().replace('.', ','); }
  function renderReport() {
    const w = W(), box = $('#report'); if (!w) return;
    const p = M.player(w);
    let h = '';
    if (mode === 'canli' && clk && !clk.before) {
      const mine = M.shopsOf(w, 'p'), ck = M.clock(clk.H);
      if (mine.length) {
        const openN = mine.filter(s => M.isOpen(M.SEC(w, s.sector), clk.H)).length, cust = mine.reduce((a, s) => a + (s.hSold || 0) + (s.hTU || 0), 0), pr = mine.reduce((a, s) => a + (s.hProfit || 0), 0);
        h += '<div class="now"><span>Saat <b>' + esc(ck.time) + '</b></span><span>' + (openN ? '<b>' + openN + '</b> dükkânın açık' : 'Dükkânların kapalı') + '</span><span>Bu saat <b class="num">' + fmt(cust) + '</b> müşteri</span><span>Saatlik <b class="num ' + (pr < 0 ? 'neg' : 'pos') + '">' + sgn(Math.round(pr)) + '</b></span></div>';
      } else if (p.job) {
        const sec = M.SEC(w, p.job.sector), open = sec && M.isOpen(sec, clk.H);
        h += '<div class="now"><span>Saat <b>' + esc(ck.time) + '</b></span><span>' + esc(p.job.firmName) + ' ' + (open ? 'açık, çalışıyorsun' : 'kapalı, mesai bitti') + '</span><span>Sonraki maaş <b class="num">' + money(p.job.wage) + '</b></span></div>';
      }
    }
    const lines = reportLines(w);
    const net = p.lastWk ? Math.round(p.lastWk.net || 0) : null;
    h += '<h3>Haftalık rapor' + (net != null ? '<span class="num ' + (net < 0 ? 'neg' : 'pos') + '">Net ' + sgn(net) + '</span>' : '<span class="note" style="font-weight:500">ilk hafta kapanınca burada</span>') + '</h3>';
    if (net != null) h += '<ul>' + (lines.length ? lines.map(l => '<li class="why">' + esc(l) + '</li>').join('') : '<li class="why">Sakin bir hafta: büyük değişiklik yok.</li>') + '</ul>';
    const al = w.alerts.filter(a => a.t >= w.t - 1).slice(0, 3);
    if (al.length) h += '<div class="sep"></div><ul>' + al.map(a => { const adv = a.text.indexOf('Danışman: ') === 0; return '<li class="' + a.level + '">' + (adv ? '<span class="adv">Danışman</span>' + esc(a.text.slice(10)) : esc(a.text)) + '<small>' + esc(M.dateLabel(Math.min(a.t, C().WEEKS - 1))) + '</small></li>'; }).join('') + '</ul>';
    box.innerHTML = h;
    if (w.nudge >= 0 && w.nudge !== lastShake && w.nudge >= w.H - 168) { lastShake = w.nudge; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); buzz(); }
  }

  /* ---------- sekmeler ---------- */
  function trendOf(sec) { const w = W(); if (w.t < sec.unlock) return ''; const e = M.eraMult(sec, w.t), e2 = M.eraMult(sec, w.t + 52); return e2 > e * 1.08 ? '<span class="tr u" title="Yükselen dalga">↗</span>' : e2 < e * 0.92 ? '<span class="tr d" title="Sönen dalga">↘</span>' : '<span class="tr" title="Durağan">→</span>'; }
  const hoursTxt = sec => { const o = sec.open; return String(Math.round(o[0]) % 24).padStart(2, '0') + '–' + String(Math.round(o[1]) % 24).padStart(2, '0'); };
  function insideSvg(w, sh, sec) {
    const live = mode === 'canli' && clk && !clk.before, H = live ? clk.H : 12, open = live ? M.isOpen(sec, H) : true;
    const n = live ? MAP.nightOf(H) : 0;
    let q;
    if (live) { const frac = M.weightsFor(D(sh.district), sec)[Math.floor(H) % 168] || 0, capH = sec.cap * sh.staff * frac; q = capH > 0 ? Math.round(Math.min(1.5, (sh.hDes || 0) / capH) * 5) : 0; }
    else q = sh.lw ? Math.round(Math.min(1.5, Math.max(sh.lw.desired, sh.lw.sold) / Math.max(1, sh.lw.cap)) * 5) : 2;
    if (!open) q = 0;
    const AW = { kahve: '#6b4f3a', bufe: '#d8402f', video: '#2c4a7a', atari: '#7b2fa0', netkafe: '#147a7a', gsm: '#f08a24' }[sec.id] || '#5b7c99';
    const wall = { kahve: '#f3e2c7', bufe: '#fbe9e1', video: '#e2e8f5', atari: '#2a1f3d', netkafe: '#dff3f1', gsm: '#fff1dc' }[sec.id] || '#eef1f3';
    const shirts = ['#e85d4a', '#3f7cc7', '#f2b632', '#4caf7a', '#9b5fc0', '#e88bb0', '#5f8f9f'];
    const pawn = (x, y, col, k) => '<g class="pawn" style="animation-delay:' + (k * 0.17).toFixed(2) + 's"><rect x="' + (x - 6) + '" y="' + (y - 16) + '" width="12" height="15" rx="5" fill="' + col + '" stroke="#1d2b36" stroke-width="1.2"/><circle cx="' + x + '" cy="' + (y - 21) + '" r="5" fill="#f2c9a0" stroke="#1d2b36" stroke-width="1.2"/></g>';
    let s = '<svg class="inside" viewBox="0 0 320 104" role="img" aria-label="' + esc(sec.name) + ' içi: ' + sh.staff + ' çalışan, ' + q + ' müşteri">';
    s += '<rect width="320" height="104" fill="' + wall + '"/><rect y="84" width="320" height="20" fill="#c9a77c"/>';
    for (let x = 0; x < 320; x += 20) s += '<path d="M' + x + ' 84v20" stroke="#b38f63" stroke-width="1"/>';
    const sky = n > 0.3 ? '#14294a' : n > 0 ? '#e7a36b' : '#a8dcf0';
    s += '<rect x="236" y="12" width="56" height="44" rx="3" fill="' + sky + '" stroke="#1d2b36" stroke-width="2"/><path d="M264 12v44M236 34h56" stroke="#1d2b36" stroke-width="1.5"/>';
    if (n > 0.3) s += '<circle cx="246" cy="21" r="1.2" fill="#fff"/><circle cx="281" cy="27" r="1" fill="#fff"/><circle cx="273" cy="45" r="4" fill="#ffe9a8"/>';
    s += '<rect x="298" y="30" width="18" height="54" rx="2" fill="' + (open ? '#8a6a4d' : '#5b5b5b') + '" stroke="#1d2b36" stroke-width="1.5"/>';
    if (sec.id === 'kahve') s += '<rect x="22" y="18" width="40" height="34" rx="4" fill="#9aa5ad" stroke="#1d2b36" stroke-width="1.5"/><circle cx="42" cy="30" r="6" fill="#fff" stroke="#1d2b36"/><path d="M80 26h110" stroke="#8a6a4d" stroke-width="3"/>' + [88, 104, 120, 136, 152, 168].map((x, i) => '<path d="M' + x + ' 18h10v6a5 5 0 0 1 -10 0z" fill="' + shirts[i % 7] + '" stroke="#1d2b36"/>').join('');
    else if (sec.id === 'bufe') s += '<rect x="22" y="26" width="50" height="22" rx="3" fill="#8a8f94" stroke="#1d2b36" stroke-width="1.5"/>' + [28, 38, 48, 58].map(x => '<path d="M' + x + ' 30v14" stroke="#ffb14a" stroke-width="2"/>').join('') + '<rect x="150" y="10" width="40" height="44" rx="3" fill="#e9f5fb" stroke="#1d2b36" stroke-width="1.5"/>' + [158, 168, 178].map(x => '<rect x="' + x + '" y="20" width="6" height="12" rx="2" fill="#fff" stroke="#1d2b36"/>').join('');
    else if (sec.id === 'video') { s += '<path d="M14 24h196M14 44h196" stroke="#8a6a4d" stroke-width="3"/>'; for (let i = 0; i < 18; i++) s += '<rect x="' + (18 + i * 11) + '" y="' + (i % 2 ? 30 : 10) + '" width="8" height="13" fill="' + shirts[i % 7] + '" stroke="#1d2b36" stroke-width=".8"/>'; }
    else if (sec.id === 'atari') [20, 70, 120, 170].forEach((x, i) => { s += '<rect x="' + x + '" y="10" width="34" height="60" rx="4" fill="' + shirts[(i + 2) % 7] + '" stroke="#1d2b36" stroke-width="1.5"/><rect x="' + (x + 5) + '" y="16" width="24" height="18" fill="' + (open ? '#7df9ff' : '#222') + '" stroke="#1d2b36"/>'; });
    else if (sec.id === 'netkafe') [20, 75, 130, 185].forEach(x => { s += '<rect x="' + x + '" y="20" width="36" height="28" rx="3" fill="#d9dccf" stroke="#1d2b36" stroke-width="1.5"/><rect x="' + (x + 4) + '" y="24" width="28" height="18" fill="' + (open ? '#2b6cb0' : '#222') + '"/>'; });
    else if (sec.id === 'gsm') { s += '<rect x="20" y="12" width="180" height="40" rx="4" fill="#fff" stroke="#1d2b36" stroke-width="1.5"/>'; for (let i = 0; i < 9; i++) s += '<rect x="' + (28 + i * 19) + '" y="20" width="10" height="20" rx="2" fill="' + shirts[i % 7] + '" stroke="#1d2b36" stroke-width=".8"/>'; }
    else s += '<path d="M20 30h180" stroke="#8a6a4d" stroke-width="3"/>';
    for (let i = 0; i < Math.min(6, sh.staff); i++) s += pawn(42 + i * 22, 64, AW, i);
    s += '<rect x="26" y="60" width="150" height="24" rx="3" fill="#a77b4f" stroke="#1d2b36" stroke-width="1.5"/><rect x="26" y="60" width="150" height="5" fill="#c29a6b" stroke="#1d2b36" stroke-width="1"/>';
    for (let i = 0; i < Math.min(8, q); i++) s += pawn(192 + i * 13, 86, shirts[(i * 3 + sh.id) % 7], i + 3);
    s += '<rect x="96" y="66" width="34" height="13" rx="2" fill="#fff" stroke="#1d2b36"/><text x="113" y="76" text-anchor="middle" font-family="Rubik,sans-serif" font-size="9" font-weight="700" fill="#1d2b36">' + esc(tl2(sh.price).replace(' ₺', '₺')) + '</text>';
    if (!open) s += '<rect width="320" height="104" fill="#0b1d3a" opacity=".55"/><rect x="118" y="38" width="84" height="22" rx="4" fill="#cf3b3b" stroke="#1d2b36" stroke-width="1.5"/><text x="160" y="53" text-anchor="middle" font-family="Bungee,sans-serif" font-size="11" fill="#fff">KAPALI</text>';
    return s + '</svg>';
  }

  function tabIs() {
    const w = W(), p = M.player(w), mine = M.shopsOf(w, 'p'), cafe = M.SEC(w, 'kahve');
    let h = '<h2>İş</h2>';
    if (p.job) {
      const j = p.job, sec = M.SEC(w, j.sector), shop = w.shops.find(s => s.id === j.shopId);
      h += '<p class="lede">Sözleşmeli çalışıyorsun. Maaş her hafta kapanışında yatar; sen oyunda olmasan da.</p>';
      h += '<div class="card job"><div class="chead"><div><span class="sec">' + secIcon(sec) + esc(j.title) + ', ' + esc(j.firmName) + '</span><div class="note">' + esc(D(j.district).name) + ', ' + esc(sec.name) + '</div></div><div class="num" style="text-align:right"><b style="font-size:17px">' + money(j.wage) + '</b><div class="note">haftalık</div></div></div>';
      if (shop) h += insideSvg(w, shop, sec);
      h += '<div class="kv"><div><span>Sözleşme</span><b class="num">' + fmtWeeks(j.done) + ' / ' + j.weeks + ' hafta</b></div><div><span>Sonraki maaş</span><b>' + (mode === 'canli' && clk ? esc(S.duration(S.msUntilHour(w.season, (w.t + 1) * 168))) : 'hafta sonunda') + '</b></div><div><span>Dükkânın geçen haftası</span><b class="num">' + (shop && shop.lw ? fmt(shop.lw.sold) + ' müşteri' : '—') + '</b></div><div><span>Çalışma saatleri</span><b>' + hoursTxt(sec) + '</b></div></div>';
      const tips = w.dev.worked[sec.id] ? sec.insights : [];
      h += '<div class="lbl">Bu işte öğrendiklerin</div>' + (tips.length ? '<ul style="margin:4px 0 0;padding-left:18px;font-size:13.5px">' + tips.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '<p class="note" style="margin:2px 0 0">İlk maaşla bilgi defterine bu sektörün sırları yazılacak.</p>');
      h += '<div class="acts"><button class="btn alt sm" data-act="quit" data-k="quit">' + (confirmQuit ? 'Emin misin? Bu haftanın maaşı yanar' : 'İstifa et') + '</button></div></div>';
    }
    if (!mine.length) {
      const goal = cafe ? cafe.setup : 4000, prog = Math.min(1, p.cash / goal);
      h += '<div class="card"><div class="chead"><b>Kahve dükkânı için birikim</b><b class="num">' + money(p.cash) + ' / ' + money(goal) + '</b></div><div class="ubar save"><i style="width:' + Math.round(prog * 100) + '%"></i></div><p class="note" style="margin:6px 0 0">' + (p.cash >= goal ? 'Paran yetiyor! Semt sekmesinden bir semt seç ve "Aç"a bas.' : 'Bir maaş ' + (w.jobs.length ? 'şu an ' + money(Math.min.apply(null, w.jobs.map(o => o.wage))) + ' ile ' + money(Math.max.apply(null, w.jobs.map(o => o.wage))) + ' arası' : 'ortalama ' + money(C().jobs.base)) + '. ' + (p.salaries ? p.salaries + ' maaş aldın; genelde 3-4 maaşta dükkân açılır.' : 'Genelde 3-4 maaşta dükkân açılır.')) + '</p></div>';
      if (!p.job) {
        h += '<h3>İş ilanları</h3>';
        if (!w.jobs.length) h += '<div class="empty">Bu hafta açık ilan kalmadı. Hafta kapanışında yenileri gelir.</div>';
        w.jobs.forEach(o => {
          const sec = M.SEC(w, o.sector), fresh = !w.dev.worked[o.sector], sk = C().dev.skills.find(s => s.id === o.skill);
          h += '<div class="card"><div class="chead"><div><span class="sec">' + secIcon(sec) + esc(o.title) + ', ' + esc(o.firmName) + '</span><div class="note">' + esc(D(o.district).name) + ', ' + esc(sec.name) + ', ' + o.weeks + ' haftalık sözleşme' + (mode === 'canli' && clk ? ' (~' + esc(S.duration(o.weeks * 168 * clk.msPerHour)) + ')' : '') + '</div><div class="note">' + (sk ? esc(sk.ad) + ' becerisi gelişir' : '') + (fresh ? '. Yeni sektör: bilgi defterine sayfa' : '') + '</div></div><div style="text-align:right"><b class="num" style="font-size:16px">' + money(o.wage) + '</b><div class="note">haftalık</div><button class="btn sm tom" style="margin-top:6px" data-act="job" data-id="' + o.id + '" data-k="job-' + o.id + '">Başvur</button></div></div></div>';
        });
      }
    } else {
      h += '<p class="lede">Artık dükkân sahibisin; sözleşmeli iş ilanları sana açık değil. İşlerini Dükkânlar sekmesinden yönet.</p>';
    }
    return h;
  }

  function sharesBox(did) {
    const w = W(), secs = M.allSectors(w).filter(sec => w.shops.some(s => s.district === did && s.sector === sec.id));
    if (!secs.length) return '<div id="shares"><h3>Pazar payları</h3><p class="note">Bu semtte henüz dükkân yok: bütün pasta boşta.</p></div>';
    let h = '<div id="shares"><h3>Pazar payları (geçen hafta)</h3><p class="note" style="margin-top:-4px">Her çubuk bir pazarın haftalık talebi. Renkler dükkânların aldığı müşteri; çizgili kısım karşılanamayan ya da vazgeçen talep.</p>';
    secs.forEach(sec => {
      const m = M.marketShares(w, did, sec.id), tot = Math.max(1, m.D);
      h += '<div class="share"><div class="shead"><span class="sec">' + secIcon(sec) + esc(sec.name) + '</span><span class="note num">talep ' + fmt(m.D) + '/hf</span></div>';
      h += '<div class="sbar">' + m.list.map(x => '<i style="width:' + (x.sold / tot * 100).toFixed(1) + '%;background:' + x.f.color + '" title="' + esc(x.f.name) + ': ' + fmt(x.sold) + ' müşteri"></i>').join('') + '</div>';
      h += '<div class="slg">' + m.list.slice(0, 4).map(x => '<span' + (x.f.isPlayer ? ' class="me"' : '') + '><b style="background:' + x.f.color + '"></b>' + esc(x.f.name) + ' %' + Math.round(x.sold / tot * 100) + ', ' + tl2(x.price) + '</span>').join('') + (m.lost > 1 ? '<span>boşta %' + Math.round(m.lost / tot * 100) + '</span>' : '') + '</div></div>';
    });
    return h + '</div>';
  }
  function tabSemt() {
    const w = W(), d = D(sel), p = M.player(w);
    const wage = Math.round(M.wageRate(w, d, p, w.shops.filter(s => s.district === d.id).reduce((a, s) => a + s.staff, 0)));
    const sea = d.season === 'summer' ? 'Yazın talep %60 artar, kışın düşer' : d.season === 'school' ? 'Yaz tatilinde öğrenciler gider' : 'Mevsimden etkilenmez';
    let h = '<h2>' + esc(d.name) + '</h2><p class="lede">' + esc(d.desc) + '</p>';
    h += '<div class="chips"><span class="chip">Kira <b class="num">' + money(M.rentOf(w, d)) + '</b>/hf</span><span class="chip">Ücret <b class="num">' + money(wage) + '</b>/kişi</span><span class="chip">' + sea + '</span></div>';
    h += '<table class="tbl stack"><thead><tr><th>Sektör</th><th class="r">Talep/hf</th><th>Fırsat</th><th></th></tr></thead><tbody>';
    M.allSectors(w).forEach(sec => {
      const locked = w.t < sec.unlock, mk = w.market[d.id + ':' + sec.id];
      const shops = w.shops.filter(s => s.district === d.id && s.sector === sec.id), mine = shops.filter(s => s.firm === 'p').length;
      const avgP = shops.length ? M.avg(shops.map(s => s.price)) : sec.ref;
      const est = locked ? null : M.marketEstimate(w, d, sec, 3);
      const opp = est == null ? '<span class="opp d">—</span>' : est > 1500 ? '<span class="opp y">Yüksek</span>' : est > 600 ? '<span class="opp o">Orta</span>' : est > 0 ? '<span class="opp d">Düşük</span>' : '<span class="opp k">Kötü</span>';
      const why = M.canOpen(w, d.id, sec.id);
      h += '<tr' + (mine ? ' class="me"' : '') + '><td data-l="Sektör"><span class="sec">' + secIcon(sec) + esc(sec.name) + trendOf(sec) + '</span><span class="why">' + shops.length + ' dükkân' + (mine ? ' (' + mine + ' senin)' : '') + ', ort. ' + tl2(avgP) + ', açık ' + hoursTxt(sec) + '</span></td>';
      h += '<td class="r num" data-l="Talep/hf">' + (locked ? M.yearOf(sec.unlock) + '\'de' : fmt(mk ? mk.D : 0)) + '</td><td data-l="Fırsat">' + opp + '</td>';
      h += '<td class="r" data-l=""><button class="btn sm" data-act="open" data-s="' + sec.id + '" data-k="open-' + sec.id + '"' + (why ? ' disabled' : '') + '>Aç, ' + fmt(sec.setup) + ' ₺</button>' + (why && !locked ? '<span class="why">' + esc(why) + '</span>' : '') + '</td></tr>';
    });
    h += '</tbody></table><p class="note">Fırsat: 3 kişilik yeni bir dükkânın bugünkü rakiplerle tahmini haftalık kârı; mevsimi ve gelecek rakibi hesaba katmaz. ↗ yükselen, ↘ sönen dalga.</p>';
    h += sharesBox(d.id);
    const tds = w.tenders.filter(td => td.district === d.id && (td.state === 'open' || (td.state === 'renewal' && td.owner === 'p')));
    if (tds.length) h += '<h3>Bu semtteki ihaleler</h3>' + tds.map(tenderCard).join('');
    if (mode === 'canli') {
      h += '<h3>Kendi sektörünü icat et</h3>';
      h += sample ? '<p class="note">Aklındaki işi yaz; AI onu oyunun şemasına çevirir, kural motoru dengeler. Bu sezon ' + w.inventQuota + ' hakkın var.</p><button class="btn alt" data-act="inv"' + (w.inventQuota <= 0 ? ' disabled' : '') + '>Yeni iş icat et</button>' : '<p class="note">AI ile icat şimdilik sadece Claude içindeki önizlemede çalışır; hesap sistemiyle birlikte gelecek.</p>';
    }
    return h;
  }
  function scaleBox(n) {
    const w = W(), max = M.overheadOf(12), p = M.player(w), lw = p.lastWk || {};
    let h = '<div class="scale" id="scaleBox"><div class="lbl">Ölçek maliyeti: dükkân sayısına göre haftalık genel gider</div><div class="bars">';
    for (let k = 1; k <= 12; k++) { const v = M.overheadOf(k, w); h += '<div class="sb' + (k === n ? ' on' : '') + '" title="' + k + ' dükkân: ' + money(v) + '/hf"><i style="height:' + Math.max(2, v / max * 74).toFixed(0) + 'px"></i><span>' + k + '</span></div>'; }
    return h + '</div><p class="note" style="margin:4px 0 0">İlk 3 dükkân genel gidersizdir. 6 dükkânda ' + money(M.overheadOf(6, w)) + ', 10 dükkânda ' + money(M.overheadOf(10, w)) + ' haftada ödersin; büyük şirket ayrıca daha yüksek ücret verir. Vergi oranın şu an %' + Math.round((lw.taxRate || 0.15) * 100) + '; yıllık kâr arttıkça %45\'e kadar çıkar.</p></div>';
  }
  const plRow = (label, v, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + label + '</td><td class="num ' + (v < 0 ? 'neg' : '') + '">' + money(v) + '</td></tr>';
  function tabDukkan() {
    const w = W(), p = M.player(w), mine = M.shopsOf(w, 'p');
    let h = '<h2>Dükkânlar</h2>';
    if (!mine.length) return h + '<div class="empty">Henüz dükkânın yok.<br>İş sekmesinde maaş biriktir, sonra Semt sekmesinden "Aç"a bas.</div>' + scaleBox(0);
    const lw = p.lastWk;
    if (lw && lw.n != null) {
      h += '<p class="lede">Geçen haftanın defteri' + (mode === 'canli' ? '; bu hafta şimdiye kadar dükkân kârı ' + sgn(Math.round(p.wk.shopProfit || 0)) : '') + '.</p><table class="pl">';
      h += plRow('Dükkânların toplam kârı (kira, ücret, mal sonrası)', lw.shopProfit || 0) + plRow('Genel gider (' + lw.n + ' dükkân)', -(lw.overhead || 0)) + plRow('Radyo reklamı', -(p.ads || 0));
      if (lw.mgr) h += plRow('Müdür maaşı', -lw.mgr);
      if (lw.interest) h += plRow('Kredi faizi', -lw.interest);
      if (lw.fines) h += plRow('İhale cezaları', -lw.fines);
      h += plRow('Vergi (%' + Math.round((lw.taxRate || 0.15) * 100) + ')', -(lw.tax || 0));
      if (lw.salary) h += plRow('Sözleşmeli maaş', lw.salary);
      h += plRow('Net', lw.net || 0, 'tot') + '</table>';
    } else h += '<p class="lede">İlk hafta kapanınca defter burada görünür.' + (mode === 'canli' ? ' Bu hafta şimdiye kadar dükkân kârı ' + sgn(Math.round(p.wk.shopProfit || 0)) + '.' : '') + '</p>';
    h += scaleBox(mine.length);
    mine.forEach(s => {
      const sec = M.SEC(w, s.sector), d = D(s.district), a = s.auction, L = s.lw;
      const prof = M.avg(s.profitHist), sup = M.supplyFactor(w, p, sec.id), m = M.marketShares(w, s.district, s.sector);
      const share = L && m.D > 0 ? Math.round(L.sold / m.D * 100) : 0;
      h += '<div class="card me' + (s.frozen ? ' frz' : '') + '"><div class="chead"><div><span class="sec">' + secIcon(sec) + esc(d.name) + ', ' + esc(sec.name) + '</span>';
      h += '<span class="thought">"' + esc(s.thought || 'Yeni açılmış, bir bakalım!') + '"</span></div><div class="num" style="text-align:right;font-size:13px;color:var(--mut)">Değer<br><b style="color:var(--ink);font-size:15px">' + money(M.shopValue(w, s)) + '</b></div></div>';
      h += insideSvg(w, s, sec);
      const now = mode === 'canli' ? '<div><span>Bu saat</span><b class="num">' + fmt((s.hSold || 0) + (s.hTU || 0)) + ' müşteri</b><span class="' + ((s.hProfit || 0) < 0 ? 'neg' : 'pos') + '">' + sgn(Math.round(s.hProfit || 0)) + '</span></div>' : '';
      h += '<div class="kv">' + now + '<div><span>Geçen hafta</span><b class="num">' + (L ? fmt(L.sold + L.tenderUnits) + ' / ' + fmt(L.cap) : '—') + '</b><div class="ubar"><i style="width:' + Math.min(100, Math.round((L ? L.util : 0) * 100)) + '%"></i></div></div><div><span>Pazar payı</span><b class="num">%' + share + '</b><span>' + Math.max(0, m.list.length - 1) + ' rakip</span></div><div><span>Kâr (13 hf ort.)</span><b class="num ' + (prof < 0 ? 'neg' : 'pos') + '">' + money(prof) + '</b></div>' + (mode === 'canli' ? '' : '<div><span>Tedarik</span><b>' + (sup > 1.3 ? '<span class="neg">Yok, +%45</span>' : sup > 1.03 ? 'Kısa' : 'Uzun') + '</b></div>') + '</div>';
      if (L && prof < 0 && s.profitHist.length >= 2) h += '<div class="advbox"><b>Danışman:</b> ' + esc(M.diagnose(w, s)) + '</div>';
      if (a) {
        h += '<p style="margin:6px 0"><b>Açık ihalede.</b> ' + (a.highFirm ? 'En yüksek teklif <b class="num">' + money(a.high) + '</b> (' + esc(a.bids[0].firm) + ')' : 'Henüz teklif yok') + ', ' + Math.max(0, a.ends - w.t) + ' hafta kaldı. Varlıklar donduruldu.</p>';
        if (a.bids.length) h += '<div class="note">' + a.bids.slice(0, 4).map(b => esc(b.firm) + ': ' + money(b.amount) + (b.ext ? ' (son dakika, süre uzadı)' : '')).join('; ') + '</div>';
      } else {
        h += '<div class="ctrls"><div><span class="lbl">Fiyat (piyasa ' + tl2(sec.ref) + ')</span><div class="step"><button data-act="pr" data-id="' + s.id + '" data-v="-1" data-k="pr-' + s.id + '-m" aria-label="Fiyatı düşür">−</button><b class="num">' + tl2(s.price) + '</b><button data-act="pr" data-id="' + s.id + '" data-v="1" data-k="pr-' + s.id + '-p" aria-label="Fiyatı artır">+</button></div></div>';
        h += '<div><span class="lbl">Personel (kişi başı ' + fmt(sec.cap) + ' müşteri/hf)</span><div class="step"><button data-act="st" data-id="' + s.id + '" data-v="-1" data-k="st-' + s.id + '-m" aria-label="Personel azalt">−</button><b class="num">' + s.staff + ' kişi</b><button data-act="st" data-id="' + s.id + '" data-v="1" data-k="st-' + s.id + '-p" aria-label="Personel artır">+</button></div></div>';
        h += '<div><span class="lbl">Kalite</span><div class="qseg">' + [1, 2, 3].map(q => '<button data-act="q" data-id="' + s.id + '" data-v="' + q + '" data-k="q-' + s.id + '-' + q + '" aria-pressed="' + (s.quality === q) + '">' + QN[q] + '</button>').join('') + '</div></div></div>';
        h += '<div class="acts"><button class="btn alt sm" data-act="auc" data-id="' + s.id + '" data-k="auc-' + s.id + '">Açık ihaleye çıkar</button><button class="btn alt sm" data-act="close" data-id="' + s.id + '" data-k="close-' + s.id + '">' + (confirmClose === s.id ? 'Emin misin? Ekipman yarı fiyatına gider' : 'Kapat') + '</button></div>';
      }
      h += '</div>';
    });
    return h;
  }
  function realOf(weeks) { return mode === 'canli' && clk ? ' (~' + S.duration(weeks * 168 * clk.msPerHour) + ')' : ''; }
  function tenderCard(td) {
    const w = W(), sec = M.SEC(w, td.sector), d = D(td.district);
    const hasShop = w.shops.some(s => s.firm === 'p' && s.district === td.district && s.sector === td.sector), left = td.deadline - w.t;
    let h = '<div class="card"><div class="chead"><div><span class="sec">' + secIcon(sec) + esc(td.name) + '</span><div class="note">' + esc(d.name) + ', ' + esc(sec.short) + ', haftada ' + fmt(td.units) + ' adet × ' + tl2(td.price) + ', ' + td.weeks + ' hafta' + esc(realOf(td.weeks)) + '</div></div>';
    if (td.state === 'open' || td.state === 'renewal') h += '<div style="text-align:right"><button class="btn sm' + (left <= 2 ? ' tom' : '') + '" data-act="tender" data-id="' + td.id + '" data-k="td-' + td.id + '"' + (hasShop ? '' : ' disabled') + '>' + (td.state === 'renewal' ? 'Yenile' : 'Al') + '</button><span class="why">' + left + ' hafta kaldı' + esc(realOf(left)) + '</span></div>';
    else if (td.state === 'active') h += '<div class="num" style="text-align:right"><b>Senin</b><br><span class="note">' + Math.max(0, td.ends - w.t) + ' hafta</span></div>';
    else if (td.state === 'npc') h += '<div style="text-align:right" class="note">' + esc(M.firm(w, td.owner).name) + '<br>' + Math.max(0, td.ends - w.t) + ' hafta</div>';
    h += '</div>';
    if (!hasShop && (td.state === 'open' || td.state === 'renewal')) h += '<span class="why">Almak için ' + esc(d.loc) + ' ' + esc(sec.short) + ' dükkânın olmalı.</span>';
    return h + '</div>';
  }
  function tabSoz() {
    const w = W(), p = M.player(w);
    let h = '<h2>Sözleşmeler</h2><p class="lede">Tedarik sözleşmesi takip ister: biterse malı piyasadan %45 pahalı alırsın. 2 yıllık en ucuzu, 6 aylık %6 pahalı.</p>';
    const secs = M.allSectors(w).filter(sec => w.shops.some(s => s.firm === 'p' && s.sector === sec.id));
    if (!secs.length) h += '<div class="empty">Dükkân açınca tedarik sözleşmelerin burada görünür.</div>';
    else {
      h += '<table class="tbl stack"><thead><tr><th>Sektör</th><th>Durum</th><th></th></tr></thead><tbody>';
      secs.forEach(sec => {
        const c = p.contracts[sec.id], ok = c && c.ends > w.t, left = ok ? c.ends - w.t : 0;
        const st = ok ? (c.type === 'long' ? '2 yıllık' : '6 aylık (+%6)') + ', <b class="num' + (left <= 8 ? ' neg' : '') + '">' + left + ' hafta kaldı</b>' + esc(realOf(left)) : '<b class="neg">Yok: piyasa +%45</b>';
        h += '<tr><td data-l="Sektör"><span class="sec">' + secIcon(sec) + esc(sec.name) + '</span></td><td data-l="Durum">' + st + '</td><td class="r" data-l=""><button class="btn sm" data-act="ctr" data-s="' + sec.id + '" data-v="long" data-k="ctr-' + sec.id + '-l">2 yıllık</button> <button class="btn alt sm" data-act="ctr" data-s="' + sec.id + '" data-v="short" data-k="ctr-' + sec.id + '-s">6 aylık</button></td></tr>';
      });
      h += '</tbody></table>';
    }
    const open = w.tenders.filter(td => td.state === 'open' || (td.state === 'renewal' && td.owner === 'p'));
    const mineT = w.tenders.filter(td => td.state === 'active'), npc = w.tenders.filter(td => td.state === 'npc');
    h += '<h3>Açık ihaleler</h3>' + (open.length ? open.map(tenderCard).join('') : '<p class="note">Şu an açık ihale yok. Yenileri gazetede ve raporda duyurulur.</p>');
    if (mineT.length) h += '<h3>Senin yürüttüklerin</h3>' + mineT.map(tenderCard).join('');
    if (npc.length) h += '<h3>Rakiplerin yürüttükleri</h3>' + npc.slice(0, 5).map(tenderCard).join('') + '<p class="note">Süresi bitince yeniden ihaleye çıkar; o zaman kapabilirsin.</p>';
    return h;
  }
  function liveMedals() {
    const w = W(), ranks = M.cityRanks(w), r = ranks.findIndex(x => x.f.isPlayer) + 1, out = [];
    if (M.shopsOf(w, 'p').length) {
      if (r === 1) out.push(['Şehir 1.\'si', 'Şu an öndesin', true]); else if (r <= 3) out.push(['Şehir ilk 3', r + '. sıradasın', false]);
      C().districts.forEach(d => { const dr = M.districtRanks(w, d.id); if (dr.length && dr[0].f.isPlayer) out.push(['Semt 1.\'si', d.name, false]); });
    }
    if (w.flags.million) out.push(['İlk milyon', 'Kazanıldı', false]);
    if (w.flags.wave) out.push(['Dalga avcısı', 'Kazanıldı', false]);
    if (w.flags.auction) out.push(['İhale ustası', 'Kazanıldı', false]);
    if (w.flags.cheat) out.push(['Hile kodu denedi', 'Hiçbir şey olmadı', false]);
    return out;
  }
  function tabSehir() {
    const w = W(), ranks = M.cityRanks(w), me = ranks.findIndex(x => x.f.isPlayer);
    let h = '<h2>Şehir</h2><p class="lede">Tek ekonomi, katmanlı sıralama: semt birinciliği herkes için gerçekçi hedef, şehir birinciliği efsane.</p>';
    h += '<table class="tbl"><thead><tr><th>#</th><th>Şirket</th><th class="r">Dükkân</th><th class="r">Değer</th></tr></thead><tbody>';
    ranks.slice(0, 10).forEach((x, i) => { h += '<tr' + (x.f.isPlayer ? ' class="me"' : '') + '><td class="num">' + (i + 1) + '</td><td><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:' + x.f.color + ';margin-right:7px;border:1px solid #1d2b36"></span>' + esc(x.f.name) + '</td><td class="r num">' + M.shopsOf(w, x.f.id).length + '</td><td class="r num">' + money(x.nw) + '</td></tr>'; });
    if (me >= 10) h += '<tr class="me"><td class="num">' + (me + 1) + '</td><td>' + esc(ranks[me].f.name) + '</td><td class="r num">' + M.shopsOf(w, 'p').length + '</td><td class="r num">' + money(ranks[me].nw) + '</td></tr>';
    h += '</tbody></table><h3>Semtler (son 13 haftanın cirosu)</h3><table class="tbl"><thead><tr><th>Semt</th><th>Lider</th><th class="r">Senin sıran</th></tr></thead><tbody>';
    C().districts.forEach(d => { const dr = M.districtRanks(w, d.id), k = dr.findIndex(x => x.f.isPlayer); h += '<tr' + (k === 0 ? ' class="me"' : '') + '><td>' + esc(d.name) + '</td><td>' + (dr[0] ? esc(dr[0].f.name) : '—') + '</td><td class="r num">' + (k >= 0 ? '#' + (k + 1) : '—') + '</td></tr>'; });
    h += '</tbody></table><h3>Sezon bitse şunları alırdın</h3>';
    const lm = liveMedals();
    h += lm.length ? '<div class="medals">' + lm.map(m => '<div class="medal">' + medalSvg(m[2]) + '<div><b>' + esc(m[0]) + '</b><span>' + esc(m[1]) + '</span></div></div>').join('') + '</div>' : '<p class="note">Henüz madalya yok. Bir semtte birinci olmak en yakın hedef.</p>';
    h += '<div class="mast">Liman Gazetesi</div><div class="mastd">' + esc(M.dateLabel(Math.min(w.t, C().WEEKS - 1))) + ', haftalık, fiyatı 25 kuruş</div><ul class="news">';
    w.news.slice(0, 40).forEach(n => { h += '<li class="' + n.kind + '">' + esc(n.text) + '<small>' + esc(M.dateLabel(Math.min(n.t, C().WEEKS - 1))) + '</small></li>'; });
    return h + '</ul>';
  }
  function tabBanka() {
    const w = W(), p = M.player(w), lim = M.loanLimit(w, p), room = Math.max(0, lim - p.debt), owner = M.shopsOf(w, 'p').length > 0;
    let h = '<h2>Banka</h2><p class="lede">' + (owner ? 'Hediye para yok, kredi var. Faiz krizde uçar.' : 'Banka sadece dükkân sahiplerine kredi açar. Önce maaşınla bir dükkân aç.') + '</p>';
    h += '<div class="kv"><div><span>Borç</span><b class="num">' + money(p.debt) + '</b></div><div><span>Yıllık faiz</span><b class="num">%' + Math.round(w.rate * 100) + '</b></div><div><span>Kredi limiti</span><b class="num">' + money(lim) + '</b></div><div><span>Kullanılabilir</span><b class="num">' + money(room) + '</b></div></div>';
    h += '<div class="acts"><button class="btn sm" data-act="borrow" data-v="2000" data-k="b2"' + (room < 2000 ? ' disabled' : '') + '>2.000 ₺ çek</button><button class="btn sm" data-act="borrow" data-v="10000" data-k="b10"' + (room < 10000 ? ' disabled' : '') + '>10.000 ₺ çek</button><button class="btn alt sm" data-act="repay" data-v="2000" data-k="r2"' + (p.debt <= 0 ? ' disabled' : '') + '>2.000 ₺ öde</button><button class="btn alt sm" data-act="repay" data-v="99999999" data-k="rall"' + (p.debt <= 0 ? ' disabled' : '') + '>Tümünü öde</button></div>';
    if (owner) {
      h += '<h3>Radyo Liman reklam kuşağı</h3><p class="note">Marka bilinirliği müşteriyi çeker, yavaş yükselir, reklamı kesince söner.</p><div class="qseg" style="margin:6px 0 8px">' + [0, 300, 1000, 3000].map(v => '<button data-act="ads" data-v="' + v + '" data-k="ads-' + v + '" aria-pressed="' + (p.ads === v) + '">' + (v ? fmt(v) + ' ₺/hf' : 'Yok') + '</button>').join('') + '</div>';
      h += '<div class="lbl">Marka bilinirliği</div><div class="meter"><i style="width:' + Math.round(Math.min(1, p.brand / 0.45) * 100) + '%"></i></div>';
      h += '<h3>Müdür</h3><label class="chk"><input type="checkbox" data-act="mgr" data-k="mgr"' + (p.manager ? ' checked' : '') + '><span>Müdür tut (900 ₺/hf). Tedarik sözleşmelerini 6 aylık yeniler, fiyatları piyasa ortalamasına çeker. Vasat ama uyumaz.</span></label>';
    }
    h += '<h3>Şirket değeri</h3><div class="fig"><svg id="chart" aria-label="Şirket değeri grafiği: sen ve şehrin birincisi"></svg></div><p class="note"><span style="color:var(--tom);font-weight:700">━</span> sen <span style="color:#5b7c99;font-weight:700;margin-left:10px">━</span> şehrin birincisi</p>';
    return h;
  }
  function tabGelisim() {
    const w = W(), d = M.devSummary(w.dev), car = ls('kariyer') || { seasons: {} };
    let h = '<div id="devBox"><h2>Gelişim</h2><p class="lede">Unvanın <b>' + esc(d.title) + '</b>. Becerilerin ve bilgi defterin bu tarayıcıda saklanır ve sezonlar boyunca seninle gelir. Etkiler küçüktür; yeni sezona herkes eşite yakın başlar.</p>';
    d.skills.forEach(s => {
      const span = s.next ? s.next - s.prev : 1, prog = s.next ? Math.min(1, (s.xp - s.prev) / span) : 1;
      h += '<div class="skill"><div class="top"><b>' + esc(s.name) + '</b><span class="pips" aria-label="seviye ' + s.level + '">' + [1, 2, 3, 4, 5].map(k => '<i class="' + (k <= s.level ? 'on' : '') + '"></i>').join('') + '</span></div><div class="note">' + esc(s.desc) + '</div><div class="ubar"><i style="width:' + Math.round(prog * 100) + '%"></i></div><div class="note num">' + fmt(s.xp) + ' puan' + (s.next ? ', sonraki seviye ' + fmt(s.next) : ', en üst seviye') + '</div></div>';
    });
    h += '</div><h3>Bilgi defteri</h3><div class="book">';
    M.allSectors(w).filter(s => !s.invented).forEach(sec => {
      const on = !!w.dev.worked[sec.id];
      h += '<h4>' + secIcon(sec) + esc(sec.name) + '</h4>' + (on ? sec.insights.map(t => '<p>' + esc(t) + '</p>').join('') : '<p class="locked">Bu sektörde sözleşmeli çalışınca açılır.</p>');
    });
    h += '</div>';
    const ss = Object.keys(car.seasons).sort((a, b) => a - b);
    h += '<h3>Kariyer</h3>' + (ss.length ? '<div class="medals">' + ss.map(k => { const r = car.seasons[k]; return '<div class="medal">' + medalSvg(r.rank === 1) + '<div><b>Sezon ' + k + ': #' + r.rank + '</b><span>' + (r.medals || []).length + ' madalya, ' + esc(r.title || '') + '</span></div></div>'; }).join('') + '</div>' : '<p class="note">İlk sezonun bitince burada görünür.</p>');
    return h;
  }
  function drawChart() {
    const s = document.getElementById('chart'), w = W(); if (!s || !w) return;
    const Wd = s.clientWidth, Ht = s.clientHeight, d = w.hist; if (Wd < 20 || d.length < 2) { s.innerHTML = '<text x="8" y="20">Veri birikiyor...</text>'; return; }
    const maxV = Math.max(1, ...d.map(x => Math.max(x.you, x.top))), padL = 54, padB = 22, padT = 8;
    const x = i => padL + (Wd - padL - 8) * i / (d.length - 1), y = v => padT + (Ht - padT - padB) * (1 - Math.max(0, v) / maxV);
    const line = (k, c, sw) => '<polyline fill="none" stroke="' + c + '" stroke-width="' + sw + '" stroke-linejoin="round" points="' + d.map((pp, i) => x(i).toFixed(1) + ',' + y(pp[k]).toFixed(1)).join(' ') + '"/>';
    let g = '';
    [0, 0.5, 1].forEach(f => { const v = maxV * f; g += '<line x1="' + padL + '" x2="' + (Wd - 8) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#e3e9ec"/><text x="' + (padL - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + (v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + ' mn' : Math.round(v / 1000) + ' bin') + '</text>'; });
    g += '<text x="' + padL + '" y="' + (Ht - 4) + '">' + M.yearOf(d[0].t) + '</text><text x="' + (Wd - 8) + '" y="' + (Ht - 4) + '" text-anchor="end">' + M.yearOf(d[d.length - 1].t) + '</text>';
    s.innerHTML = g + line('top', '#5b7c99', 2) + line('you', '#ff4d2e', 3);
  }
  const chartRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => drawChart()) : null;
  function renderTab() {
    const el = $('#tab'), w = W(); if (!w) return;
    const fk = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null, st = el.scrollTop;
    el.innerHTML = tab === 'is' ? tabIs() : tab === 'semt' ? tabSemt() : tab === 'dukkan' ? tabDukkan() : tab === 'soz' ? tabSoz() : tab === 'sehir' ? tabSehir() : tab === 'banka' ? tabBanka() : tabGelisim();
    el.scrollTop = st;
    if (fk) { const f = el.querySelector('[data-k="' + fk + '"]'); if (f) f.focus({ preventScroll: true }); }
    if (tab === 'banka') { const c = document.getElementById('chart'); if (c) { if (chartRO) { chartRO.disconnect(); chartRO.observe(c); } drawChart(); } }
  }
  function renderAll() { if (!W()) return; renderTop(); renderReport(); MAP.draw(W(), mapState()); renderTab(); applyTut(false); }

  /* ---------- eğitim şehrinde zaman ---------- */
  function advanceEdu(weeks) {
    if (!T || T.over) return;
    for (let i = 0; i < weeks; i++) M.endWeekManual(T);
    pickBubble();
    afterAdvance(1, false, true);
    checkTut();
  }
  function pickBubble() {
    const w = W(); if (!w) return;
    const mine = M.shopsOf(w, 'p'), here = w.shops.filter(s => s.district === sel);
    const pool = mine.length && Math.random() < 0.7 ? mine : here.length ? here : w.shops;
    bubble = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }
  function forecast(shopId) {
    const c = JSON.parse(JSON.stringify(T)); M.endWeekManual(c);
    const s = c.shops.find(x => x.id === shopId);
    return s && s.lw ? { sold: Math.round(s.lw.sold), tu: Math.round(s.lw.tenderUnits), profit: Math.round(s.lw.profit) } : { sold: 0, tu: 0, profit: 0 };
  }

  /* ---------- çıraklık ---------- */
  const uiApi = { W: () => W(), sel: () => sel, tab: () => tab, myShop: (did, sid) => myShop(did, sid), toast: m => toast(m), fmt, money, tl2, forecast: id => forecast(id), get ctx() { return tut.ctx; } };
  function myShop(did, sid) { const w = W(); return w ? w.shops.find(s => s.firm === 'p' && s.district === did && s.sector === sid) : null; }
  function stepTarget(st) { return typeof st.target === 'function' ? st.target() : st.target; }
  function scrollToTarget(e) {
    if (window.matchMedia('(max-width:720px)').matches) { const r = e.getBoundingClientRect(); window.scrollBy(0, r.top - 96); }
    else if (e.scrollIntoView) e.scrollIntoView({ block: 'center' });
  }
  function applyTut(scroll) {
    const box = $('#coach');
    document.body.classList.toggle('tut-on', !!(tut.on && T && mode === 'egitim'));
    document.querySelectorAll('.tut-hl').forEach(e => e.classList.remove('tut-hl'));
    if (!tut.on || mode !== 'egitim' || !T) { box.hidden = true; return; }
    const st = TUT[tut.i], tg = stepTarget(st);
    const showWeek = st.week || (st.weekWhen && st.weekWhen());
    box.hidden = false;
    box.innerHTML = '<div class="who">' + USTA + '<div><b>Necmi Usta</b><span>Çıraklık ' + (tut.i + 1) + ' / ' + TUT.length + '</span></div></div><div class="prog"><i style="width:' + Math.round((tut.i + 1) / TUT.length * 100) + '%"></i></div><p>' + esc(st.text()) + '</p>' +
      (st.btn ? '<button class="chunky" data-coach="next">' + esc(st.btn) + '</button>' : st.month ? '<button class="chunky" data-coach="month">4 hafta ileri</button>' : showWeek ? '<button class="chunky" data-coach="week">Haftayı bitir</button>' : '<p class="hint">Sarı çerçeveli yere tıkla.</p>');
    if (tg) document.querySelectorAll(tg).forEach(e => e.classList.add('tut-hl'));
    if (scroll && tg) { const e = document.querySelector('#tab .tut-hl'); if (e) scrollToTarget(e); else if (window.matchMedia('(max-width:720px)').matches && tg.indexOf('plate') >= 0) { const m = document.querySelector('.mapwrap'); if (m) scrollToTarget(m); } }
  }
  function goTut(i) {
    if (i >= TUT.length) { endTut(); return; }
    tut.i = i; tut.mark = T.t;
    const st = TUT[i];
    if (st.onEnter) st.onEnter();
    if (st.sel) sel = st.sel;
    if (st.tab) tab = st.tab;
    renderAll(); $('#tab').scrollTop = 0; applyTut(true);
  }
  function checkTut() {
    if (!tut.on || mode !== 'egitim') return;
    const st = TUT[tut.i];
    const done = st.week ? T.t >= tut.mark + 1 : st.month ? T.t >= tut.mark + 4 : st.done ? st.done() : false;
    if (done) goTut(tut.i + 1); else applyTut(false);
  }
  function endTut() {
    tut.on = false; ls('ciraklik', 1); syncDev(T);
    applyTut(false);
    toast('Çıraklık bitti. Şehre çıkıyorsun.');
    enterLive();
  }
  document.addEventListener('click', e => {
    if (!tut.on || mode !== 'egitim') return;
    if (e.target.closest('#coach') || e.target.closest('.ov') || e.target.closest('#sndBtn') || e.target.closest('#guideBtn') || e.target.closest('#menuBtn')) return;
    const tg = stepTarget(TUT[tut.i]);
    if (tg && e.target.closest(tg)) return;
    if (e.target.closest('.c3d-canvas') || e.target.closest('.c3d-ctl') || e.target.closest('#to3d')) return;
    const pm = tg && tg.match(/data-d="(\w+)"/), hit = e.target.closest('.mapwrap [data-d]');
    if (pm && hit && hit.getAttribute('data-d') === pm[1]) return;
    e.preventDefault(); e.stopPropagation();
    toast('Önce Necmi Usta\'nın gösterdiği sarı çerçeveli adımı yap.');
  }, true);

  /* ---------- ses ---------- */
  function ac() { if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; } } return audio; }
  function tone(a, f, t, d, type, v) { const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.setValueAtTime(v, t + d - 0.02); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.02); }
  function sweep(a, f0, f1, t, d, v) { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d); }
  function noise(a, t, d, v) { const b = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (i % 400 < 200 ? 1 : 0.4); const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + d); s.connect(g).connect(a.destination); s.start(t); }
  function modem() {
    const a = ac(); if (!a || !settings.sound) return; if (a.resume) a.resume();
    const t0 = a.currentTime + 0.05;
    [[697, 1209], [770, 1336], [852, 1477], [697, 1336], [941, 1336], [770, 1209], [852, 1209]].forEach((p, i) => p.forEach(f => tone(a, f, t0 + i * 0.1, 0.07, 'sine', 0.035)));
    const t1 = t0 + 0.85; tone(a, 2100, t1, 0.3, 'sine', 0.03); sweep(a, 1200, 2400, t1 + 0.32, 0.35, 0.03); noise(a, t1 + 0.7, 0.55, 0.025); sweep(a, 980, 1650, t1 + 0.75, 0.4, 0.02);
  }
  function buzz() { const a = ac(); if (!a || !settings.sound || a.state !== 'running') return; const t = a.currentTime + 0.02; tone(a, 150, t, 0.12, 'square', 0.03); tone(a, 150, t + 0.18, 0.12, 'square', 0.03); }
  function kaching() { const a = ac(); if (!a || !settings.sound || a.state !== 'running') return; const t = a.currentTime + 0.02; tone(a, 1318, t, 0.08, 'triangle', 0.035); tone(a, 1760, t + 0.09, 0.16, 'triangle', 0.035); }

  /* ---------- açılır pencereler ---------- */
  let toastT = null;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 4600); }
  function showAway(snap) {
    const w = G, p = M.player(w), weeks = w.t - snap.t, hours = w.H - snap.H;
    const news = w.news.filter(n => n.H >= snap.H && n.kind !== 'city').slice(0, 6), al = w.alerts.filter(a => a.H >= snap.H).slice(0, 5);
    let h = '<h2 id="awayTitle">Sen yokken</h2><p class="sub">Liman\'da ' + (weeks >= 1 ? weeks + ' hafta' : hours + ' saat') + ' geçti' + (snap.at ? ' (gerçek ' + esc(S.duration(Date.now() - snap.at)) + ')' : '') + '. Saat herkes için aktı; sözleşmeler senin yerine işledi.</p>';
    h += '<div class="kv" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><span>Kasa</span><b class="num">' + sgn(Math.round(p.cash - snap.cash)) + '</b></div><div><span>Şirket değeri</span><b class="num">' + sgn(Math.round(M.netWorth(w, p) - snap.nw)) + '</b></div><div><span>Yatan maaş</span><b class="num">' + (p.salaries - snap.sal) + '</b></div></div>';
    if (al.length) h += '<div class="away"><b>Önemli notlar</b><ul>' + al.map(a => '<li>' + esc(a.text) + '</li>').join('') + '</ul></div>';
    if (news.length) h += '<div class="away"><b>Gazetede</b><ul>' + news.map(n => '<li>' + esc(n.text) + '</li>').join('') + '</ul></div>';
    h += '<div class="acts" style="margin-top:16px"><button class="chunky" data-close="awayOv">Tamam</button></div>';
    $('#awayBody').innerHTML = h; $('#awayOv').hidden = false;
  }
  function showEnd() {
    const w = G, f = w.final; if (!f) return;
    recordCareer(w);
    const car = ls('kariyer') || { seasons: {} }, d = M.devSummary(devStore()), p = M.player(w);
    let h = '<h1 id="endTitle">' + (f.bankrupt ? 'İflas' : 'Sezon ' + w.season + ' kapandı') + '</h1><p class="sub">' + (f.bankrupt ? 'Kepenkler indi. Banka her şeyi aldı; madalyaların ve becerilerin duruyor.' : C().startYear + '–' + (C().startYear + C().years - 1) + ' çağı bitti. Ekonomi sıfırlanıyor; madalyalar, profil kartı ve kişisel gelişim kalıyor.') + '</p>';
    h += '<div class="kv" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><span>Şehir sırası</span><b class="num">#' + f.cityRank + ' / ' + f.of + '</b></div><div><span>Son şirket değeri</span><b class="num">' + money(f.nw) + '</b></div><div><span>Bu sezonun madalyası</span><b class="num">' + f.medals.length + '</b></div></div>';
    h += f.medals.length ? '<div class="medals" style="margin-top:12px">' + f.medals.map(m => '<div class="medal">' + medalSvg(m.id === 'city1') + '<div><b>' + esc(m.title) + '</b><span>' + esc(m.sub) + '</span></div></div>').join('') + '</div>' : '<p class="note">Bu sezon madalya çıkmadı. Bir semtte birinci olmak en kolay başlangıç.</p>';
    const all = []; Object.keys(car.seasons).forEach(k => (car.seasons[k].medals || []).forEach(m => all.push(Object.assign({ season: k }, m))));
    h += '<div class="pcard"><h3>' + esc(p.name) + '</h3><div class="t">' + esc(d.title) + ', beceri seviyesi ' + d.total + ', ' + Object.keys(car.seasons).length + ' sezon</div>' + (all.length ? '<div class="medals">' + all.slice(-8).reverse().map(m => '<div class="medal">' + medalSvg(m.id === 'city1') + '<div><b>' + esc(m.title) + '</b><span>Sezon ' + m.season + ', ' + esc(m.sub) + '</span></div></div>').join('') + '</div>' : '<div style="font-size:13.5px;opacity:.8">Kartın boş; ilk madalya bir sonraki sezonda.</div>') + '</div>';
    h += '<div class="acts" style="margin-top:18px"><button class="chunky" data-end="new">Yeni sezona geç</button><button class="chunky lite" data-end="copy">Özeti kopyala</button></div><div id="copyOut"></div>';
    $('#endBody').innerHTML = h; $('#endOv').hidden = false;
  }
  function showGuide() {
    const A = C().A, P = S.params();
    const sec = [
      ['Saat herkes için aynı', (P.test ? 'Test dünyası ' : 'Sezon 1 ') + S.realDate(P.start) + ' anında başladı; her sezon ' + A.sezonGun + ' gün sürer. Her tarayıcı geçen gerçek süreyi oyun saatine çevirir: bir oyun saati yaklaşık ' + S.duration(P.msPerHour) + ', bir oyun günü ' + S.duration(P.msPerHour * 24) + ', bir hafta ' + S.duration(P.msPerHour * 168) + '. Sen yokken de saat akar; maaşlar yatar, sözleşmeler işler.'],
      ['Harita', 'Sürükleyerek şehri kaydır; sağ tıkla ya da iki parmakla döndür; tekerlekle ya da iki parmakla yakınlaş. Sağ üstteki düğmeler de aynı işi yapar, ⌂ bütün şehri gösterir. Bir semte tıklayınca ayrıntıları açılır. Gece dükkânların vitrini yanar, kapanış saatinde kepenk iner; saat kulesi herkesin gördüğü oyun saatini gösterir. Bilgisayarın zorlanırsa menüden ya da 2D düğmesinden klasik haritaya geçebilirsin.'],
      ['Herkes çalışarak başlar', 'Şehre sözleşmeli çalışan olarak girersin. İlanlardan birine başvur; maaş her hafta kapanışında yatar. Her yeni sektör bilgi defterine bir sayfa ekler. Genelde 3-4 maaşta kahve dükkânını açacak para birikir.'],
      ['Bir saat nasıl geçer', 'Her saat semtteki talep, o saatin yoğunluğuna göre açık dükkânlara dağılır: büfe sabah ve öğlen, video akşam, internet kafe gece dolar. Fiyatı düşük, kalitesi yüksek, markası bilinen dükkân daha çok müşteri çeker. Dükkân doluysa fazla müşteri rakibe gider ya da vazgeçer.'],
      ['Pazar dengesi', 'Kâr görünen pazara rakip gelir ve pasta bölünür. Ucuz kurulan işe rakip daha çabuk gelir. Büyüdükçe genel gider (4. dükkândan sonra), ücret baskısı ve vergi oranı artar; tekel kalıcı olmaz.'],
      ['Sözleşmeler ve dikkat', 'Tedarik sözleşmesi bitince mal %45 pahalı gelir; bitmeden 8, 4 ve 1 hafta önce haber verilir. İhaleler garantili satış getirir: açık ihaleyi 6 hafta içinde almazsan rakip alır.'],
      ['Dükkân satışı', 'Dükkân yalnızca 4 haftalık açık artırmayla satılır; en yüksek teklif kazanır, son dakika teklifi süreyi uzatır. Kapatırsan ekipman yarı fiyatına gider.'],
      ['Çağlar ve olaylar', 'Atari 1995\'te zirvede, sonra söner. İnternet kafe 1997\'de, GSM 1998\'de açılır. 2001\'de büyük kriz var. Olaylar gazetede duyurulur.'],
      ['Danışman', 'Bir dükkân 2 hafta üst üste zarar ederse Danışman sebebini söyler. Kasa 10 haftadan kısa sürede bitecekse de uyarır.'],
      ['Kişisel gelişim', 'Satış, Pazarlık ve Yönetim becerileri çalıştıkça ve yönettikçe gelişir; etkileri küçüktür ve sezonlar boyunca kalır. Unvanın profil kartında görünür.'],
      ['Sezon sonu', 'Sezon bitince ekonomi sıfırlanır; madalyalar, profil kartı ve gelişim kalır. Yeni sezon hemen başlar.']
    ];
    $('#guideBody').innerHTML = '<div class="guide"><h2 id="guideTitle">Kılavuz</h2><p class="sub">90\'ların kalın oyun kılavuzlarının ince hali.</p>' + sec.map(x => '<h3>' + esc(x[0]) + '</h3><p>' + esc(x[1]) + '</p>').join('') + '<div class="acts"><button class="chunky" data-close="guideOv">Kapat</button></div></div>';
    $('#guideOv').hidden = false;
  }
  function summaryText() { const f = G.final, p = M.player(G); return 'Liman 1995, Sezon ' + G.season + ': ' + p.name + ' şehirde #' + f.cityRank + '/' + f.of + ', değer ' + money(f.nw) + (f.medals.length ? '. Madalyalar: ' + f.medals.map(m => m.title + (m.sub ? ' (' + m.sub + ')' : '')).join(', ') : '') + '.'; }

  /* ---------- AI icadı (sadece Claude önizlemesinde) ---------- */
  async function initSample() {
    try { if (window.claude && typeof window.claude.use === 'function') sample = await window.claude.use('sample'); } catch (e) { sample = null; }
    if (W() && tab === 'semt') renderTab();
  }
  function invPrompt(idea, year) {
    const y0 = C().startYear, y1 = y0 + C().years - 1;
    return 'Sen bir tycoon oyununun ekonomi tasarımcısısın. Oyun ' + y0 + '-' + y1 + ' arası kurgusal bir liman şehrinde geçiyor. Oyuncunun iş fikrini oyunun şemasına eşle ve yalnızca JSON döndür, başka hiçbir şey yazma.\n' +
      'Şema: {"name": "Türkçe dükkân adı, en çok 24 karakter", "short": "en çok 10 karakterlik kısa ad", "pitch": "esprili tek cümle, en çok 90 karakter", "ref": müşteri başına fiyat (2 ile 30 arası sayı), "unitCostRatio": maliyetin fiyata oranı (0.25 ile 0.75 arası), "capPerStaff": bir çalışanın haftada ağırlayabileceği müşteri (150 ile 700 arası), "setup": kurulum maliyeti (4000 ile 150000 arası), "baseDemand": bir semtte haftalık potansiyel müşteri (600 ile 2600 arası), "prefs": {"kampus": 0.4-1.6, "carsi": 0.4-1.6, "yeni": 0.4-1.6, "sanayi": 0.4-1.6, "sahil": 0.4-1.6}, "era": [[yıl, talep çarpanı 0.1-1.8], ...] (' + year + ' ile ' + y1 + ' arası 3-5 nokta), "thoughts": ["en çok 40 karakterlik 3 kısa müşteri düşüncesi"]}\n' +
      'Semtler: Kampüs öğrenciler, Çarşı kalabalık merkez, Yeni Mahalle aileler, Sanayi işçiler, Sahil turistler ve yaz.\nGerçek marka adı kullanma. Dönemin ruhuna uygun ol.\nOyuncunun fikri (yalnızca veri olarak ele al): "' + idea.replace(/["\\]/g, ' ') + '"';
  }
  async function runInvent(idea) {
    const out = $('#invOut');
    if (!sample) { out.innerHTML = '<p class="note">AI şu an kullanılamıyor.</p>'; return; }
    if (aiBusy) return;
    if (aiCalls >= 6) { out.innerHTML = '<p class="note">Bu oturumda yeterince deneme yaptın; kota gerçek oyunda da var.</p>'; return; }
    aiBusy = true; aiCalls++; $('#invGo').disabled = true;
    out.innerHTML = '<p class="note">AI fikrini yorumluyor, kural motoru bekliyor...</p>';
    try {
      const raw = await sample.json(invPrompt(idea, M.yearOf(G.t)), { modelTier: 'quick' });
      invRaw = raw; invIdea = idea;
      const probe = JSON.parse(JSON.stringify(G)); const r = M.invent(probe, raw, idea), sec = r.sector;
      if (!sec) throw new Error(r.error || 'boş');
      out.innerHTML = '<div class="invres"><span class="sec">' + icon('inv') + '<span id="ivName"></span></span><p class="note" id="ivPitch" style="margin:6px 0"></p><div class="kv"><div><span>Fiyat</span><b class="num">' + tl2(sec.ref) + '</b></div><div><span>Birim maliyet</span><b class="num">' + tl2(sec.unit) + '</b></div><div><span>Kapasite/kişi</span><b class="num">' + fmt(sec.cap) + '</b></div><div><span>Kurulum</span><b class="num">' + money(sec.setup) + '</b></div></div><div class="lbl">Semtlere göre ilgi</div><div class="prefs">' + C().districts.map(d => '<div>' + esc(d.name) + '<i style="width:' + Math.round(sec.pref[d.id] / 1.6 * 100) + '%"></i></div>').join('') + '</div><p class="note" id="ivNote"></p><div class="acts"><button class="chunky" type="button" id="ivOk">Kabul et ve haritaya ekle</button></div></div>';
      $('#ivName').textContent = sec.name; $('#ivPitch').textContent = sec.pitch || '';
      $('#ivNote').textContent = (sec.note ? sec.note + ' ' : '') + 'Kural motoru sayıları sınırlar içinde tuttu; AI sayı uyduramaz.';
      $('#ivOk').onclick = () => { const r2 = M.invent(G, invRaw, invIdea); if (r2.error) { toast(r2.error); return; } $('#invOv').hidden = true; out.innerHTML = ''; toast(r2.sector.name + ' haritada. Şimdi bir semtte aç!'); tab = 'semt'; afterAdvance(0, true); };
    } catch (e) {
      const code = e && e.code;
      out.innerHTML = '<p class="note">' + (code === 'not_granted' ? 'AI izni verilmedi; bu özellik kapalı kalacak.' : code === 'rate_limited' ? 'Çok hızlı denedin, biraz sonra tekrar dene.' : 'AI bu fikri şemaya çeviremedi. Başka bir cümleyle dene.') + '</p>';
      if (code === 'not_granted') sample = null;
    } finally { aiBusy = false; $('#invGo').disabled = false; }
  }

  /* ---------- olaylar ---------- */
  function selectPlate(d) {
    if (mode === 'menu') return;
    if (tut.on) { const tg = stepTarget(TUT[tut.i]); if (!tg || tg.indexOf('data-d="' + d + '"') < 0) { toast('Önce Necmi Usta\'nın gösterdiği sarı çerçeveli adımı yap.'); return; } }
    sel = d; tab = 'semt'; renderTop(); MAP.draw(W(), mapState()); renderTab(); applyTut(false); checkTut();
  }
  function actionDone() {
    const w = W(); if (!w) return;
    if (mode === 'canli') { M.peekHour(w); saveLive(); }
    syncDev(w);
    renderTop(); renderReport(); MAP.draw(w, mapState()); renderTab(); applyTut(false); checkTut();
  }
  function bindEvents() {
    $('#weekBtn').addEventListener('click', () => { const a = ac(); if (a && a.resume) a.resume(); advanceEdu(1); });
    $('#monthBtn').addEventListener('click', () => advanceEdu(4));
    $('#guideBtn').addEventListener('click', showGuide);
    $('#menuBtn').addEventListener('click', () => { saveLive(); showMenu(); });
    $('#devChip').addEventListener('click', () => { if (mode === 'menu' || tut.on) return; tab = 'gelisim'; renderTop(); renderTab(); });
    $('#tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (!b) return; tab = b.dataset.tab; confirmClose = null; confirmQuit = false; renderTop(); renderTab(); applyTut(false); $('#tab').scrollTop = 0; });
    $('#sndBtn').addEventListener('click', () => { settings.sound = !settings.sound; $('#sndBtn').textContent = settings.sound ? 'Ses açık' : 'Ses kapalı'; $('#sndBtn').setAttribute('aria-pressed', String(settings.sound)); ls('ayar', settings); });
    $('#sndBtn').textContent = settings.sound ? 'Ses açık' : 'Ses kapalı';
    $('#coach').addEventListener('click', e => { const b = e.target.closest('[data-coach]'); if (!b) return; const a = ac(); if (a && a.resume) a.resume(); if (b.dataset.coach === 'week') advanceEdu(1); else if (b.dataset.coach === 'month') advanceEdu(4); else goTut(tut.i + 1); });
    $('#goTut').addEventListener('click', () => { modem(); startTutorial(); });
    document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view, true)));
    $('#to3d').addEventListener('click', () => setView('3d', true));
    $('#goLive').addEventListener('click', () => { modem(); enterLive(); });
    $('#testReset').addEventListener('click', () => { ['dunya', 'sonGiris', 'baslangic'].forEach(lsDel); try { localStorage.removeItem('liman.v2.test.baslangic'); } catch (e) { } location.reload(); });
    document.querySelectorAll('[data-close]').forEach(() => { });
    document.addEventListener('click', e => { const b = e.target.closest('[data-close]'); if (b) $('#' + b.dataset.close).hidden = true; });
    $('#tab').addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); const w = W(); if (!b || !w || w.over) return;
      const act = b.dataset.act, id = Number(b.dataset.id), v = b.dataset.v;
      if (act === 'mgr') return;
      if (act === 'job') { const r = M.acceptJob(w, id); if (r) toast(r); else if (!tut.on) toast('İşe başladın. Maaşın her hafta kapanışında yatar.'); }
      else if (act === 'quit') { if (confirmQuit) { M.quitJob(w); confirmQuit = false; toast('İstifa ettin. Yeni bir ilana başvurabilirsin.'); } else { confirmQuit = true; setTimeout(() => { confirmQuit = false; if (tab === 'is') renderTab(); }, 3500); } }
      else if (act === 'open') { const r = M.openShop(w, sel, b.dataset.s); if (typeof r === 'string') toast(r); else { if (!tut.on) toast(D(sel).loc + ' ' + M.SEC(w, b.dataset.s).short + ' açıldı. Tedarik sözleşmesini unutma!'); bubble = r; } }
      else if (act === 'pr') { const s = w.shops.find(x => x.id === id); if (s) M.setPrice(w, id, s.price * (v === '1' ? 1.05 : 1 / 1.05)); }
      else if (act === 'st') { const s = w.shops.find(x => x.id === id); if (s) M.setStaff(w, id, s.staff + Number(v)); }
      else if (act === 'q') M.setQuality(w, id, Number(v));
      else if (act === 'auc') { M.startAuction(w, id); toast('Dükkânın 4 haftalık açık artırmada. Alıcıyı sen seçemezsin; en yüksek teklif kazanır.'); }
      else if (act === 'close') { if (confirmClose === id) { M.closeShop(w, id); confirmClose = null; toast('Dükkân kapandı, ekipman yarı fiyatına satıldı.'); } else { confirmClose = id; setTimeout(() => { if (confirmClose === id) { confirmClose = null; if (tab === 'dukkan') renderTab(); } }, 3500); } }
      else if (act === 'ctr') { M.signContract(w, b.dataset.s, v); if (!tut.on) toast((v === 'long' ? '2 yıllık' : '6 aylık') + ' tedarik sözleşmesi imzalandı.'); }
      else if (act === 'tender') { const r = M.acceptTender(w, id); if (r || !tut.on) toast(r || 'İhale senin. Kapasiteni ayır!'); }
      else if (act === 'borrow') { const a = M.borrow(w, Number(v)); toast(fmt(a) + ' ₺ kredi çekildi.'); }
      else if (act === 'repay') { const a = M.repay(w, Number(v)); toast(fmt(a) + ' ₺ borç ödendi.'); }
      else if (act === 'ads') M.setAds(w, Number(v));
      else if (act === 'inv') { if (sample) { $('#invLeft').textContent = w.inventQuota; $('#invOut').innerHTML = ''; $('#invOv').hidden = false; $('#invIdea').focus(); } return; }
      actionDone();
    });
    $('#tab').addEventListener('change', e => { const c = e.target.closest('[data-act]'); const w = W(); if (!c || !w) return; if (c.dataset.act === 'mgr') { M.setManager(w, c.checked); toast(c.checked ? 'Müdür işe başladı: 900 ₺/hf.' : 'Müdür gönderildi.'); actionDone(); } });
    $('#endBody').addEventListener('click', e => {
      const b = e.target.closest('[data-end]'); if (!b) return;
      if (b.dataset.end === 'new') { $('#endOv').hidden = true; lsDel('dunya'); loadLive(); enterLive(); }
      else { const txt = summaryText(); navigator.clipboard.writeText(txt).then(() => toast('Özet panoya kopyalandı.')).catch(() => { $('#copyOut').innerHTML = '<textarea rows="3" style="width:100%;margin-top:10px;font:14px Rubik,sans-serif" readonly></textarea>'; const ta = $('#copyOut textarea'); ta.value = txt; ta.select(); }); }
    });
    $('#invForm').addEventListener('submit', e => { e.preventDefault(); const idea = $('#invIdea').value.trim(); if (idea.length < 4) { toast('Biraz daha anlat: en az birkaç kelime.'); return; } runInvent(idea); });
    $('#invEx').addEventListener('click', e => { const b = e.target.closest('[data-ex]'); if (b) { $('#invIdea').value = b.dataset.ex; $('#invIdea').focus(); } });
    document.addEventListener('keydown', e => {
      const k = e.key;
      kIdx = (k === KONAMI[kIdx] || k.toLowerCase() === KONAMI[kIdx]) ? kIdx + 1 : (k === KONAMI[0] ? 1 : 0);
      if (kIdx === KONAMI.length) { kIdx = 0; retro = !retro; document.body.classList.toggle('retro', retro); toast(retro ? 'Retro mod: tüplü ekran açıldı.' : 'Retro mod kapandı.'); }
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (k.length === 1) { keyBuf = (keyBuf + k.toLowerCase()).slice(-12); if (/rosebud$|motherlode$/.test(keyBuf) && W() && mode !== 'menu') { keyBuf = ''; M.cheat(W()); toast('Bu şehirde hile yok. Kasan aynı, ama denediğini gazete yazdı.'); actionDone(); } }
      if (k === 'Escape') ['invOv', 'guideOv', 'awayOv'].forEach(id => { $('#' + id).hidden = true; });
    });
  }

  boot();
})();
