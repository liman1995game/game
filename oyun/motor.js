/* ============================================================
   LİMAN 1995 · EKONOMİ MOTORU
   Oyunun kuralları burada; içerik veri/ klasöründen gelir.
   Zaman saat saat akar: her oyun saatinde semtlerdeki talep,
   o saatin yoğunluğuna göre dükkânlara dağılır. Hafta sonunda
   vergi, ölçek gideri, maaşlar, rakip kararları ve rapor gelir.
   ============================================================ */
(function (root) {
  'use strict';
  const BETA = 4.0, W0 = 0.5;
  const QCOST = [0, 0.85, 1.0, 1.3], QUTIL = [0, -0.35, 0, 0.35];
  const LONG_WEEKS = 104, SHORT_WEEKS = 26;
  const SUPPLY = { long: 1.0, short: 1.06, none: 1.45 };
  const PLAYER_COLOR = '#ff4d2e';
  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const MSTART = []; (function () { let a = 0; MDAYS.forEach(n => { MSTART.push(a); a += n; }); })();
  const YEAR_DAYS = 364;

  let C = null;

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

  /* ---------- veriyi oku ve doğrula ---------- */
  function init() {
    const V = root.LIMAN || {};
    const errors = [];
    const A = V.ayarlar || {};
    if (!V.ayarlar) errors.push('veri/ayarlar.js okunamadı. Dosyada bir virgül ya da tırnak eksik olabilir.');
    const startYear = Math.round(num(A.baslangicYili, 1995)), years = Math.max(1, Math.round(num(A.yilSayisi, 8)));
    C = { A, startYear, years, WEEKS: years * 52, HOURS: years * 52 * 168, errors, districts: [], DIST: {}, sectors: [], SEC: {}, events: [], eventLines: [], weights: {} };

    (Array.isArray(V.semtler) ? V.semtler : []).forEach((s, i) => {
      if (!s || !s.id) { errors.push('semtler.js: ' + (i + 1) + '. semtin id\'si yok.'); return; }
      const d = { id: String(s.id), name: String(s.ad || s.id), loc: String(s.bulunma || (s.ad || s.id) + '\'de'), desc: String(s.aciklama || ''),
        rent: num(s.kira, 800), wage: num(s.maas, 350), pool: Math.max(1, num(s.isgucu, 50)), traffic: num(s.trafik, 1),
        season: s.mevsim === 'okul' ? 'school' : s.mevsim === 'yaz' ? 'summer' : 'flat', weekend: num(s.haftaSonu, 1) };
      C.districts.push(d); C.DIST[d.id] = d;
    });
    if (!C.districts.length) errors.push('veri/semtler/semtler.js okunamadı ya da boş.');

    (Array.isArray(V.sektorler) ? V.sektorler : []).forEach((s, i) => {
      const sec = buildSector(s, i, errors);
      if (sec) { C.sectors.push(sec); C.SEC[sec.id] = sec; }
    });
    if (!C.sectors.length) errors.push('veri/sektorler/sektorler.js okunamadı ya da boş.');

    const J = V.isler || {};
    C.jobs = { base: num(J.tabanMaas, 900), durations: Array.isArray(J.sureler) && J.sureler.length ? J.sureler.map(x => Math.max(1, Math.round(num(x, 4)))) : [4],
      count: Math.max(1, Math.round(num(J.ilanSayisi, 5))), titles: J.unvanlar || {}, mult: J.carpanlar || {} };
    if (!V.isler) errors.push('veri/isler/isler.js okunamadı; varsayılan değerler kullanılıyor.');

    const G = V.gelisim || {};
    C.dev = { thresholds: Array.isArray(G.esikler) ? G.esikler.map(x => num(x, 1e9)) : [100, 250, 450, 700, 1000],
      skills: Array.isArray(G.beceriler) && G.beceriler.length ? G.beceriler : [{ id: 'satis', ad: 'Satış' }, { id: 'pazarlik', ad: 'Pazarlık' }, { id: 'yonetim', ad: 'Yönetim' }],
      pts: Object.assign({ isHaftasi: 25, yeniSektor: 50, karliSube: 8, subeYonetimi: 4, sozlesme: 15, ihale: 30 }, G.puanlar || {}),
      jobSkill: G.isBecerisi || {}, titles: Array.isArray(G.unvanlar) ? G.unvanlar : [[0, 'Çırak']] };

    const R = V.rakipler || {};
    C.npc = { start: Array.isArray(R.baslangic) ? R.baslangic : [], names: Array.isArray(R.isimler) && R.isimler.length ? R.isimler : ['Yeni'],
      colors: Array.isArray(R.renkler) && R.renkler.length ? R.renkler : ['#5b7c99'] };
    C.npc.start.forEach(n => (n.dukkanlar || []).forEach(x => { if (!C.SEC[x[0]] || !C.DIST[x[1]]) errors.push('rakipler.js: "' + n.ad + '" için bilinmeyen sektör ya da semt: ' + x[0] + ' / ' + x[1]); }));

    C.events = parseEvents(V.olaylarMetni, errors);
    return { errors };
  }

  function buildSector(s, i, errors) {
    if (!s || !s.id) { errors.push('sektorler.js: ' + (i + 1) + '. sektörün id\'si yok.'); return null; }
    for (const k of ['fiyat', 'maliyet', 'kapasite', 'kurulum', 'talep']) {
      if (!isFinite(Number(s[k]))) { errors.push('sektorler.js: "' + s.id + '" için ' + k + ' bir sayı olmalı.'); return null; }
    }
    let unlock = 0;
    if (s.acilis) { const p = parseDate(s.acilis); if (p) unlock = Math.max(0, Math.floor(p.day / 7)); else errors.push('sektorler.js: "' + s.id + '" açılış tarihi anlaşılmadı: ' + s.acilis); }
    const pref = {}; C.districts.forEach(d => { pref[d.id] = num(s.semtIlgisi && s.semtIlgisi[d.id], 1); });
    const era = (Array.isArray(s.cag) ? s.cag : [[C.startYear, 1]]).filter(p => Array.isArray(p) && p.length >= 2).map(p => [num(p[0], C.startYear), num(p[1], 1)]).sort((a, b) => a[0] - b[0]);
    const sa = s.saatler || {};
    return { id: String(s.id), name: String(s.ad || s.id), short: String(s.kisa || s.ad || s.id), ref: num(s.fiyat, 5), unit: num(s.maliyet, 2),
      cap: Math.max(1, num(s.kapasite, 300)), setup: num(s.kurulum, 30000), base: num(s.talep, 1500), rentF: num(s.kiraOrani, 1),
      unlock, unlockNews: s.acilisHaberi ? String(s.acilisHaberi) : '', pref, era: era.length ? era : [[C.startYear, 1]],
      open: Array.isArray(sa.acik) && sa.acik.length === 2 ? [num(sa.acik[0], 9), num(sa.acik[1], 21)] : [9, 21],
      peaks: Array.isArray(sa.yogun) ? sa.yogun.map(x => num(x, 12)) : [12, 18], weekend: num(s.haftaSonu, 1),
      thoughts: Array.isArray(s.dusunceler) && s.dusunceler.length ? s.dusunceler.map(String) : ['...'],
      insights: Array.isArray(s.ipuclari) ? s.ipuclari.map(String) : [], tenders: s.ihaleler || {},
      suffixes: Array.isArray(s.ekler) && s.ekler.length ? s.ekler.map(String) : [String(s.kisa || s.ad || s.id)] };
  }

  function findScope(tok) {
    const n = norm(tok); if (!n) return null;
    for (const s of C.sectors) if (n === norm(s.id) || n === norm(s.name) || n === norm(s.short)) return { sector: s.id };
    for (const d of C.districts) if (n === norm(d.id) || n === norm(d.name)) return { district: d.id };
    return null;
  }
  function parseEffect(text, where, errors) {
    const out = { demand: [], rate: null, crisis: false };
    const clauses = String(text || '').split(/[;,]/).map(x => x.trim()).filter(Boolean);
    for (const cl of clauses) {
      if (cl === '-' || norm(cl) === 'yok') continue;
      const toks = cl.split(/\s+/);
      const low = toks.map(norm);
      if (low.length === 1 && low[0] === 'kriz') { out.crisis = true; continue; }
      const fi = low.indexOf('faiz');
      if (fi >= 0) {
        const v = toks.slice(fi + 1).join(' ').match(/%?\s*(\d+(?:[.,]\d+)?)/);
        if (!v) { errors.push(where + ': faiz oranı yok ("faiz %48" gibi yaz).'); return null; }
        out.rate = Number(v[1].replace(',', '.')) / 100; continue;
      }
      const ki = low.findIndex(x => x === 'talep' || x === 'dalga');
      if (ki < 0) { errors.push(where + ': "' + cl + '" anlaşılmadı. "talep %72 30 hafta", "atari dalga %150 10 hafta", "faiz %48" ya da "kriz" yaz.'); return null; }
      const eff = { shape: low[ki] === 'dalga' ? 'wave' : 'flat', sector: null, district: null, mult: 1, weeks: 0 };
      for (const tk of toks.slice(0, ki)) {
        const sc = findScope(tk);
        if (!sc) { errors.push(where + ': "' + tk + '" ne bir sektör ne bir semt. Sektörler: ' + C.sectors.map(s => s.id).join(', ') + '; semtler: ' + C.districts.map(d => d.id).join(', ')); return null; }
        Object.assign(eff, sc);
      }
      const rest = toks.slice(ki + 1).join(' ');
      const pm = rest.match(/%\s*(\d+(?:[.,]\d+)?)/);
      if (!pm) { errors.push(where + ': oran yok ("%72" gibi yaz).'); return null; }
      eff.mult = Number(pm[1].replace(',', '.')) / 100;
      const dm = rest.replace(pm[0], ' ').match(/(\d+(?:[.,]\d+)?)\s*(hafta|ay|yıl|yil)/i);
      if (!dm) { errors.push(where + ': süre yok ("10 hafta", "3 ay" ya da "1 yıl" gibi yaz).'); return null; }
      const n = Number(dm[1].replace(',', '.')), u = norm(dm[2]);
      eff.weeks = Math.max(1, Math.round(u === 'hafta' ? n : u === 'ay' ? n * 4.33 : n * 52));
      out.demand.push(eff);
    }
    return out;
  }
  function parseEvents(text, errors) {
    const out = [], lines = [];
    let k = 0;
    String(text || '').split(/\r?\n/).forEach(line => {
      const raw = line.trim(); if (!raw || raw[0] === '#') return;
      k++;
      const parts = raw.split('|').map(x => x.trim());
      const where = 'Olaylar, ' + k + '. olay' + (parts[1] ? ' (' + parts[1] + ')' : '');
      const rec = { n: k, raw, ok: false, error: '' };
      lines.push(rec);
      const before = errors.length;
      if (parts.length < 4) { errors.push(where + ': 4 sütun olmalı: TARİH | ADI | ETKİSİ | MANŞET'); rec.error = errors[errors.length - 1]; return; }
      const d = parseDate(parts[0]);
      if (!d) { errors.push(where + ': tarih anlaşılmadı: "' + parts[0] + '". 1999-12 ya da 1999-12-31 gibi yaz.'); rec.error = errors[errors.length - 1]; return; }
      if (d.day < 0 || d.day >= C.years * YEAR_DAYS) { errors.push(where + ': tarih sezonun dışında (' + C.startYear + '-' + (C.startYear + C.years - 1) + ').'); rec.error = errors[errors.length - 1]; return; }
      const eff = parseEffect(parts[2], where, errors);
      if (!eff) { rec.error = errors.slice(before).join(' '); return; }
      const ev = { key: parts[0] + '|' + parts[1], label: parts[0], day: d.day, H: d.day * 24 + d.h, week: Math.floor(d.day / 7), name: parts[1] || 'Olay', news: parts[3] || parts[1] || 'Olay', effectText: parts[2] };
      Object.assign(ev, eff);
      rec.ok = true; rec.event = ev;
      out.push(ev);
    });
    C.eventLines = lines;
    return out.sort((a, b) => a.H - b.H);
  }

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
      bankrupt: false, retired: false, idle: 0, closed: 0 };
    g.firms.push(f); return f;
  }
  function addShop(g, f, did, sid, staff) {
    const sec = SEC(g, sid);
    const sh = { id: g.nextId++, firm: f.id, sector: sid, district: did, staff: staff || 2, price: sec.ref, quality: 2, age: 0, openedH: g.H,
      sold: 0, desired: 0, tenderUnits: 0, tenderRev: 0, revenue: 0, cost: 0, profit: 0, profitHist: [], revHist: [], util: 0, thought: '',
      hot: 0, cold: 0, loss: 0, auction: null, frozen: false, tWeek: 0, tRevWeek: 0, wageRate: 0, hSold: 0, hDes: 0, hTU: 0, hRev: 0, hProfit: 0, lw: null };
    const staffD = g.shops.filter(s => s.district === did).reduce((a, s) => a + s.staff, 0) + sh.staff;
    sh.wageRate = wageRate(g, C.DIST[did], f, staffD);
    g.shops.push(sh); return sh;
  }
  function createWorld(opts) {
    if (!C) init();
    opts = opts || {};
    const A = C.A;
    const g = { v: 2, mode: opts.mode === 'egitim' ? 'egitim' : 'canli', season: opts.season || 1, rs: (num(opts.seed, 1995) >>> 0) || 1995,
      H: 0, t: 0, weekStarted: -1, over: false, bankrupt: false, nextId: 1, sectors: {}, firms: [], shops: [], tenders: [], jobs: [],
      news: [], alerts: [], effects: [], crises: [], fired: {}, rate: num(A.faiz, 0.24), market: {}, awards: [], hist: [],
      flags: { million: false, crisis: false, wave: false, auction: false, cheat: false }, inventQuota: Math.round(num(A.icatHakki, 2)),
      calm: opts.mode === 'egitim', runwayWarned: 0, final: null, nudge: -1, dev: normDev(opts.dev), devLog: [], lastWeek: null };
    const p = newFirm(g, { id: 'p', name: str(opts.name, 28) || 'Yeni Esnaf', color: PLAYER_COLOR, isPlayer: true, cash: num(A.baslangicParasi, 1800), brand: 0, style: 'player', ads: 0 });
    p.job = null; p.salaries = 0;
    C.npc.start.forEach(n => {
      const f = newFirm(g, { name: String(n.ad || 'Rakip'), color: n.renk || '#5b7c99', cash: num(n.nakit, 30000), brand: num(n.marka, 0.1), style: n.tarz === 'holding' ? 'holding' : 'esnaf', ads: num(n.reklam, 0) });
      (n.dukkanlar || []).forEach(x => { if (SEC(g, x[0]) && C.DIST[x[1]]) addShop(g, f, x[1], x[0], Math.round(clamp(x[2], 1, 6))); });
    });
    weekStart(g);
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
  function netWorth(g, f) { let v = f.cash - f.debt; g.shops.forEach(s => { if (s.firm === f.id && SEC(g, s.sector)) v += shopValue(g, s); }); return v; }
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
    if (ev.crisis) { const w = ev.demand.length ? Math.max.apply(null, ev.demand.map(e => e.weeks)) : 26; g.crises.push({ start: g.t, end: g.t + w, hadShop: shopsOf(g, 'p').length > 0, done: false }); }
    if (ev.demand.length || ev.rate != null) alert(g, 'Gazete: ' + ev.news, 'info');
  }

  /* ---------- haftanın başı ---------- */
  function weekStart(g) {
    const t = g.t; g.weekStarted = t;
    C.events.forEach(ev => { if (ev.week === t && !g.fired[ev.key]) { g.fired[ev.key] = 1; applyEvent(g, ev); } });
    if (t > 0) allSectors(g).forEach(sec => {
      if (sec.unlock === t && !sec.invented) { const msg = sec.unlockNews || (sec.name + ' artık açılabilir.'); addNews(g, msg, 'event'); alert(g, msg + ' Haritada yeni sektör var.', 'info'); }
    });
    g.effects = g.effects.filter(e => e.end > t);
    g.crises.forEach(c => { if (!c.done && t >= c.end) { c.done = true; if (c.hadShop && shopsOf(g, 'p').length && netWorth(g, player(g)) > 0 && !g.bankrupt) g.flags.crisis = true; } });
    g.firms.forEach(f => { f.wk = { rev: 0, shopProfit: 0, fines: 0, net: 0, salary: 0 }; });
    g.shops.forEach(s => { s.sold = 0; s.desired = 0; s.tenderUnits = 0; s.tenderRev = 0; s.revenue = 0; s.cost = 0; s.tWeek = 0; s.tRevWeek = 0; });
    tenderLifecycle(g);
    g.tenders.forEach(td => { if (td.state === 'active' || td.state === 'npc') reserveTender(g, td); });
    const secs = allSectors(g);
    C.districts.forEach(d => secs.forEach(sec => {
      const key = d.id + ':' + sec.id, old = g.market[key];
      g.market[key] = { D: demandOf(g, d, sec, t), served: 0, hD: 0, hServed: 0, lw: old ? old.lw : null };
    }));
    const staffIn = {}; C.districts.forEach(d => { staffIn[d.id] = 0; });
    g.shops.forEach(s => { staffIn[s.district] = (staffIn[s.district] || 0) + s.staff; });
    g.shops.forEach(s => { s.wageRate = wageRate(g, C.DIST[s.district], firm(g, s.firm), staffIn[s.district]); });
    if (g.mode === 'canli') refreshJobs(g);
  }

  /* ---------- bir zaman dilimi: saat ya da bütün hafta ---------- */
  function slice(g, how, dry) {
    const whole = how === 'week', secs = allSectors(g);
    for (const d of C.districts) for (const sec of secs) {
      const mk = g.market[d.id + ':' + sec.id]; if (!mk) continue;
      const frac = whole ? 1 : weightsFor(d, sec)[how];
      const list = g.shops.filter(s => s.district === d.id && s.sector === sec.id);
      if (!whole) { mk.hD = mk.D * frac; mk.hServed = 0; }
      if (!list.length) continue;
      if (!(frac > 0) || !(mk.D > 0)) { list.forEach(s => { s.hSold = 0; s.hDes = 0; s.hTU = 0; s.hRev = 0; s.hProfit = 0; }); if (frac > 0 && !dry) chargeFixed(g, list, d, sec, frac); continue; }
      let W = 0;
      list.forEach(s => {
        const f = firm(g, s.firm);
        const U = -BETA * (s.price / sec.ref - 1) + QUTIL[s.quality] + 0.8 * f.brand
          - (f.isPlayer && supplyFactor(g, f, sec.id) > 1.3 ? 0.15 : 0) + (f.isPlayer ? 0.04 * lvl(g, 'satis') : 0);
        s.w = Math.exp(U); W += s.w;
      });
      const served = mk.D * frac * W / (W + W0);
      let over = 0;
      list.forEach(s => {
        const capH = sec.cap * s.staff * frac;
        s.hTU = Math.min(s.tWeek * frac, capH);
        s.hCapR = Math.max(0, capH - s.hTU);
        s.hDes = served * s.w / W; s.hSold = Math.min(s.hDes, s.hCapR); over += s.hDes - s.hSold;
      });
      if (over > 1e-9) {
        let sw = 0; list.forEach(s => { if (s.hCapR - s.hSold > 1e-9) sw += s.w; });
        if (sw > 0) list.forEach(s => { const sp = s.hCapR - s.hSold; if (sp > 1e-9) s.hSold += Math.min(sp, over * 0.6 * s.w / sw); });
      }
      list.forEach(s => {
        const f = firm(g, s.firm);
        const tp = s.tWeek > 0 ? s.tRevWeek / s.tWeek : 0;
        const rev = s.hSold * s.price + s.hTU * tp;
        const cost = (s.hSold + s.hTU) * sec.unit * QCOST[s.quality] * supplyFactor(g, f, sec.id) + (rentOf(g, d) * sec.rentF + (s.wageRate || d.wage) * s.staff) * frac;
        s.hRev = rev; s.hProfit = rev - cost;
        if (dry) return;
        s.sold += s.hSold; s.desired += s.hDes; s.tenderUnits += s.hTU; s.tenderRev += s.hTU * tp; s.revenue += rev; s.cost += cost;
        f.cash += rev - cost; f.wk.rev += rev; f.wk.shopProfit += rev - cost;
        mk.served += s.hSold; if (!whole) mk.hServed += s.hSold;
      });
    }
  }
  function chargeFixed(g, list, d, sec, frac) {
    list.forEach(s => {
      const f = firm(g, s.firm), cost = (rentOf(g, d) * sec.rentF + (s.wageRate || d.wage) * s.staff) * frac;
      s.cost += cost; s.hProfit = -cost; f.cash -= cost; f.wk.shopProfit -= cost;
    });
  }

  /* ---------- haftanın sonu ---------- */
  function weekEnd(g) {
    const t = g.t, p = player(g);
    g.shops.forEach(s => {
      const sec = SEC(g, s.sector); if (!sec) return;
      s.profit = s.revenue - s.cost;
      s.profitHist.push(s.profit); if (s.profitHist.length > 13) s.profitHist.shift();
      s.revHist.push(s.revenue); if (s.revHist.length > 13) s.revHist.shift();
      s.util = (s.sold + s.tenderUnits) / Math.max(1, sec.cap * s.staff); s.age++;
      const mkD = g.market[s.district + ':' + s.sector];
      s.lwPrev = s.lw;
      s.lw = { t, sold: s.sold, desired: s.desired, tenderUnits: s.tenderUnits, revenue: s.revenue, cost: s.cost, profit: s.profit, util: s.util, staff: s.staff, price: s.price,
        rv: g.shops.filter(x => x.district === s.district && x.sector === s.sector && x.firm !== s.firm && x.age > 0).length,
        sup: s.firm === 'p' ? supplyFactor(g, player(g), s.sector) : 1, D: mkD ? mkD.D : 0, cap: sec.cap * s.staff };
      s.thought = thoughtFor(g, s, sec);
    });
    Object.keys(g.market).forEach(k => { const mk = g.market[k]; mk.lw = { D: mk.D, served: mk.served, n: g.shops.filter(s => s.district + ':' + s.sector === k).length }; });

    g.firms.forEach(f => {
      if (f.bankrupt) return;
      const n = g.shops.filter(s => s.firm === f.id).length;
      const overhead = overheadOf(n, f.isPlayer ? g : null), mgr = f.manager ? 900 : 0, interest = f.debt * g.rate / 52;
      const pre = f.wk.shopProfit - overhead - f.ads - mgr - interest - f.wk.fines;
      f.p52.push(pre); if (f.p52.length > 52) f.p52.shift();
      const annual = avg(f.p52) * 52;
      const taxRate = 0.15 + 0.30 * (1 - Math.exp(-Math.max(0, annual) / 1.5e6));
      const tax = pre > 0 ? pre * taxRate : 0;
      f.cash -= overhead + f.ads + mgr + interest + f.wk.fines + tax;
      Object.assign(f.wk, { overhead, mgr, interest, tax, taxRate, pre, net: pre - tax, n });
      const target = 0.12 * Math.log(1 + f.ads / 400) + 0.025 * Math.min(n, 8) + (f.isPlayer ? 0 : 0.08);
      f.brand += (target - f.brand) * 0.04;
      if (!f.isPlayer) {
        const keep = f.style === 'holding' ? 400000 : 60000;
        if (f.cash > keep) f.cash -= (f.cash - keep) * (f.style === 'holding' ? 0.02 : 0.03);
        f.idle = n ? 0 : f.idle + 1;
        if (f.idle >= 26 && !f.retired) f.retired = true;
      }
    });

    payJob(g);
    p.lastWk = Object.assign({ t }, p.wk);
    devWeek(g);
    contractsTick(g);
    auctionsTick(g);
    g.firms.forEach((f, i) => { if (!f.isPlayer && !f.bankrupt && !f.retired) npcAct(g, f, i); });
    entrants(g);
    solvency(g);
    if (!g.over) advisor(g);

    const nw = netWorth(g, p);
    if (nw >= 1e6 && !g.flags.million) { g.flags.million = true; addNews(g, p.name + ' bir milyonu geçti! Gazeteciler kapıda.', 'you'); }
    if (t % 4 === 0) { const r = cityRanks(g); g.hist.push({ t, you: Math.round(nw), top: Math.round(r[0].nw), topName: r[0].f.name }); }
    if (t % 52 === 51) yearAwards(g);
    g.lastWeek = { t, net: Math.round(p.wk.net || 0), salary: Math.round(p.wk.salary || 0), cash: Math.round(p.cash) };
    g.t = t + 1;
    if (g.t >= C.WEEKS) finish(g);
  }

  /* ---------- zamanı ilerlet ---------- */
  function advanceTo(g, target) {
    target = Math.min(Math.floor(target), C.HOURS);
    let lastWhole = false;
    while (g.H < target && !g.over) {
      if (g.weekStarted !== g.t) weekStart(g);
      const how = g.H % 168;
      if (how === 0 && target - g.H >= 168) { slice(g, 'week'); g.H += 168; weekEnd(g); lastWhole = true; }
      else { slice(g, how); g.H += 1; lastWhole = false; if (g.H % 168 === 0) weekEnd(g); }
    }
    if (g.H >= C.HOURS && !g.over) finish(g);
    if (lastWhole && !g.over) peekHour(g);
    return g;
  }
  function peekHour(g) {
    if (g.over) return;
    if (g.weekStarted !== g.t) return;
    slice(g, g.H % 168, true);
  }
  function endWeekManual(g) { const target = (Math.floor(g.H / 168) + 1) * 168; return advanceTo(g, target); }

  /* ---------- sözleşmeli iş ---------- */
  function makeOffer(g, s, weeks) {
    const sec = SEC(g, s.sector), d = C.DIST[s.district], f = firm(g, s.firm);
    const wage = Math.round(C.jobs.base * num(C.jobs.mult[sec.id], 1) * (d.wage / 350) * (1 + 0.02 * (yearOf(g.t) - C.startYear)) * (1 + 0.02 * lvl(g, 'yonetim')) / 10) * 10;
    return { id: g.nextId++, shopId: s.id, firm: f.id, firmName: f.name, sector: sec.id, district: d.id, title: C.jobs.titles[sec.id] || 'Çalışan',
      wage, weeks: weeks || pick(g, C.jobs.durations), skill: C.dev.jobSkill[sec.id] || C.dev.skills[0].id, t: g.t };
  }
  function refreshJobs(g) {
    if (shopsOf(g, 'p').length) { g.jobs = []; return; }
    const cands = g.shops.filter(s => s.firm !== 'p' && !s.frozen && SEC(g, s.sector) && !SEC(g, s.sector).invented && C.DIST[s.district]);
    const bySec = {}; cands.forEach(s => { (bySec[s.sector] = bySec[s.sector] || []).push(s); });
    const secs = shuffle(g, Object.keys(bySec)).sort((a, b) => (g.dev.worked[a] ? 1 : 0) - (g.dev.worked[b] ? 1 : 0));
    const offers = [], used = {};
    for (const sid of secs) { if (offers.length >= C.jobs.count) break; const s = pick(g, bySec[sid]); used[s.id] = 1; offers.push(makeOffer(g, s)); }
    for (const s of shuffle(g, cands)) { if (offers.length >= C.jobs.count) break; if (!used[s.id]) { used[s.id] = 1; offers.push(makeOffer(g, s)); } }
    g.jobs = offers;
  }
  function forceJobs(g, specs) {
    g.jobs = [];
    specs.forEach(sp => {
      const s = g.shops.find(x => x.firm !== 'p' && x.sector === sp.sector && x.district === sp.district && (!sp.firmName || firm(g, x.firm).name === sp.firmName));
      if (s) g.jobs.push(makeOffer(g, s, sp.weeks || 1));
    });
    return g.jobs;
  }
  function acceptJob(g, id) {
    const p = player(g);
    if (p.job) return 'Zaten bir işte çalışıyorsun.';
    if (shopsOf(g, 'p').length) return 'Artık dükkân sahibisin; sözleşmeli iş alamazsın.';
    const o = g.jobs.find(x => x.id === id); if (!o) return 'Bu ilan kapandı.';
    if (!g.shops.some(s => s.id === o.shopId)) return 'Bu dükkân kapandı.';
    p.job = Object.assign({}, o, { startH: g.H, done: 0, paid: 0 });
    g.jobs = g.jobs.filter(x => x.id !== id);
    addNews(g, p.name + ', ' + o.firmName + ' dükkânında ' + o.title.toLocaleLowerCase('tr') + ' olarak işe başladı.', 'you');
    return '';
  }
  function quitJob(g) {
    const p = player(g); if (!p.job) return;
    addNews(g, p.name + ', ' + p.job.firmName + ' dükkânındaki işinden ayrıldı.', 'you');
    p.job = null;
  }
  function payJob(g) {
    const p = player(g), j = p.job; if (!j) return;
    if (!g.shops.some(s => s.id === j.shopId)) { alert(g, j.firmName + ' dükkânı kapandı; işin sona erdi.', 'warn'); p.job = null; return; }
    const wkStart = g.t * 168, hours = Math.max(0, Math.min(168, wkStart + 168 - Math.max(j.startH, wkStart)));
    if (hours <= 0) return;
    const pay = Math.round(j.wage * hours / 168), sec = SEC(g, j.sector);
    p.cash += pay; p.wk.salary = (p.wk.salary || 0) + pay; p.wk.net = (p.wk.net || 0) + pay; p.salaries++;
    j.done += hours / 168; j.paid += pay;
    addXP(g, j.skill, C.dev.pts.isHaftasi * hours / 168, j.title + ' olarak çalıştın');
    if (!g.dev.worked[j.sector]) {
      g.dev.worked[j.sector] = 1;
      addXP(g, j.skill, C.dev.pts.yeniSektor, sec.name + ' içeriden öğrenildi');
      alert(g, 'Bilgi defterine yeni sayfa: ' + sec.name + '. Bu sektörün sırları artık sende.', 'info');
    }
    if (j.done >= j.weeks - 0.01) {
      addNews(g, p.name + ', ' + j.firmName + ' dükkânındaki sözleşmesini tamamladı ve bonservisini aldı.', 'you');
      alert(g, 'İş sözleşmen bitti. Yeni bir ilana başvur ya da kendi dükkânını aç.', 'info');
      p.job = null;
    }
  }
  function devWeek(g) {
    const mine = shopsOf(g, 'p'); if (!mine.length) return;
    let good = 0; mine.forEach(s => { if (s.profit > 0) good++; });
    if (good) addXP(g, 'satis', C.dev.pts.karliSube * good, good + ' dükkânın kâr etti');
    addXP(g, 'yonetim', C.dev.pts.subeYonetimi * mine.length, mine.length + ' dükkân yönettin');
  }

  /* ---------- ihaleler ---------- */
  function tenderName(sec, did) { return (sec.tenders && sec.tenders[did]) || (C.DIST[did].name + ' ' + sec.short + ' ihalesi'); }
  function reserveTender(g, td) {
    const owner = firm(g, td.owner), sec = SEC(g, td.sector); if (!owner || !sec) return;
    const list = g.shops.filter(s => s.firm === td.owner && s.district === td.district && s.sector === td.sector);
    if (!list.length) {
      if (owner.isPlayer) {
        const fine = Math.round(td.units * td.price * 2);
        owner.wk.fines += fine; td.state = 'lost';
        alert(g, '"' + td.name + '" sözleşmesini bozdun: şube yok. Ceza ' + fmt(fine) + ' ₺', 'bad');
      } else { td.state = 'open'; td.owner = null; td.deadline = g.t + 6; }
      return;
    }
    const total = list.reduce((a, s) => a + sec.cap * s.staff, 0);
    const served = Math.min(td.units, total);
    list.forEach(s => { const u = served * (sec.cap * s.staff) / total; s.tWeek += u; s.tRevWeek += u * td.price; });
    if (served < td.units) {
      const fine = Math.round((td.units - served) * td.price * 0.5);
      owner.wk.fines += fine;
      if (owner.isPlayer && g.t % 4 === 0) alert(g, '"' + td.name + '" için kapasite yetmiyor: haftalık ceza ' + fmt(fine) + ' ₺', 'warn');
    }
  }
  function tenderLifecycle(g) {
    const t = g.t;
    g.tenders.forEach(td => {
      if (td.state === 'open' && t >= td.deadline) {
        const c = g.shops.filter(s => s.firm !== 'p' && s.district === td.district && s.sector === td.sector);
        if (c.length) { td.state = 'npc'; td.owner = c[0].firm; td.ends = t + td.weeks; addNews(g, firm(g, c[0].firm).name + ', "' + td.name + '" ihalesini aldı.', 'city'); }
        else td.state = 'gone';
      } else if ((td.state === 'active' || td.state === 'npc') && t >= td.ends) {
        if (td.state === 'active') { td.state = 'renewal'; td.deadline = t + 4; td.price = +(td.price * (0.97 + rnd(g) * 0.08)).toFixed(2); alert(g, '"' + td.name + '" bitti. 4 hafta içinde yenilemezsen rakibe geçer.', 'warn'); }
        else { td.state = 'open'; td.owner = null; td.deadline = t + 6; addNews(g, '"' + td.name + '" ihalesi yeniden açıldı.', 'city'); }
      } else if (td.state === 'renewal' && t >= td.deadline) {
        const c = g.shops.filter(s => s.firm !== 'p' && s.district === td.district && s.sector === td.sector);
        if (c.length) { td.state = 'npc'; td.owner = c[0].firm; td.ends = t + td.weeks; alert(g, 'Yenilemedin: "' + td.name + '" artık ' + firm(g, td.owner).name + ' yönetiyor.', 'bad'); }
        else { td.state = 'gone'; alert(g, 'Yenilemedin: "' + td.name + '" sona erdi.', 'bad'); }
      } else if (td.state === 'open' && td.deadline - t === 2) alert(g, '"' + td.name + '" ihalesine son 2 hafta.', 'info');
    });
    g.tenders = g.tenders.filter(td => td.state !== 'gone' && td.state !== 'lost');
    if (!g.calm && t > 3 && rnd(g) < 0.13 && g.tenders.filter(x => x.state === 'open').length < 3) {
      const secs = allSectors(g).filter(s => t >= s.unlock && eraMult(s, t) >= 0.5 && !s.invented);
      if (secs.length) {
        const sec = pick(g, secs);
        const ds = C.districts.filter(x => !g.tenders.some(td => td.sector === sec.id && td.district === x.id)).sort((a, b) => (sec.pref[b.id] || 1) - (sec.pref[a.id] || 1));
        const d = ds.length ? (rnd(g) < 0.6 ? ds[0] : pick(g, ds)) : null;
        if (d) {
          const units = Math.round(((120 + rnd(g) * 300) * Math.min(1, sec.cap / 450)) / 10) * 10;
          const td = { id: g.nextId++, name: tenderName(sec, d.id), sector: sec.id, district: d.id, units,
            price: +(sec.ref * (0.82 + rnd(g) * 0.12)).toFixed(2), weeks: rnd(g) < 0.5 ? 26 : 52, deadline: t + 6, state: 'open', owner: null, ends: 0 };
          g.tenders.push(td);
          alert(g, 'Yeni ihale: "' + td.name + '" (' + d.name + ', ' + td.weeks + ' hafta). 6 hafta içinde al, yoksa rakip alır.', 'warn');
        }
      }
    }
  }
  function forceTender(g, sid, did, units, weeks) {
    const sec = SEC(g, sid);
    g.tenders = g.tenders.filter(x => !(x.sector === sid && x.district === did && x.state === 'open'));
    const td = { id: g.nextId++, name: tenderName(sec, did), sector: sid, district: did, units, price: +(sec.ref * 0.9).toFixed(2), weeks, deadline: g.t + 6, state: 'open', owner: null, ends: 0 };
    g.tenders.push(td);
    alert(g, 'Yeni ihale: "' + td.name + '" (' + C.DIST[did].name + ', ' + weeks + ' hafta). 6 hafta içinde al, yoksa rakip alır.', 'warn');
    return td;
  }

  /* ---------- tedarik sözleşmeleri ---------- */
  function contractsTick(g) {
    const p = player(g);
    Object.keys(p.contracts).forEach(sid => {
      const c = p.contracts[sid], left = c.ends - g.t - 1, sec = SEC(g, sid);
      if (!sec || !g.shops.some(s => s.firm === 'p' && s.sector === sid)) return;
      if (left === 8) alert(g, sec.name + ' tedarik sözleşmen 8 hafta sonra bitiyor.', 'info');
      if (left === 4) alert(g, sec.name + ' tedarik sözleşmen 4 hafta sonra bitiyor. Yenilemezsen maliyet %45 artar.', 'warn');
      if (left === 1) alert(g, sec.name + ' tedarik sözleşmen haftaya bitiyor!', 'warn');
      if (left === 0) {
        if (p.manager) { c.type = 'short'; c.ends = g.t + 1 + SHORT_WEEKS; addNews(g, 'Müdürün ' + sec.name + ' tedarikini 26 hafta yeniledi (biraz pahalıya).', 'you'); }
        else alert(g, sec.name + ' tedarik sözleşmen bitti: artık piyasadan %45 pahalı alıyorsun.', 'bad');
      }
    });
    if (p.manager) g.shops.forEach(s => { if (s.firm !== 'p' || s.frozen) return; const sec = SEC(g, s.sector); s.price = +(s.price + (sec.ref - s.price) * 0.25).toFixed(2); });
  }

  /* ---------- açık artırma ---------- */
  function auctionsTick(g) {
    g.shops.forEach(s => {
      const a = s.auction; if (!a) return;
      const fair = shopValue(g, s);
      g.firms.filter(f => !f.isPlayer && !f.bankrupt && !f.retired && f.cash > 15000).forEach(f => {
        if (a.vals[f.id] == null) a.vals[f.id] = fair * (0.75 + rnd(g) * 0.5);
        const cap = Math.min(a.vals[f.id], f.cash * 0.9);
        if (a.highFirm === f.id || cap <= a.high * 1.03 || rnd(g) > 0.5) return;
        const bid = Math.round(Math.min(cap, Math.max(a.high * (1.03 + rnd(g) * 0.07), fair * (0.5 + rnd(g) * 0.2))) / 500) * 500;
        if (bid <= a.high) return;
        a.high = bid; a.highFirm = f.id; a.bids.unshift({ t: g.t, firm: f.name, amount: bid });
        if (a.ends - g.t <= 1 && a.ext < 2) { a.ends++; a.ext++; a.bids[0].ext = true; }
      });
      if (g.t >= a.ends) {
        const sec = SEC(g, s.sector), dn = C.DIST[s.district].name;
        if (a.highFirm) {
          const buyer = firm(g, a.highFirm), seller = firm(g, s.firm);
          buyer.cash -= a.high; seller.cash += a.high; s.firm = buyer.id; s.auction = null; s.frozen = false;
          if (seller.isPlayer) {
            if (a.high >= 150000) g.flags.auction = true;
            alert(g, 'İhale kapandı: ' + dn + ' ' + sec.short + ' şubeni ' + buyer.name + ' ' + fmt(a.high) + ' ₺ ile aldı.', 'info');
            addNews(g, buyer.name + ', ' + seller.name + ' şirketinin ' + dn + ' ' + sec.short + ' şubesini ihalede ' + fmt(a.high) + ' ₺ ile aldı.', 'you');
          }
        } else { s.auction = null; s.frozen = false; if (firm(g, s.firm).isPlayer) alert(g, 'İhaleye teklif gelmedi: ' + dn + ' ' + sec.short + ' şuben sende kaldı.', 'info'); }
      }
    });
  }

  /* ---------- rakipler ---------- */
  function thoughtFor(g, s, sec) {
    const f = firm(g, s.firm);
    if (s.util > 0.98) return 'Sıra çok uzun!';
    if (s.price > sec.ref * 1.3) return 'Bu fiyata mı? Pahalı!';
    if (s.price < sec.ref * 0.85) return 'Çok ucuz, harika!';
    if (f.isPlayer && supplyFactor(g, f, sec.id) > 1.3) return 'Malzeme bayat gibi...';
    if (s.quality === 3) return 'Burası çok kaliteli!';
    if (s.util < 0.35) return 'Burası bomboş...';
    return sec.thoughts[(s.id + g.t) % sec.thoughts.length];
  }
  function npcAct(g, f, fi) {
    g.shops.filter(s => s.firm === f.id && !s.frozen).forEach(s => {
      const sec = SEC(g, s.sector); if (!sec) return;
      const u = s.util;
      if (u > 0.97) { s.hot++; s.cold = 0; if (s.hot >= 3 && s.staff < 6 && s.profit > 0) { s.staff++; s.hot = 0; } else if (s.price < sec.ref * 1.5) s.price = +(s.price * 1.02).toFixed(2); }
      else if (u < 0.55) { s.cold++; s.hot = 0; if (s.cold >= 4 && s.staff > 1) { s.staff--; s.cold = 0; } else if (s.price > Math.max(sec.ref * 0.8, sec.unit * 1.25)) s.price = +(s.price * 0.985).toFixed(2); }
      else { s.hot = 0; s.cold = 0; }
      s.loss = s.profit < 0 ? s.loss + 1 : 0;
      if (s.loss >= 10) closeShopInternal(g, s, true);
    });
    if (!g.calm && (g.t + fi) % 6 === 0) npcExpand(g, f);
  }
  function marketEstimate(g, d, sec, staff) {
    const mk = g.market[d.id + ':' + sec.id];
    const D = mk ? mk.D : sec.base * (sec.pref[d.id] || 1) * eraMult(sec, g.t) * d.traffic;
    const n = g.shops.filter(s => s.district === d.id && s.sector === sec.id).length;
    const sold = Math.min(sec.cap * staff, D / (n + 1 + W0));
    return sold * (sec.ref - sec.unit) - rentOf(g, d) * sec.rentF - staff * d.wage;
  }
  function expectedDemand(g, did, sid) {
    const d = C.DIST[did], sec = SEC(g, sid), mk = g.market[did + ':' + sid];
    const D = mk ? mk.D : sec.base * (sec.pref[did] || 1) * eraMult(sec, g.t) * d.traffic;
    const n = g.shops.filter(s => s.district === did && s.sector === sid).length;
    return D / (n + 1 + W0);
  }
  function npcExpand(g, f) {
    const max = f.style === 'holding' ? 22 : f.style === 'esnaf' ? 3 : 4;
    if (g.shops.filter(s => s.firm === f.id).length >= max) return;
    let best = null;
    const own = {}; g.shops.forEach(s => { if (s.firm === f.id) own[s.sector] = 1; });
    C.districts.forEach(d => allSectors(g).forEach(sec => {
      if (g.t < sec.unlock || f.cash < sec.setup * 1.6) return;
      if (f.style === 'holding' && sec.setup < 20000) return;
      if (f.style !== 'holding' && !own[sec.id]) return;
      const e = eraMult(sec, g.t); if (e < 0.6 || eraMult(sec, g.t + 52) < e * 0.8) return;
      const est = marketEstimate(g, d, sec, 3);
      if (est > Math.max(600, sec.setup * 0.04) && (!best || est > best.est)) best = { d, sec, est };
    }));
    if (best && rnd(g) < (f.style === 'holding' ? 0.7 : 0.35)) {
      f.cash -= best.sec.setup; addShop(g, f, best.d.id, best.sec.id, 3);
      if (f.style === 'holding' || rnd(g) < 0.5) addNews(g, f.name + ' ' + best.d.loc + ' ' + best.sec.short + ' açtı.', 'city');
    }
  }
  function spawnEntrant(g, did, sid) {
    const sec = SEC(g, sid);
    let name = pick(g, C.npc.names) + ' ' + pick(g, sec.suffixes), k = 2;
    while (g.firms.some(f => f.name === name)) name = pick(g, C.npc.names) + ' ' + pick(g, sec.suffixes) + (k++ > 3 ? ' ' + k : '');
    const f = newFirm(g, { name, color: C.npc.colors[g.firms.length % C.npc.colors.length], cash: Math.round(sec.setup * 0.6), brand: 0.05, style: 'girisimci', ads: 0 });
    addShop(g, f, did, sid, 2);
    addNews(g, 'Yeni rakip: ' + name + ' ' + C.DIST[did].loc + ' kepenk açtı.' + (sec.invented ? ' Fikrini kopyaladılar!' : ''), 'city');
  }
  function entrants(g) {
    if (g.calm || g.firms.filter(f => !f.bankrupt && !f.retired).length > 30) return;
    C.districts.forEach(d => allSectors(g).forEach(sec => {
      if (g.t < sec.unlock + 4) return;
      const list = g.shops.filter(s => s.district === d.id && s.sector === sec.id);
      const e = eraMult(sec, g.t); let pr = 0;
      const bar = clamp(sec.setup * 0.06, 500, 1800), bar0 = clamp(sec.setup * 0.03, 300, 900);
      if (!list.length) { if (e >= 0.6 && marketEstimate(g, d, sec, 2) > bar0) pr = 0.02; }
      else if (list.length <= 3 && e >= 0.5) { const a = avg(list.map(s => avg(s.profitHist))); if (a > bar) pr = 0.03 + Math.min(0.05, (a - bar) / (bar * 22)); }
      if (pr > 0 && rnd(g) < pr) spawnEntrant(g, d.id, sec.id);
    }));
  }
  function forceEntrant(g, did, sid, name) {
    const sec = SEC(g, sid);
    const f = newFirm(g, { name, color: '#6a7f8f', cash: Math.round(sec.setup * 0.6), brand: 0.12, style: 'girisimci', ads: 0 });
    const s = addShop(g, f, did, sid, 3); s.price = +(sec.ref * 0.95).toFixed(2);
    addNews(g, 'Yeni rakip: ' + name + ' ' + C.DIST[did].loc + ' kepenk açtı.', 'city');
    return f;
  }
  function closeShopInternal(g, s, npc) {
    const f = firm(g, s.firm), sec = SEC(g, s.sector);
    f.cash += Math.round(equipValue(g, s) * 0.5);
    g.shops = g.shops.filter(x => x !== s); f.closed++;
    g.tenders.forEach(td => { if (td.owner === f.id && td.district === s.district && td.sector === s.sector && !f.isPlayer && !g.shops.some(x => x.firm === f.id && x.district === s.district && x.sector === s.sector)) { td.state = 'open'; td.owner = null; td.deadline = g.t + 6; } });
    if (npc && rnd(g) < 0.7) addNews(g, f.name + ' ' + C.DIST[s.district].name + ' ' + sec.short + ' şubesini kapattı.', 'city');
  }
  function solvency(g) {
    g.firms.forEach(f => {
      if (f.bankrupt) return;
      if (f.isPlayer) {
        if (f.cash < 0) {
          const room = loanLimit(g, f) - f.debt, need = Math.ceil((-f.cash + 2000) / 1000) * 1000;
          if (room >= need) { f.debt += need; f.cash += need; alert(g, 'Kasa eksiye düştü: banka ' + fmt(need) + ' ₺ kredi açtı.', 'warn'); }
          else {
            if (room > 0) { f.debt += room; f.cash += room; }
            const mine = g.shops.filter(s => s.firm === f.id).sort((a, b) => avg(a.profitHist) - avg(b.profitHist));
            while (f.cash < 0 && mine.length) { const s = mine.shift(); alert(g, 'Banka haciz koydu: ' + C.DIST[s.district].name + ' ' + SEC(g, s.sector).short + ' şuben yok pahasına satıldı.', 'bad'); closeShopInternal(g, s, false); }
            if (f.cash < 0) { f.bankrupt = true; g.bankrupt = true; addNews(g, f.name + ' iflas etti. Kepenkler indi.', 'you'); finish(g); }
          }
        }
        return;
      }
      if (f.cash < -15000) {
        const mine = g.shops.filter(s => s.firm === f.id).sort((a, b) => avg(a.profitHist) - avg(b.profitHist));
        while (f.cash < 0 && mine.length) closeShopInternal(g, mine.shift(), true);
        if (f.cash < 0 && !g.shops.some(s => s.firm === f.id)) { f.bankrupt = true; addNews(g, f.name + ' iflas etti.', 'city'); }
      }
    });
  }

  /* ---------- ödüller ve final ---------- */
  function yearAwards(g) {
    const y = yearOf(g.t);
    const prof = g.shops.map(s => ({ s, p: avg(s.profitHist) })).sort((a, b) => b.p - a.p)[0];
    const busy = C.districts.map(d => ({ d, v: g.shops.filter(s => s.district === d.id).reduce((a, s) => a + s.sold, 0) })).sort((a, b) => b.v - a.v)[0];
    const cheap = g.shops.filter(s => s.sector === 'kahve').sort((a, b) => a.price - b.price)[0];
    const items = [];
    if (prof) items.push('En kârlı şube: ' + firm(g, prof.s.firm).name + ' (' + C.DIST[prof.s.district].name + ' ' + SEC(g, prof.s.sector).short + ')');
    if (busy) items.push('En kalabalık semt: ' + busy.d.name);
    if (cheap) items.push('En ucuz kahve: ' + firm(g, cheap.firm).name + ' (' + cheap.price.toFixed(2).replace('.', ',') + ' ₺)');
    g.awards.unshift({ y, items });
    addNews(g, 'Yılın Ödülleri ' + y + ': ' + items.join('; '), 'award');
  }
  function cityRanks(g) { return g.firms.filter(f => f.isPlayer || (!f.bankrupt && !f.retired)).map(f => ({ f, nw: netWorth(g, f) })).sort((a, b) => b.nw - a.nw); }
  function districtRanks(g, did) {
    const m = {};
    g.shops.forEach(s => { if (s.district === did) m[s.firm] = (m[s.firm] || 0) + s.revHist.reduce((a, x) => a + x, 0); });
    return Object.keys(m).map(id => ({ f: firm(g, id), rev: m[id] })).filter(x => x.rev > 0).sort((a, b) => b.rev - a.rev);
  }
  function finish(g) {
    if (g.final) return;
    g.over = true;
    const p = player(g), ranks = cityRanks(g), cityRank = ranks.findIndex(r => r.f.isPlayer) + 1;
    const medals = [];
    if (!g.bankrupt && shopsOf(g, 'p').length) {
      if (cityRank === 1) medals.push({ id: 'city1', title: 'Şehir 1.\'si', sub: 'Liman\'ın en büyüğü' });
      else if (cityRank <= 3) medals.push({ id: 'city3', title: 'Şehir ilk 3', sub: cityRank + '. sıra' });
      C.districts.forEach(d => { const r = districtRanks(g, d.id); if (r.length && r[0].f.isPlayer) medals.push({ id: 'semt-' + d.id, title: 'Semt 1.\'si', sub: d.name }); });
    }
    if (g.flags.crisis) medals.push({ id: 'crisis', title: 'Krizden sağ çıkan', sub: 'Krizde kepenk indirmedi' });
    if (g.flags.million) medals.push({ id: 'million', title: 'İlk milyon', sub: 'Şirket değeri 1.000.000 ₺' });
    if (g.flags.wave) medals.push({ id: 'wave', title: 'Dalga avcısı', sub: 'Yeni sektöre ilk 6 ayda girdi' });
    if (g.flags.auction) medals.push({ id: 'auction', title: 'İhale ustası', sub: 'Şubesini 150.000 ₺ üstüne sattı' });
    const inv = g.shops.filter(s => s.firm === 'p' && SEC(g, s.sector) && SEC(g, s.sector).invented && avg(s.profitHist) > 0);
    if (inv.length) medals.push({ id: 'inventor', title: 'Mucit', sub: SEC(g, inv[0].sector).name });
    if (g.flags.cheat) medals.push({ id: 'cheat', title: 'Hile kodu denedi', sub: 'Hiçbir şey olmadı' });
    g.final = { season: g.season, cityRank, of: ranks.length, nw: Math.round(netWorth(g, p)), medals, year: yearOf(Math.min(g.t, C.WEEKS - 1)), bankrupt: g.bankrupt };
  }

  /* ---------- danışman ---------- */
  function diagnose(g, s) {
    const sec = SEC(g, s.sector), f = player(g), dd = C.DIST[s.district];
    const e = eraMult(sec, g.t), e2 = eraMult(sec, g.t + 52), n = g.shops.filter(x => x.district === s.district && x.sector === s.sector).length;
    if (supplyFactor(g, f, sec.id) > 1.3) return 'Tedarik sözleşmen yok, malı %45 pahalı alıyorsun. Sözleşmeler sekmesinden imzala.';
    if (seasonMult(dd, g.t) < 0.8) return dd.season === 'school' ? 'Yaz tatili: öğrenciler gitti, Eylül\'de dönerler. O zamana kadar personeli azalt.' : 'Kış: ' + dd.loc + ' turist yok, yazın talep katlanır. Yaza kadar personeli azalt.';
    if (effectMult(g, dd.id, sec.id, g.t) < 0.9) return 'Şehirde talep düştü (gazeteye bak). Geçene kadar personeli azalt, fiyatı koru.';
    if (e2 < e * 0.8) return 'Bu sektör sönüyor. Değeri düşmeden açık ihaleye çıkar ya da kapat.';
    if (s.util < 0.5 && s.staff > 1) return 'Kapasitenin yarısı boş: personeli azalt.';
    if (s.price > sec.ref * 1.1) return 'Fiyatın piyasanın üstünde, müşteri kaçıyor: fiyatı düşür.';
    if (n >= 4) return 'Bu pazarda ' + n + ' dükkân var, pasta küçüldü. Başka semtte büyümeyi düşün.';
    if (s.quality === 3) return 'Lüks kalitenin maliyeti yüksek; müşteri bunu ödemiyor olabilir.';
    if (s.util > 0.97) return 'Dükkân dolu ama kâr yok: fiyatı biraz artır.';
    return 'Kira ve ücretler bu cirayı kaldırmıyor. Personeli azalt ya da daha ucuz bir semte geç.';
  }
  function advisor(g) {
    const p = player(g);
    g.shops.forEach(s => {
      if (s.firm !== 'p' || s.frozen) return;
      const nm = C.DIST[s.district].name + ' ' + SEC(g, s.sector).short;
      s.ploss = s.profit < 0 ? (s.ploss || 0) + 1 : 0;
      s.pfull = s.util > 0.98 ? (s.pfull || 0) + 1 : 0;
      if (s.ploss === 2 || s.ploss === 8) alert(g, 'Danışman: ' + nm + ' ' + s.ploss + ' haftadır zararda. ' + diagnose(g, s), 'bad');
      if (s.pfull === 3) alert(g, 'Danışman: ' + nm + ' tıklım tıklım, müşteri kaçıyor. Personel ekle ya da fiyatı biraz artır.', 'info');
    });
    const net = p.wk.net || 0;
    if (net < 0 && p.cash > 0 && p.cash / -net < 10) { if (!g.runwayWarned) { g.runwayWarned = g.t + 1; alert(g, 'Danışman: bu gidişle kasa ' + Math.max(1, Math.floor(p.cash / -net)) + ' haftada biter.', 'bad'); } }
    else if (net >= 0) g.runwayWarned = 0;
  }

  /* ---------- oyuncu aksiyonları ---------- */
  function canOpen(g, did, sid) {
    const sec = SEC(g, sid), p = player(g);
    if (g.over) return 'Sezon bitti';
    if (!sec || !C.DIST[did]) return 'Bilinmeyen dükkân';
    if (g.t < sec.unlock) return yearOf(sec.unlock) + '\'de açılır';
    if (p.cash < sec.setup) return 'Kasa yetmiyor';
    return '';
  }
  function openShop(g, did, sid) {
    const why = canOpen(g, did, sid); if (why) return why;
    const sec = SEC(g, sid), p = player(g);
    p.cash -= sec.setup;
    const s = addShop(g, p, did, sid, 2);
    if (!g.market[did + ':' + sid]) g.market[did + ':' + sid] = { D: demandOf(g, C.DIST[did], sec, g.t), served: 0, hD: 0, hServed: 0, lw: null };
    addNews(g, p.name + ' ' + C.DIST[did].loc + ' ' + sec.short + ' açtı.', 'you');
    if (sec.unlock > 0 && g.t - sec.unlock <= 26) g.flags.wave = true;
    const c = p.contracts[sid];
    if (!c || c.ends <= g.t) alert(g, sec.name + ' için tedarik sözleşmen yok: malzemeyi %45 pahalı alıyorsun. Sözleşmeler sekmesinden imzala.', 'warn');
    g.jobs = [];
    return s;
  }
  function playerShop(g, id) { const s = g.shops.find(x => x.id === id); return s && s.firm === 'p' ? s : null; }
  function closeShop(g, id) { const s = playerShop(g, id); if (!s || s.frozen) return; addNews(g, player(g).name + ' ' + C.DIST[s.district].name + ' ' + SEC(g, s.sector).short + ' şubesini kapattı.', 'you'); closeShopInternal(g, s, false); }
  function setPrice(g, id, price) { const s = playerShop(g, id); if (!s || s.frozen) return; const sec = SEC(g, s.sector); s.price = +clamp(price, sec.ref * 0.6, sec.ref * 1.8).toFixed(2); }
  function setStaff(g, id, n) { const s = playerShop(g, id); if (!s || s.frozen) return; s.staff = Math.round(clamp(n, 1, 6)); }
  function setQuality(g, id, q) { const s = playerShop(g, id); if (!s || s.frozen) return; s.quality = Math.round(clamp(q, 1, 3)); }
  function signContract(g, sid, type) {
    const p = player(g), sec = SEC(g, sid); if (!sec) return;
    const fresh = !p.contracts[sid] || p.contracts[sid].ends <= g.t;
    p.contracts[sid] = { type, ends: g.t + (type === 'long' ? LONG_WEEKS : SHORT_WEEKS) };
    g.alerts = g.alerts.filter(a => a.text.indexOf(sec.name + ' için tedarik sözleşmen yok') !== 0 && a.text.indexOf(sec.name + ' tedarik sözleşmen') !== 0);
    addNews(g, sec.name + ' için ' + (type === 'long' ? '2 yıllık' : '6 aylık') + ' tedarik sözleşmesi imzalandı.', 'you');
    if (fresh) addXP(g, 'pazarlik', C.dev.pts.sozlesme, 'Tedarik sözleşmesi imzaladın');
  }
  function acceptTender(g, id) {
    const td = g.tenders.find(x => x.id === id); if (!td) return 'Yok';
    if (td.state !== 'open' && td.state !== 'renewal') return 'Kapalı';
    if (!g.shops.some(s => s.firm === 'p' && s.district === td.district && s.sector === td.sector)) return 'Önce bu semtte ' + SEC(g, td.sector).short + ' aç';
    td.state = 'active'; td.owner = 'p'; td.ends = g.t + td.weeks;
    g.alerts = g.alerts.filter(a => a.text.indexOf('"' + td.name + '"') < 0);
    addNews(g, player(g).name + ', "' + td.name + '" sözleşmesini aldı.', 'you');
    addXP(g, 'pazarlik', C.dev.pts.ihale, 'İhale aldın');
    return '';
  }
  function startAuction(g, id) {
    const s = playerShop(g, id); if (!s || s.auction) return;
    s.auction = { ends: g.t + 4, bids: [], high: 0, highFirm: null, ext: 0, vals: {} }; s.frozen = true;
    addNews(g, player(g).name + ', ' + C.DIST[s.district].name + ' ' + SEC(g, s.sector).short + ' şubesini açık ihaleye çıkardı.', 'you');
  }
  function setAds(g, v) { player(g).ads = clamp(v, 0, 5000); }
  function setManager(g, on) { player(g).manager = !!on; }
  function borrow(g, amt) { const p = player(g); const room = loanLimit(g, p) - p.debt; const a = Math.max(0, Math.min(amt, room)); p.debt += a; p.cash += a; return a; }
  function repay(g, amt) { const p = player(g); const a = Math.max(0, Math.min(amt, p.debt, p.cash)); p.debt -= a; p.cash -= a; return a; }
  function cheat(g) { g.flags.cheat = true; addNews(g, 'Biri yine hile kodu denedi. Bu şehirde hile yok.', 'you'); }

  function marketShares(g, did, sid) {
    const mk = g.market[did + ':' + sid] || { D: 0 };
    const lw = mk.lw;
    const list = g.shops.filter(s => s.district === did && s.sector === sid).map(s => ({ s, f: firm(g, s.firm), sold: s.lw && lw ? s.lw.sold : 0, price: s.price }));
    const tot = list.reduce((a, x) => a + x.sold, 0);
    list.sort((a, b) => b.sold - a.sold);
    const D = lw ? lw.D : mk.D || 0;
    return { D, served: tot, lost: Math.max(0, D - tot), list, fresh: !lw };
  }

  const POTENTIAL = 5880;
  function invent(g, raw, idea) {
    if (g.inventQuota <= 0) return { error: 'Bu sezonluk icat hakkın bitti' };
    raw = raw || {};
    const id = 'inv' + (Object.keys(g.sectors).length + 1);
    const ref = clamp(raw.ref, 2, 30);
    const sec = { id, name: str(raw.name, 24) || 'Yeni İş', short: str(raw.short, 10) || 'Yeni', ref: +ref.toFixed(2),
      unit: +(ref * clamp(raw.unitCostRatio, 0.25, 0.75)).toFixed(2), cap: Math.round(clamp(raw.capPerStaff, 150, 700)),
      setup: Math.round(clamp(raw.setup, 4000, 150000) / 1000) * 1000, base: Math.round(clamp(raw.baseDemand, 600, 2600)), rentF: 1,
      unlock: g.t, unlockNews: '', pref: {}, era: [], open: [9, 22], peaks: [12, 18], weekend: 1.2, thoughts: [], insights: [], tenders: {}, suffixes: [],
      invented: true, pitch: str(raw.pitch, 100), idea: str(idea, 80), note: '' };
    C.districts.forEach(d => { sec.pref[d.id] = +clamp(raw.prefs && raw.prefs[d.id], 0.4, 1.6).toFixed(2); });
    const y0 = fracYear(g.t), yEnd = C.startYear + C.years;
    let era = Array.isArray(raw.era) ? raw.era.filter(p => Array.isArray(p) && p.length >= 2).map(p => [clamp(p[0], C.startYear, yEnd), +clamp(p[1], 0.1, 1.8).toFixed(2)]) : [];
    era.sort((a, b) => a[0] - b[0]); era = era.filter(p => p[0] >= Math.floor(y0));
    if (!era.length) era = [[Math.floor(y0), 0.8], [yEnd, 1]];
    if (era[0][0] > y0) era.unshift([Math.floor(y0), era[0][1]]);
    if (era.length < 2) era.push([yEnd, era[0][1]]);
    sec.era = era.slice(0, 8);
    sec.thoughts = (Array.isArray(raw.thoughts) ? raw.thoughts : []).map(x => str(x, 40)).filter(Boolean).slice(0, 3);
    if (!sec.thoughts.length) sec.thoughts = ['Bu da neymiş?', 'İlginç bir dükkân', 'Bir de bunu deneyelim'];
    sec.suffixes = [sec.short];
    const pot = sec.base * (sec.ref - sec.unit);
    if (pot > POTENTIAL * 1.25) { const k = POTENTIAL * 1.25 / pot; sec.base = Math.round(sec.base * k); sec.note = 'Kural motoru talebi %' + Math.round((1 - k) * 100) + ' kıstı (fazla kârlıydı).'; }
    else if (pot < POTENTIAL * 0.6) { const k = POTENTIAL * 0.6 / pot; sec.base = Math.round(sec.base * k); sec.note = 'Kural motoru talebi %' + Math.round((k - 1) * 100) + ' artırdı (oynanabilir olsun).'; }
    sec.setup = Math.max(sec.setup, Math.round(sec.base * (sec.ref - sec.unit) * 9 / 1000) * 1000);
    g.sectors[id] = sec; g.inventQuota--;
    C.districts.forEach(d => { g.market[d.id + ':' + id] = { D: demandOf(g, d, sec, g.t), served: 0, hD: 0, hServed: 0, lw: null }; });
    addNews(g, player(g).name + ' yeni bir iş icat etti: ' + sec.name + '. Şehir meraklı.', 'you');
    return { sector: sec };
  }

  /* ---------- kayıttan dönen dünyayı veriyle uzlaştır ---------- */
  function reconcile(g) {
    if (!C) init();
    g.shops = g.shops.filter(s => SEC(g, s.sector) && C.DIST[s.district]);
    g.dev = normDev(g.dev); g.devLog = g.devLog || [];
    return g;
  }

  const api = {
    init, config: () => C, createWorld, advanceTo, endWeekManual, peekHour, reconcile,
    clock, dateLabel, yearOf, weekIn, parseDate, dayToDate, MONTHS, DAYS,
    SEC, allSectors, firm, player, shopsOf, isOpen, weightsFor,
    eraMult, seasonMult, effectMult, demandOf, supplyFactor, wageRate, rentOf, overheadOf, equipValue, shopValue, netWorth, loanLimit,
    cityRanks, districtRanks, marketShares, marketEstimate, expectedDemand, diagnose,
    canOpen, openShop, closeShop, setPrice, setStaff, setQuality, signContract, acceptTender, startAuction, setAds, setManager, borrow, repay, cheat, invent,
    acceptJob, quitJob, forceJobs, forceEntrant, forceTender, refreshJobs,
    devSummary, levelOf, normDev, addXP, fmt, avg, SUPPLY, LONG_WEEKS, SHORT_WEEKS, PLAYER_COLOR
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LimanMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
