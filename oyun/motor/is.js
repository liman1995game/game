/* Motor · sözleşmeli iş ve gelişim (motor/is.js)
   İş ilanları, maaş, gelişim puanları.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, SEC, addNews, addXP, alert, firm, fmt, goldBid, lvl, num, pick, player, shopsOf, shuffle, yearOf } = LM;
  Object.assign(LM, { makeOffer, refreshJobs, forceJobs, acceptJob, quitJob, payDay, payJob, devWeek });

  /* ---------- sözleşmeli iş ---------- */
  function makeOffer(g, s, weeks) {
    const sec = SEC(g, s.sector), d = C.DIST[s.district], f = firm(g, s.firm);
    const wage = Math.round(C.jobs.base * num(C.jobs.mult[sec.id], 1) * (d.wage / 350) * (1 + 0.02 * (yearOf(g.t) - C.startYear)) * (1 + 0.02 * lvl(g, 'yonetim')) / 10) * 10;
    return { id: g.nextId++, shopId: s.id, firm: f.id, firmName: f.name, sector: sec.id, district: d.id, title: C.jobs.titles[sec.id] || 'Çalışan',
      wage, weeks: weeks || pick(g, C.jobs.durations), skill: C.dev.jobSkill[sec.id] || C.dev.skills[0].id, t: g.t };
  }

  /* sözleşmeli iş bir başlangıç rampası: birikimi (kasa + altın) tavanı geçen oyuncuya ilan gelmez */
  const jobCapped = g => { const p = player(g); return Math.max(0, p.cash) + (p.gold || 0) * goldBid(g.t) >= C.jobs.cap; };

  function refreshJobs(g) {
    if (shopsOf(g, 'p').length || jobCapped(g)) { g.jobs = []; return; }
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
    if (jobCapped(g)) return 'Birikimin ' + fmt(C.jobs.cap) + ' ₺\'yi geçti; işverenler seni patron adayı görüyor.';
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

  /* yevmiye: maaş her gün kapanışında (00:00) o haftada çalışılan saat kadar yatar.
     Haftanın toplamı birikimli yuvarlanır; gün gün ödense de hafta sonunda tek seferde ödense de aynı tutar. */
  function payDay(g) {
    const p = player(g), j = p.job; if (!j) return 0;
    if (!g.shops.some(s => s.id === j.shopId)) { alert(g, j.firmName + ' dükkânı kapandı; işin sona erdi.', 'warn'); p.job = null; return 0; }
    const wkStart = g.t * 168, hours = Math.max(0, Math.min(g.H, wkStart + 168) - Math.max(j.startH, wkStart));
    const owed = Math.round(j.wage * hours / 168), paid = j.wkT === g.t ? (j.wkPaid || 0) : 0, pay = owed - paid;
    j.wkT = g.t; j.wkPaid = Math.max(paid, owed);
    if (pay <= 0) return 0;
    p.cash += pay; p.wk.salary = (p.wk.salary || 0) + pay; p.wk.net = (p.wk.net || 0) + pay; j.paid += pay;
    p.dayPay = { H: g.H, amt: pay };
    return pay;
  }

  function payJob(g) {
    const p = player(g), j = p.job; if (!j) return;
    payDay(g); if (!p.job) return;
    const wkStart = g.t * 168, hours = Math.max(0, Math.min(168, wkStart + 168 - Math.max(j.startH, wkStart)));
    if (hours <= 0) return;
    const sec = SEC(g, j.sector);
    p.salaries++;
    j.done += hours / 168;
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

  Object.assign(LM, { jobCapped });
})(typeof window !== 'undefined' ? window : globalThis);
