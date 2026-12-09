/* Motor · Liman Postası (motor/gazete.js)
   Her pazar sabahı yeni gazete sayısı (rastgelelik kullanmaz).
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, SEC, dateLabel, dayToDate, fmt, goldAsk, goldBid, goldPrice, shopsOf, str, yearOf } = LM;
  Object.assign(LM, { buildPaperCfg, adsFor, printPaper });

  function buildPaperCfg(Z, errors) {
    const ads = [];
    String(Z.ilanlar || '').split(/\r?\n/).forEach(line => {
      const raw = line.trim(); if (!raw || raw[0] === '#') return;
      const m = raw.match(/^(\d{4})(?:\s*-\s*(\d{4}))?\s*\|\s*(.+)$/);
      if (!m) { errors.push('gazete.js: ilan anlaşılmadı: "' + raw.slice(0, 40) + '". "1996 | METİN" gibi yaz.'); return; }
      ads.push({ from: +m[1], to: m[2] ? +m[2] : 9999, text: m[3].trim() });
    });
    const hava = Array.isArray(Z.hava) ? Z.hava.map(String) : [];
    return { name: str(Z.ad, 30) || 'Liman Postası', motto: str(Z.slogan, 80), price: str(Z.fiyat, 20) || '25 kuruş', weather: hava, ads };
  }

  /* ---------- Liman Postası: her pazar sabahı yeni sayı (rastgelelik kullanmaz) ---------- */
  function adsFor(t) {
    const y = yearOf(t), pool = C.paper.ads.filter(a => y >= a.from && y <= a.to), out = [];
    let h = (Math.imul(t + 1, 2654435761) >>> 0);
    for (let i = 0; i < 3 && pool.length; i++) { const k = h % pool.length; out.push(pool.splice(k, 1)[0].text); h = (Math.imul(h ^ (h >>> 13), 1274126177) >>> 0); }
    return out;
  }

  function printPaper(g) {
    const t = g.t;
    const fresh = g.news.filter(n => n.t >= t - 1);
    const ev = fresh.filter(n => n.kind === 'event' && n.t === t), aw = fresh.filter(n => n.kind === 'award');
    const robs = g.robLog.filter(r => r.t === t - 1), myRob = robs.find(r => r.firm === 'p');
    const city = g.news.filter(n => n.kind === 'city' && n.t >= t - 2);
    const gp = goldPrice(t), gp0 = goldPrice(Math.max(0, t - 1)), gp4 = goldPrice(Math.max(0, t - 4)), ch4 = gp / gp4 - 1;
    const where = r => C.DIST[r.district].name + ' ' + (SEC(g, r.sector) ? SEC(g, r.sector).short : '');
    let head, sub = '';
    if (t === 0) { head = C.paper.name + ' ilk sayısıyla merhaba!'; sub = 'Yeni sezon, yeni dükkânlar. Altın, ihaleler ve şehrin dedikodusu her pazar bu sayfalarda.'; }
    else if (ev.length) { head = ev[0].text; sub = ev[1] ? ev[1].text : ''; }
    else if (myRob) { head = where(myRob) + ' dükkânına soygun!'; sub = 'Çekmecedeki ' + fmt(myRob.loss) + ' ₺ nakit gitti. Emniyet esnafı uyarıyor: nakdi dükkânda biriktirmeyin.'; }
    else if (aw.length) { head = 'Yılın Ödülleri açıklandı'; sub = aw[0].text.replace(/^Yılın Ödülleri \d+:\s*/, ''); }
    else if (Math.abs(ch4) >= 0.06) { head = (ch4 > 0 ? 'Altın uçuşta: çeyrek ' : 'Altın geriledi: çeyrek ') + fmt(gp) + ' ₺'; sub = 'Kuyumcular Çarşısı\'nda fiyat dört haftada %' + Math.round(Math.abs(ch4) * 100) + (ch4 > 0 ? ' arttı.' : ' düştü.'); }
    else if (robs.length) { head = where(robs[0]) + '\'de soygun'; sub = robs[0].name + ' şubesinden ' + fmt(robs[0].loss) + ' ₺ nakit gitti.'; }
    else if (city.length) { head = city[0].text; sub = city[1] ? city[1].text : ''; }
    else { head = 'Liman\'da sakin bir hafta'; sub = 'Esnaf kepenk açtı, vapurlar saatinde kalktı, çaylar demlendi.'; }
    const ranks = LM.cityRanks(g), W = C.paper.weather;
    g.paper = { t, no: t + 1, date: dateLabel(t), head, sub,
      gold: { p: gp, prev: gp0, bid: goldBid(t), ask: goldAsk(t) }, rate: g.rate,
      robs: robs.slice(0, 4).map(r => ({ name: r.name, where: where(r), loss: r.loss, me: r.firm === 'p' })),
      tenders: g.tenders.filter(td => td.state === 'open').slice(0, 4).map(td => ({ name: td.name, d: td.district, units: td.units, price: td.price, weeks: td.weeks, left: td.deadline - t })),
      city: city.map(n => n.text).filter(x => x !== head && x !== sub).slice(0, 5),
      top: ranks.slice(0, 10).map(r => ({ name: r.f.name, color: r.f.color, me: r.f.isPlayer, logo: r.f.isPlayer ? r.f.logo : '', score: +r.score.toFixed(2), gold: +r.gold.toFixed(2), n: shopsOf(g, r.f.id).length })),
      you: ranks.findIndex(r => r.f.isPlayer) + 1, of: ranks.length,
      ads: adsFor(t), weather: W.length ? W[dayToDate(t * 7).m % W.length] : '' };
  }
})(typeof window !== 'undefined' ? window : globalThis);
