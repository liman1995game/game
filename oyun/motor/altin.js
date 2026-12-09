/* Motor · altın ve sezon puanı (motor/altin.js)
   Altın fiyatı, al-sat, sezon puanı.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, clamp, fitTill, interp, netWorth, num, parseDate, pct, player } = LM;
  Object.assign(LM, { buildGold, goldPrice, scoreOf, buyGold, sellGold });

  function buildGold(A, errors) {
    const pts = [];
    (Array.isArray(A.fiyatlar) ? A.fiyatlar : []).forEach((row, i) => {
      const d = Array.isArray(row) ? parseDate(row[0]) : null, v = Array.isArray(row) ? Number(row[1]) : NaN;
      if (!d || !(v > 0)) { errors.push('altin.js: ' + (i + 1) + '. fiyat satırı anlaşılmadı. [\'1995-01\', 1000] gibi yaz.'); return; }
      pts.push([d.day / 7, v]);
    });
    pts.sort((a, b) => a[0] - b[0]);
    if (!pts.length) pts.push([0, 1000]);
    return { pts, spread: clamp(pct(A.makas, 4), 0, 0.5), wobble: clamp(pct(A.dalgalanma, 1.5), 0, 0.2), perTam: Math.max(1, Math.round(num(A.tamCeyrek, 4))),
      conv: clamp(pct(A.sezonSonuCevirme, 50), 0, 1), medalTam: Math.max(1, num(A.madalyaTam, 100)), crisisTam: Math.max(1, num(A.krizAltini, 40)) };
  }

  /* ---------- altın ---------- */
  function goldPrice(t) {
    t = clamp(t, 0, C.WEEKS - 1);
    const base = interp(C.gold.pts, t, 1000), w = C.gold.wobble;
    return Math.round(base * (1 + w * (0.6 * Math.sin(t * 1.3) + 0.4 * Math.sin(t * 0.37 + 2))));
  }

  const goldBid = t => Math.round(goldPrice(t) * (1 - C.gold.spread / 2));

  const goldAsk = t => Math.round(goldPrice(t) * (1 + C.gold.spread / 2));

  /* sezon puanı (çeyrek): elindeki altın + altına çevrilmemiş servetin yarısı; eksi servet (borç) tam düşülür */
  function scoreOf(g, f) {
    const nw = netWorth(g, f), bid = goldBid(g.t);
    return (f.gold || 0) + (nw >= 0 ? nw * C.gold.conv : nw) / bid;
  }

  const wealthOf = (g, f) => netWorth(g, f) + (f.gold || 0) * goldBid(g.t);

  /* altın: kuyumcu satarken pahalı, alırken ucuz (makas) */
  function buyGold(g, n) {
    const p = player(g), ask = goldAsk(g.t);
    n = Math.min(Math.floor(n), Math.floor(Math.max(0, p.cash) / ask));
    if (!(n > 0) || g.over) return 0;
    p.cash -= n * ask; p.gold = (p.gold || 0) + n; p.goldCost = (p.goldCost || 0) + n * ask; fitTill(g);
    return n;
  }

  function sellGold(g, n) {
    const p = player(g), bid = goldBid(g.t);
    n = Math.min(Math.floor(n), p.gold || 0);
    if (!(n > 0) || g.over) return 0;
    p.goldCost = (p.goldCost || 0) * (1 - n / p.gold); p.gold -= n; p.cash += n * bid;
    return n;
  }

  Object.assign(LM, { goldBid, goldAsk, wealthOf });
})(typeof window !== 'undefined' ? window : globalThis);
