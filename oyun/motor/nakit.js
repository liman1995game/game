/* Motor · nakit ve kart (motor/nakit.js)
   Kart payı, POS, çekmece, soygun, çelik kasa, para nakliyesi, hafta kapanışında kart tahsilatı.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, SEC, addNews, alert, clamp, firm, fmt, fracYear, interp, num, pct, player, rnd, shopsOf, yearPts } = LM;
  Object.assign(LM, { buildPay, cardShare, hasPos, fitTill, robChance, cashWeek, deposit, setNakliye, setPos, buySafe });

  function buildPay(O, errors) {
    const card = {}, risk = {};
    C.districts.forEach(d => {
      card[d.id] = yearPts(O.kartOrani, row => row && isFinite(Number(row[d.id])) ? clamp(Number(row[d.id]) / 100, 0, 1) : null);
      if (!card[d.id].length) { card[d.id] = [[C.startYear, 0.15]]; if (O.kartOrani) errors.push('odeme.js: "' + d.id + '" için kart oranı yok.'); }
      risk[d.id] = clamp(pct(O.soygunRiski && O.soygunRiski[d.id], 3), 0, 1);
    });
    const q = O.kaliteEtkisi || {}, sec = {};
    Object.keys(O.sektorEtkisi || {}).forEach(k => { sec[k] = pct(O.sektorEtkisi[k], 0); });
    let comm = yearPts(O.komisyon, v => isFinite(Number(v)) ? clamp(Number(v) / 100, 0, 0.5) : null);
    if (!comm.length) comm = [[C.startYear, 0.04]];
    const loss = Array.isArray(O.soygunKaybi) ? O.soygunKaybi : [50, 90], ck = O.celikKasa || {};
    return { card, risk, comm, sec, qual: [0, pct(q.ekonomik, -10), pct(q.standart, 0), pct(q.luks, 15)],
      posRent: Math.max(0, num(O.posKirasi, 30)), noPos: clamp(pct(O.posYoksaKayip, 60), 0, 1), posDefault: pct(O.posVarsayilan, 12),
      robMin: Math.max(0, num(O.soygunEsigi, 5000)), robScale: Math.max(1000, num(O.soygunOlcek, 25000)),
      robLoss: [clamp(pct(loss[0], 50), 0, 1), clamp(pct(loss[1], 90), 0, 1)], robCap: Math.max(0, num(O.soygunTavan, 8000)),
      safePrice: Math.max(0, num(ck.fiyat, 3000)), safeCap: Math.max(0, num(ck.koruma, 15000)),
      transport: Math.max(0, num(O.nakliyeUcreti, 60)), npcRob: clamp(pct(O.rakipSoygunu, 8), 0, 1) };
  }

  /* ---------- nakit ve kart ---------- */
  function cardShare(g, did, quality, sid) {
    const y = fracYear(g.t), P = C.pay;
    return clamp(interp(P.card[did], y, 0.15) + (P.qual[quality] || 0) + (P.sec[sid] || 0), 0, 0.95);
  }

  const commRate = g => interp(C.pay.comm, fracYear(g.t), 0.04);

  function hasPos(g, s) {
    const f = firm(g, s.firm);
    if (f.isPlayer) return !!s.pos;
    return cardShare(g, s.district, s.quality, s.sector) >= (f.style === 'holding' ? 0.08 : 0.15);
  }

  const tillOf = g => shopsOf(g, 'p').reduce((a, s) => a + Math.max(0, s.till || 0), 0);

  /* çekmecedeki nakit eksi olamaz ve oyuncunun toplam parasını geçemez */
  function fitTill(g) {
    const p = player(g), mine = shopsOf(g, 'p'), cap = Math.max(0, p.cash);
    mine.forEach(s => { s.till = Math.max(0, s.till || 0); });
    const T = mine.reduce((a, s) => a + s.till, 0);
    if (T > cap) { const k = T > 0 ? cap / T : 0; mine.forEach(s => { s.till *= k; }); }
  }

  const exposedOf = s => Math.max(0, Math.max(0, s.till || 0) - (s.safe ? C.pay.safeCap : 0));

  function robChance(g, s, exposed) {
    if (exposed == null) exposed = exposedOf(s);
    const k = clamp((exposed - C.pay.robMin) / C.pay.robScale, 0, 1.5);
    return k > 0 ? (C.pay.risk[s.district] || 0.03) * k : 0;
  }

  /* ---------- hafta kapanışında para: kart tahsilatı, soygun, müdürün bankaya taşıması ---------- */
  function cashWeek(g) {
    const p = player(g), t = g.t;
    p.wk.cardIn = p.cardIn || 0; p.cash += p.cardIn || 0; p.cardIn = p.cardDue || 0; p.cardDue = 0;
    fitTill(g);
    p.wk.robbed = 0;
    if (!g.calm) {
      shopsOf(g, 'p').forEach(s => {
        const ex = exposedOf(s), pr = robChance(g, s, ex);
        if (!(pr > 0) || rnd(g) >= pr) return;
        const lo = C.pay.robLoss[0], hi = C.pay.robLoss[1], loss = Math.round(Math.min(C.pay.robCap, ex * (lo + rnd(g) * (hi - lo))));
        if (loss <= 0) return;
        s.till -= loss; p.cash -= loss; p.wk.robbed += loss; p.wk.net = (p.wk.net || 0) - loss;
        const where = C.DIST[s.district].name + ' ' + SEC(g, s.sector).short;
        g.robLog.unshift({ t, firm: 'p', name: p.name, district: s.district, sector: s.sector, loss });
        alert(g, 'Soygun! ' + where + ' dükkânının çekmecesinden ' + fmt(loss) + ' ₺ nakit gitti. Nakdi bankaya yatır, çelik kasa al ya da para nakliyesi tut.', 'bad');
        addNews(g, where + ' dükkânı soyuldu: ' + fmt(loss) + ' ₺ nakit gitti. Polis olay yerinde.', 'you');
      });
      if (rnd(g) < C.pay.npcRob) {
        const cands = g.shops.filter(s => s.firm !== 'p' && !s.frozen);
        if (cands.length) {
          const s = cands[Math.floor(rnd(g) * cands.length)], f = firm(g, s.firm), loss = Math.round((800 + rnd(g) * 3200) / 50) * 50;
          f.cash -= loss;
          g.robLog.unshift({ t, firm: f.id, name: f.name, district: s.district, sector: s.sector, loss });
          addNews(g, f.name + ' ' + C.DIST[s.district].name + ' ' + SEC(g, s.sector).short + ' şubesi soyuldu; ' + fmt(loss) + ' ₺ nakit gitti.', 'city');
        }
      }
      if (g.robLog.length > 12) g.robLog.length = 12;
    }
    if (p.manager) shopsOf(g, 'p').forEach(s => { s.till = 0; });
  }

  /* nakit: bankaya yatırmak bedava; para nakliyesi nakdi her gün toplar */
  function deposit(g) { let a = 0; shopsOf(g, 'p').forEach(s => { a += s.till || 0; s.till = 0; }); return Math.round(a); }

  function setNakliye(g, on) { const p = player(g); p.nakliye = !!on; return on ? deposit(g) : 0; }

  function setPos(g, id, on) { const s = LM.playerShop(g, id); if (!s || s.frozen) return; s.pos = !!on; }

  function buySafe(g, id) {
    const s = LM.playerShop(g, id), p = player(g); if (!s) return 'Dükkân yok';
    if (s.safe) return 'Bu dükkânda zaten çelik kasa var';
    if (p.cash < C.pay.safePrice) return 'Kasa yetmiyor';
    p.cash -= C.pay.safePrice; s.safe = true; fitTill(g);
    addNews(g, player(g).name + ' ' + C.DIST[s.district].name + ' ' + SEC(g, s.sector).short + ' dükkânına çelik kasa koydurdu.', 'you');
    return '';
  }

  Object.assign(LM, { commRate, tillOf, exposedOf });
})(typeof window !== 'undefined' ? window : globalThis);
