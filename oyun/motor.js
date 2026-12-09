/* ============================================================
   LİMAN 1995 · EKONOMİ MOTORU
   Oyunun kuralları burada; içerik veri/ klasöründen gelir.
   Zaman saat saat akar: her oyun saatinde semtlerdeki talep,
   o saatin yoğunluğuna göre dükkânlara dağılır. Hafta sonunda
   vergi, ölçek gideri, maaşlar, rakip kararları ve rapor gelir.
   ============================================================ */
/* Motor · temel (motor.js)
   Sabitler, yardımcılar, takvim, erişim, gelişim, dünya kurulumu, fiyat ve maliyet, talep, haber, olaylar.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  Object.assign(LM, { str, norm, fmt, rnd, shuffle, parseDate, dayToDate, clock, dateLabel, weightsFor, isOpen, normDev, levelOf, devSummary, addXP, newFirm, addShop, createWorld, supplyFactor, wageRate, rentOf, overheadOf, equipValue, shopValue, netWorth, logoId, loanLimit, eraMult, seasonMult, effectMult, demandOf, addNews, alert, applyEvent });

  const BETA = 4.0, W0 = 0.5;

  const QCOST = [0, 0.85, 1.0, 1.3], QUTIL = [0, -0.35, 0, 0.35];

  const LONG_WEEKS = 104, SHORT_WEEKS = 26;

  const SUPPLY = { long: 1.0, short: 1.06, none: 1.45 };

  const PLAYER_COLOR = '#ff4d2e';

  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

  const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

  const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  const MSTART = [];

  (function () { let a = 0; MDAYS.forEach(n => { MSTART.push(a); a += n; }); })();

  const YEAR_DAYS = 364;

  const C = {}; /* init doldurur; nesne hep aynı kalır (parçalar arasında paylaşılır) */

  /* ---------- küçük yardımcılar ---------- */
  const num = (v, d) => { v = Number(v); return isFinite(v) ? v : d; };

  const clamp = (x, a, b) => { x = Number(x); if (!isFinite(x)) x = (a + b) / 2; return Math.max(a, Math.min(b, x)); };

  const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;

  function str(x, n) { return String(x == null ? '' : x).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n); }

  function norm(s) { return String(s || '').toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/i̇/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/â/g, 'a').replace(/[^a-z0-9]/g, ''); }

  function fmt(n) { n = Math.round(n); const s = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (n < 0 ? '−' : '') + s; }

  function rnd(g) { g.rs = (g.rs + 0x6D2B79F5) | 0; let t = g.rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

  const pick = (g, a) => a[Math.floor(rnd(g) * a.length)];

  function shuffle(g, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(g) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- takvim: oyun yılı 52 hafta, her hafta pazar başlar ---------- */
  function parseDate(s) {
    const m = String(s || '').trim().match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?(?:\s+(\d{1,2})(?::(\d{2}))?)?$/);
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = m[3] ? +m[3] : 1, h = m[4] ? +m[4] : 0;
    if (mo < 1 || mo > 12 || d < 1 || d > MDAYS[mo - 1] || h > 23) return null;
    const doy = Math.min(YEAR_DAYS - 1, MSTART[mo - 1] + d - 1);
    return { day: (y - C.startYear) * YEAR_DAYS + doy, h };
  }

  function dayToDate(day) {
    const y = C.startYear + Math.floor(day / YEAR_DAYS), doy = ((day % YEAR_DAYS) + YEAR_DAYS) % YEAR_DAYS;
    let m = 0; while (m < 11 && MSTART[m + 1] <= doy) m++;
    return { y, m, d: doy - MSTART[m] + 1, dow: ((day % 7) + 13) % 7 };
  }

  function clock(H) {
    const day = Math.floor(H / 24), hr = Math.floor(H) % 24, mn = Math.floor((H - Math.floor(H)) * 60), dt = dayToDate(day);
    return { y: dt.y, m: dt.m, d: dt.d, dow: dt.dow, hour: hr, minute: mn, dayName: DAYS[dt.dow], date: dt.d + ' ' + MONTHS[dt.m] + ' ' + dt.y,
      month: MONTHS[dt.m] + ' ' + dt.y, time: String(hr).padStart(2, '0') + ':' + String(mn).padStart(2, '0') };
  }

  const yearOf = t => C.startYear + Math.floor(t / 52);

  const weekIn = t => (t % 52) + 1;

  const fracYear = t => C.startYear + t / 52;

  function dateLabel(t) { const dt = dayToDate(t * 7); return MONTHS[dt.m] + ' ' + dt.y; }

  /* ---------- erişim ---------- */
  const SEC = (g, id) => C.SEC[id] || (g && g.sectors[id]) || null;

  const allSectors = g => C.sectors.concat(Object.values((g && g.sectors) || {}));

  const firm = (g, id) => g.firms.find(f => f.id === id);

  const player = g => g.firms[0];

  const shopsOf = (g, fid) => g.shops.filter(s => s.firm === fid);

  function weightsFor(d, sec) {
    const key = d.id + ':' + sec.id + ':' + sec.open.join('-') + ':' + sec.peaks.join('-') + ':' + sec.weekend + ':' + d.weekend;
    if (C.weights[key]) return C.weights[key];
    const hw = new Array(24).fill(0);
    for (let h = Math.round(sec.open[0]); h < Math.round(sec.open[1]); h++) hw[((h % 24) + 24) % 24] = 1;
    sec.peaks.forEach(h => { const k = ((Math.round(h) % 24) + 24) % 24; if (hw[k] > 0) hw[k] = 2.5; });
    const w = new Array(168); let sum = 0;
    for (let k = 0; k < 168; k++) { const dow = (Math.floor(k / 24) + 6) % 7; const v = hw[k % 24] * (dow >= 5 ? sec.weekend * d.weekend : 1); w[k] = v; sum += v; }
    for (let k = 0; k < 168; k++) w[k] = sum > 0 ? w[k] / sum : 1 / 168;
    return (C.weights[key] = w);
  }

  function isOpen(sec, H) { const h = ((Math.floor(H) % 24) + 24) % 24; for (let x = Math.round(sec.open[0]); x < Math.round(sec.open[1]); x++) if (((x % 24) + 24) % 24 === h) return true; return false; }

  /* ---------- kişisel gelişim ---------- */
  function normDev(dev) {
    dev = dev || {};
    const xp = {}; C.dev.skills.forEach(s => { xp[s.id] = Math.max(0, num(dev.xp && dev.xp[s.id], 0)); });
    return { xp, worked: Object.assign({}, dev.worked || {}) };
  }

  function levelOf(x) { let l = 0; C.dev.thresholds.forEach(th => { if (x >= th) l++; }); return l; }

  const lvl = (g, k) => g && g.dev ? levelOf(g.dev.xp[k] || 0) : 0;

  function devSummary(dev) {
    dev = normDev(dev);
    const skills = C.dev.skills.map(s => { const x = dev.xp[s.id] || 0, l = levelOf(x), th = C.dev.thresholds; return { id: s.id, name: s.ad || s.id, desc: s.aciklama || '', xp: x, level: l, next: l < th.length ? th[l] : null, prev: l > 0 ? th[l - 1] : 0 }; });
    const total = skills.reduce((a, s) => a + s.level, 0);
    let title = 'Çırak'; C.dev.titles.forEach(t => { if (total >= t[0]) title = t[1]; });
    return { skills, total, title, worked: Object.keys(dev.worked) };
  }

  function addXP(g, skill, n, why) {
    if (!g.dev || !(skill in g.dev.xp) || !(n > 0)) return;
    const before = levelOf(g.dev.xp[skill]);
    g.dev.xp[skill] += Math.round(n);
    const after = levelOf(g.dev.xp[skill]);
    g.devLog.push({ skill, n: Math.round(n), why, up: after > before ? after : 0 });
    if (g.devLog.length > 40) g.devLog.splice(0, g.devLog.length - 40);
  }

  /* ---------- dünya kurulumu ---------- */
  function newFirm(g, o) {
    const f = { id: o.id || ('n' + (g.nextId++)), name: o.name, color: o.color, isPlayer: !!o.isPlayer, style: o.style, cash: o.cash, debt: 0,
      brand: o.brand || 0, ads: o.ads || 0, manager: false, contracts: {}, p52: [], wk: { rev: 0, shopProfit: 0, fines: 0, net: 0 },
      bankrupt: false, retired: false, idle: 0, closed: 0, gold: 0 };
    if (f.isPlayer) Object.assign(f, { goldCost: 0, cardIn: 0, cardDue: 0, nakliye: false, logo: '' });
    g.firms.push(f); return f;
  }

  function addShop(g, f, did, sid, staff) {
    const sec = SEC(g, sid);
    const sh = { id: g.nextId++, firm: f.id, sector: sid, district: did, staff: staff || 2, price: sec.ref, quality: 2, age: 0, openedH: g.H,
      sold: 0, desired: 0, tenderUnits: 0, tenderRev: 0, revenue: 0, cost: 0, profit: 0, profitHist: [], revHist: [], util: 0, thought: '',
      hot: 0, cold: 0, loss: 0, auction: null, frozen: false, tWeek: 0, tRevWeek: 0, wageRate: 0, hSold: 0, hDes: 0, hTU: 0, hRev: 0, hProfit: 0, lw: null,
      till: 0, safe: false };
    if (f.isPlayer) sh.pos = LM.cardShare(g, did, 2, sid) >= C.pay.posDefault;
    const staffD = g.shops.filter(s => s.district === did).reduce((a, s) => a + s.staff, 0) + sh.staff;
    sh.wageRate = wageRate(g, C.DIST[did], f, staffD);
    g.shops.push(sh); return sh;
  }

  function createWorld(opts) {
    if (!C) LM.init();
    opts = opts || {};
    const A = C.A;
    const g = { v: 2, mode: opts.mode === 'egitim' ? 'egitim' : 'canli', season: opts.season || 1, rs: (num(opts.seed, 1995) >>> 0) || 1995,
      H: 0, t: 0, weekStarted: -1, over: false, bankrupt: false, nextId: 1, sectors: {}, firms: [], shops: [], tenders: [], jobs: [],
      news: [], alerts: [], effects: [], crises: [], fired: {}, rate: num(A.faiz, 0.24), market: {}, awards: [], hist: [],
      flags: { million: false, crisis: false, wave: false, auction: false, cheat: false, gold100: false, goldCrisis: false }, inventQuota: Math.round(num(A.icatHakki, 2)),
      calm: opts.mode === 'egitim', runwayWarned: 0, final: null, nudge: -1, dev: normDev(opts.dev), devLog: [], lastWeek: null, robLog: [], paper: null, tillWarned: 0 };
    const p = newFirm(g, { id: 'p', name: str(opts.name, 28) || 'Yeni Esnaf', color: PLAYER_COLOR, isPlayer: true, cash: num(A.baslangicParasi, 1800), brand: 0, style: 'player', ads: 0 });
    p.job = null; p.salaries = 0; p.logo = logoId(opts.logo);
    Object.assign(p, { gig: null, gigDay: -1, gigN: 0, gigIds: [], shiftDay: -1, shiftSeen: [] });   /* 0.4.2: ek iş ve mesai */
    C.npc.start.forEach(n => {
      const f = newFirm(g, { name: String(n.ad || 'Rakip'), color: n.renk || '#5b7c99', cash: num(n.nakit, 30000), brand: num(n.marka, 0.1), style: n.tarz === 'holding' ? 'holding' : 'esnaf', ads: num(n.reklam, 0) });
      (n.dukkanlar || []).forEach(x => { if (SEC(g, x[0]) && C.DIST[x[1]]) addShop(g, f, x[1], x[0], Math.round(clamp(x[2], 1, 6))); });
    });
    LM.weekStart(g);
    addNews(g, g.mode === 'egitim' ? 'Eğitim şehrine hoş geldin. Necmi Usta seni bekliyor.' : p.name + ' şehre geldi. Cebinde ' + fmt(p.cash) + ' ₺, kafasında büyük planlar.', 'you');
    return g;
  }

  /* ---------- fiyatlar ve maliyetler ---------- */
  function supplyFactor(g, f, sid) {
    if (!f.isPlayer) return SUPPLY.long;
    const c = f.contracts[sid], k = 1 - 0.01 * lvl(g, 'pazarlik');
    if (!c || c.ends <= g.t) return SUPPLY.none * k;
    return SUPPLY[c.type] * k;
  }

  function wageRate(g, d, f, staffD) {
    const nShops = g.shops.filter(s => s.firm === f.id).length;
    return d.wage * (1 + 0.5 * Math.max(0, staffD / d.pool - 0.6)) * (1 + Math.min(0.3, 0.015 * Math.max(0, nShops - 1))) * (1 + 0.02 * (yearOf(g.t) - C.startYear));
  }

  function rentOf(g, d) { return d.rent * (1 + 0.025 * (yearOf(g.t) - C.startYear)); }

  function overheadOf(n, g) { const base = n > 3 ? 400 * Math.pow(n - 3, 1.35) : 0; return g ? base * (1 - 0.04 * lvl(g, 'yonetim')) : base; }

  function equipValue(g, sh) { return SEC(g, sh.sector).setup * Math.max(0.2, 1 - sh.age / 312); }

  function shopValue(g, sh) { return equipValue(g, sh) + Math.max(0, avg(sh.profitHist)) * 52 * 2; }

  /* şirket değeri: kasa − borç + kart alacağı + şubeler (altın hariç) */
  function netWorth(g, f) { let v = f.cash - f.debt + (f.cardIn || 0) + (f.cardDue || 0); g.shops.forEach(s => { if (s.firm === f.id && SEC(g, s.sector)) v += shopValue(g, s); }); return v; }

  function logoId(id) { return C.logos.some(l => l.id === id) ? id : C.logos[0].id; }

  const LOGO = id => C.logos.find(l => l.id === id) || C.logos[0];

  function loanLimit(g, f) {
    const mine = g.shops.filter(s => s.firm === f.id); if (!mine.length) return 0;
    let a = Math.max(0, f.cash); mine.forEach(s => { a += equipValue(g, s); });
    return Math.round((num(C.A.krediTabani, 5000) + 0.3 * a) / 1000) * 1000;
  }

  /* ---------- talep ---------- */
  function eraMult(sec, t) {
    if (t < sec.unlock) return 0;
    const y = fracYear(t), p = sec.era;
    if (y <= p[0][0]) return p[0][1];
    for (let i = 1; i < p.length; i++) if (y <= p[i][0]) { const [y0, m0] = p[i - 1], [y1, m1] = p[i]; return m0 + (m1 - m0) * (y - y0) / Math.max(0.01, y1 - y0); }
    return p[p.length - 1][1];
  }

  function seasonMult(d, t) {
    const w = weekIn(t);
    if (d.season === 'summer') return (w >= 23 && w <= 36) ? 1.6 : ((w <= 12 || w >= 45) ? 0.7 : 1.0);
    if (d.season === 'school') return (w >= 26 && w <= 36) ? 0.55 : 1.1;
    return 1;
  }

  function effectMult(g, did, sid, t) {
    let m = 1;
    g.effects.forEach(e => {
      if ((e.sector && e.sector !== sid) || (e.district && e.district !== did) || t < e.start || t >= e.end) return;
      if (e.shape === 'wave') { const x = (t - e.start) / Math.max(1, e.end - e.start); const k = x < 0.25 ? x / 0.25 : 1 - (x - 0.25) / 0.75; m *= 1 + (e.mult - 1) * Math.max(0, k); }
      else m *= e.mult;
    });
    return m;
  }

  function demandOf(g, d, sec, t) { return sec.base * (sec.pref[d.id] || 1) * eraMult(sec, t) * seasonMult(d, t) * effectMult(g, d.id, sec.id, t) * d.traffic; }

  /* ---------- haber ve uyarı ---------- */
  function addNews(g, text, kind) { g.news.unshift({ t: g.t, H: g.H, text, kind: kind || 'city' }); if (g.news.length > 90) g.news.length = 90; }

  function alert(g, text, level) {
    if (g.alerts.some(a => a.text === text && g.t - a.t < 4)) return;
    g.alerts.unshift({ t: g.t, H: g.H, text, level: level || 'warn' }); if (g.alerts.length > 12) g.alerts.length = 12;
    if (level !== 'info') g.nudge = g.H;
  }

  /* ---------- olaylar ---------- */
  function applyEvent(g, ev) {
    addNews(g, ev.news, 'event');
    ev.demand.forEach(e => g.effects.push({ mult: e.mult, shape: e.shape, sector: e.sector, district: e.district, start: g.t, end: g.t + e.weeks, name: ev.name }));
    if (ev.rate != null) g.rate = ev.rate;
    if (ev.crisis) {
      const w = ev.demand.length ? Math.max.apply(null, ev.demand.map(e => e.weeks)) : 26; g.crises.push({ start: g.t, end: g.t + w, hadShop: shopsOf(g, 'p').length > 0, done: false });
      if ((player(g).gold || 0) >= C.gold.crisisTam * C.gold.perTam) g.flags.goldCrisis = true;
    }
    if (ev.demand.length || ev.rate != null) alert(g, 'Gazete: ' + ev.news, 'info');
  }

  Object.assign(LM, { BETA, W0, QCOST, QUTIL, LONG_WEEKS, SHORT_WEEKS, SUPPLY, PLAYER_COLOR, MONTHS, DAYS, MDAYS, MSTART, YEAR_DAYS, C, num, clamp, avg, pick, yearOf, weekIn, fracYear, SEC, allSectors, firm, player, shopsOf, lvl, LOGO });
})(typeof window !== 'undefined' ? window : globalThis);
