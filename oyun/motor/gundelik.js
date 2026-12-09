/* Motor · gündelik hayat (motor/gundelik.js)
   Dükkân açılana kadar her oyun günü: yevmiye (is.js payDay), ek iş panosu, iş yerinde bir durum (mesai).
   Pano ve durumlar gün sayısından türetilir, rastgele sayı üretecini kullanmaz; saatlik = haftalık bozulmaz.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, DAYS, MONTHS, SEC, addXP, dayToDate, jobCapped, num, player, shopsOf, yearOf } = LM;
  Object.assign(LM, { buildDaily, hourTick, gigBoard, gigStatus, takeGig, settleGig, shiftToday, answerShift });

  /* gün sayısından sabit bir sayı: herkes aynı günde aynı panoyu görür */
  function h32(a, b, c) {
    let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) >>> 0;
    x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0; x = Math.imul(x ^ (x >>> 13), 3266489917) >>> 0;
    return (x ^ (x >>> 16)) >>> 0;
  }
  const strId = s => { let x = 7; for (let i = 0; i < s.length; i++) x = (Math.imul(x, 31) + s.charCodeAt(i)) | 0; return x; };
  const SKILLS = ['satis', 'pazarlik', 'yonetim'];

  /* ---------- veriyi oku ---------- */
  function buildDaily(V, errors) {
    const E = V.ekisler || {}, list = [];
    if (!V.ekisler) errors.push('veri/isler/ekisler.js okunamadı; ek iş panosu kapalı.');
    (Array.isArray(E.isler) ? E.isler : []).forEach((x, i) => {
      if (!x || !x.id || !x.ad) { errors.push('ekisler.js: ' + (i + 1) + '. işin id\'si ya da adı yok.'); return; }
      const s = Array.isArray(x.saat) ? x.saat.map(Number) : [8, 18];
      if (!(s[0] >= 0 && s[1] <= 24 && s[1] > s[0])) { errors.push('ekisler.js: "' + x.ad + '" için saat [ilk, son] 0-24 arasında ve ilk < son olmalı.'); return; }
      const days = Array.isArray(x.gunler) ? x.gunler.map(d => DAYS.indexOf(d)) : null, months = Array.isArray(x.aylar) ? x.aylar.map(m => MONTHS.indexOf(m)) : null;
      if ((days && days.some(d => d < 0)) || (months && months.some(m => m < 0))) { errors.push('ekisler.js: "' + x.ad + '" için gün ya da ay adı tanınmadı (Pazartesi, Ocak gibi yaz).'); return; }
      if (x.sektor && !C.SEC[x.sektor]) { errors.push('ekisler.js: "' + x.ad + '" için bilinmeyen sektör: ' + x.sektor); return; }
      list.push({ id: String(x.id), name: String(x.ad), place: String(x.yer || ''), desc: String(x.aciklama || ''), from: s[0], to: s[1],
        dur: Math.max(1, Math.round(num(x.sure, 3))), pay: Math.max(0, num(x.ucret, 30)), tip: Math.max(0, num(x.bahsis, 0)),
        skill: SKILLS.indexOf(x.beceri) >= 0 ? x.beceri : 'satis', xp: Math.max(0, num(x.puan, 3)), days, months, sector: x.sektor || null, text: String(x.bitince || '') });
    });
    const gigs = { perDay: Math.max(0, Math.round(num(E.gundeEnFazla, 2))), board: Math.max(1, Math.round(num(E.panoda, 3))), list };

    const S = V.mesai || {}, ev = [];
    if (!V.mesai) errors.push('veri/isler/mesai.js okunamadı; iş yerindeki durumlar kapalı.');
    (Array.isArray(S.olaylar) ? S.olaylar : []).forEach((x, i) => {
      const opts = Array.isArray(x && x.secenekler) ? x.secenekler.filter(o => o && o.ad) : [];
      if (!x || !x.id || !x.metin || !opts.length) { errors.push('mesai.js: ' + (i + 1) + '. durumda id, metin ya da seçenek eksik.'); return; }
      if (x.sektor && x.sektor !== 'hepsi' && !C.SEC[x.sektor]) { errors.push('mesai.js: "' + x.id + '" için bilinmeyen sektör: ' + x.sektor); return; }
      ev.push({ id: String(x.id), sector: x.sektor || 'hepsi', text: String(x.metin),
        options: opts.slice(0, 3).map(o => ({ label: String(o.ad), money: num(o.para, 0), skill: SKILLS.indexOf(o.beceri) >= 0 ? o.beceri : null, xp: Math.max(0, num(o.puan, 0)), raise: Math.max(0, Math.min(10, num(o.zam, 0))), result: String(o.sonuc || '') })) });
    });
    return { gigs, shift: { list: ev } };
  }

  /* ---------- her saat: gün kapanışında yevmiye, süresi dolan ek iş ---------- */
  function hourTick(g) {
    if (g.H % 24 === 0) LM.payDay(g);
    if (player(g).gig) settleGig(g);
  }

  /* ---------- ek iş panosu ---------- */
  const growth = g => 1 + 0.02 * (yearOf(g.t) - C.startYear);

  /* dükkân sahibi değilse ve birikim tavanı geçilmediyse açık */
  const boardOpen = g => g.mode === 'canli' && !shopsOf(g, 'p').length && !jobCapped(g) && C.gigs && C.gigs.list.length > 0;

  function gigBoard(g, day) {
    if (!boardOpen(g)) return [];
    if (day == null) day = Math.floor(g.H / 24);
    const dt = dayToDate(day), t = Math.floor(day / 7);
    const ok = C.gigs.list.filter(x => (!x.days || x.days.indexOf(dt.dow) >= 0) && (!x.months || x.months.indexOf(dt.m) >= 0) && (!x.sector || (SEC(g, x.sector) && SEC(g, x.sector).unlock <= t)));
    /* üç dilim: sabah (09'dan önce başlayan), gündüz (09-16), akşam ve gece (16'dan sonra) */
    const bands = [[], [], []]; ok.forEach(x => bands[x.from < 9 ? 0 : x.from < 16 ? 1 : 2].push(x));
    const out = [], seed = h32(g.season || 1, day, 77);
    for (let i = 0; out.length < C.gigs.board && i < C.gigs.board * 4; i++) {
      const b = bands[i % 3].filter(x => out.indexOf(x) < 0); if (!b.length) continue;
      out.push(b[h32(seed, i, 5) % b.length]);
    }
    const k = growth(g);
    return out.map(x => Object.assign({}, x, { day, pay: Math.round(x.pay * k), tip: Math.round(x.tip * k), startH: day * 24 + x.from, lastH: day * 24 + x.to }));
  }

  /* panodaki bir iş şu an alınabilir mi: 'acik', 'erken', 'gecti', 'yapildi', 'dolu', 'mesgul' */
  function gigStatus(g, o) {
    const p = player(g), day = Math.floor(g.H / 24), today = p.gigDay === day;
    if (p.gig) return p.gig.id === o.id && p.gig.day === o.day ? 'suruyor' : 'mesgul';
    if (today && (p.gigIds || []).indexOf(o.id) >= 0) return 'yapildi';
    if (today && p.gigN >= C.gigs.perDay) return 'dolu';
    if (g.H < o.startH) return 'erken';
    if (g.H >= o.lastH) return 'gecti';
    return 'acik';
  }

  function takeGig(g, id) {
    const p = player(g);
    if (g.mode !== 'canli') return 'Ek işler asıl şehirde.';
    if (shopsOf(g, 'p').length) return 'Artık dükkân sahibisin; ek işe gerek yok.';
    if (jobCapped(g)) return 'Birikimin tavanı geçti; artık kendi dükkânını açma zamanı.';
    const o = gigBoard(g).find(x => x.id === id); if (!o) return 'Bu iş bugünkü panoda yok.';
    const st = gigStatus(g, o);
    if (st === 'mesgul') return 'Önce elindeki işi bitir: ' + p.gig.name + '.';
    if (st === 'yapildi') return 'Bu işi bugün yaptın.';
    if (st === 'dolu') return 'Bugün ' + C.gigs.perDay + ' ek iş yaptın; yarın yeni pano gelir.';
    if (st === 'erken') return o.name + ' ' + String(o.from).padStart(2, '0') + ':00\'da başlıyor.';
    if (st === 'gecti') return o.name + ' için geç kaldın; başka bir iş seç.';
    if (st !== 'acik') return '';
    if (p.gigDay !== o.day) { p.gigDay = o.day; p.gigN = 0; p.gigIds = []; }
    p.gigN++; p.gigIds.push(o.id);
    p.gig = { id: o.id, name: o.name, place: o.place, day: o.day, startH: g.H, endH: g.H + o.dur, pay: o.pay, tip: o.tip, skill: o.skill, xp: o.xp, text: o.text };
    return '';
  }

  function settleGig(g) {
    const p = player(g), j = p.gig; if (!j || g.H < j.endH) return null;
    const tip = j.tip > 0 ? Math.round((h32(j.startH, strId(j.id), 3) % (j.tip + 1)) / 5) * 5 : 0, total = j.pay + tip;
    p.cash += total; p.wk.gig = (p.wk.gig || 0) + total; p.wk.net = (p.wk.net || 0) + total;
    p.gigTotal = (p.gigTotal || 0) + total; p.gigCount = (p.gigCount || 0) + 1;
    if (j.xp) addXP(g, j.skill, j.xp, j.name);
    p.gigLast = { id: j.id, name: j.name, pay: j.pay, tip, text: j.text, H: g.H };
    p.gig = null;
    return p.gigLast;
  }

  /* ---------- mesai: iş yerinde günün durumu ---------- */
  function shiftToday(g) {
    const p = player(g), j = p.job;
    if (!j || g.mode !== 'canli' || !C.shift || !C.shift.list.length) return null;
    const day = Math.floor(g.H / 24); if (p.shiftDay === day) return null;
    const pool = C.shift.list.filter(e => e.sector === 'hepsi' || e.sector === j.sector); if (!pool.length) return null;
    const seen = p.shiftSeen || [];
    let i = h32(g.season || 1, day, j.shopId) % pool.length;
    for (let k = 0; k < pool.length && seen.indexOf(pool[i].id) >= 0; k++) i = (i + 1) % pool.length;
    return { day, ev: pool[i] };
  }

  function answerShift(g, k) {
    const s = shiftToday(g); if (!s) return null;
    const o = s.ev.options[k]; if (!o) return null;
    const p = player(g), j = p.job;
    if (o.money) { p.cash += o.money; p.wk.gig = (p.wk.gig || 0) + o.money; p.wk.net = (p.wk.net || 0) + o.money; }
    if (o.skill && o.xp) addXP(g, o.skill, o.xp, 'İş yerinde: ' + o.label);
    if (o.raise) j.wage = Math.round(j.wage * (1 + o.raise / 100) / 10) * 10;
    p.shiftDay = s.day; p.shiftSeen = [s.ev.id].concat(p.shiftSeen || []).slice(0, 6);
    return o;
  }
})(typeof window !== 'undefined' ? window : globalThis);
