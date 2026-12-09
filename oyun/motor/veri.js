/* Motor · veri okuma (motor/veri.js)
   veri/ dosyalarını okur ve doğrular (init), sektör ve olay ayrıştırma.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, YEAR_DAYS, norm, num, parseDate } = LM;
  Object.assign(LM, { init, yearPts, interp, buildSector, findScope, parseEffect, parseEvents });

  /* ---------- veriyi oku ve doğrula ---------- */
  function init() {
    const V = root.LIMAN || {};
    const errors = [];
    const A = V.ayarlar || {};
    if (!V.ayarlar) errors.push('veri/ayarlar.js okunamadı. Dosyada bir virgül ya da tırnak eksik olabilir.');
    const startYear = Math.round(num(A.baslangicYili, 1995)), years = Math.max(1, Math.round(num(A.yilSayisi, 8)));
    Object.keys(C).forEach(k => { delete C[k]; });
    Object.assign(C, { A, startYear, years, WEEKS: years * 52, HOURS: years * 52 * 168, errors, districts: [], DIST: {}, sectors: [], SEC: {}, events: [], eventLines: [], weights: {} });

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
      count: Math.max(1, Math.round(num(J.ilanSayisi, 5))), titles: J.unvanlar || {}, mult: J.carpanlar || {}, cap: Math.max(5000, num(J.ilanTavani, 20000)) };
    if (!V.isler) errors.push('veri/isler/isler.js okunamadı; varsayılan değerler kullanılıyor.');
    /* ek işler ve iş yerindeki durumlar (motor/gundelik.js) */
    Object.assign(C, LM.buildDaily(V, errors));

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
    /* yeni rakip eşiği: pazardaki dükkânların haftalık kârı bunu geçerse rakip gelir (kurulumun payı, en az, en çok) */
    C.entry = { bar: [0.06, 1500, 1800], bar0: [0.03, 900, 900], expand: 1500 };
    /* rakiplerin nakdi: kasada tutulan, fazlasından haftalık dağıtılan pay ve bunun altına giden kısmı */
    C.npcCash = { holding: { keep: 400000, rate: 0.02, gold: 0.5 }, other: { keep: 60000, rate: 0.03, gold: 1 } };

    if (!V.odeme) errors.push('veri/odeme/odeme.js okunamadı; varsayılan değerler kullanılıyor.');
    C.pay = LM.buildPay(V.odeme || {}, errors);
    if (!V.altin) errors.push('veri/altin/altin.js okunamadı; varsayılan değerler kullanılıyor.');
    C.gold = LM.buildGold(V.altin || {}, errors);
    if (!V.gazete) errors.push('veri/gazete/gazete.js okunamadı; varsayılan değerler kullanılıyor.');
    C.paper = LM.buildPaperCfg(V.gazete || {}, errors);
    C.logos = (Array.isArray(V.logolar) ? V.logolar : []).filter(l => l && l.id && l.yol).map(l => ({ id: String(l.id), name: String(l.ad || l.id), path: String(l.yol) }));
    if (!C.logos.length) { C.logos = [{ id: 'capa', name: 'Çapa', path: 'M10 3v14M6 8h8M4 13c1 3 3.5 4.5 6 4.5s5-1.5 6-4.5' }]; if (!V.logolar) errors.push('veri/marka/marka.js okunamadı; tek logo kullanılıyor.'); }
    return { errors };
  }

  /* ---------- nakit, kart, altın, gazete verisi ---------- */
  function yearPts(obj, conv) {
    return Object.keys(obj || {}).map(k => [Number(k), conv(obj[k])]).filter(p => isFinite(p[0]) && p[1] != null && isFinite(p[1])).sort((a, b) => a[0] - b[0]);
  }

  function interp(pts, x, def) {
    if (!pts || !pts.length) return def;
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, v0] = pts[i - 1], [x1, v1] = pts[i]; return v0 + (v1 - v0) * (x - x0) / Math.max(1e-6, x1 - x0); }
    return pts[pts.length - 1][1];
  }

  const pct = (v, d) => num(v, d) / 100;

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

  Object.assign(LM, { pct });
})(typeof window !== 'undefined' ? window : globalThis);
