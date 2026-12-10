/* Motor · rakipler (motor/rakipler.js)
   NPC kararları, büyüme, yeni rakipler, iflas ve haciz.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, SEC, W0, addNews, addShop, alert, allSectors, avg, clamp, equipValue, eraMult, firm, fmt, goldBid, loanLimit, newFirm, pick, rentOf, rnd, supplyFactor } = LM;
  Object.assign(LM, { thoughtFor, npcAct, marketEstimate, expectedDemand, npcExpand, spawnEntrant, entrants, forceEntrant, closeShopInternal, solvency });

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
    return sold * (sec.ref - sec.unit) - rentOf(g, d) * sec.rentF - staff * d.wage * (sec.wageF || 1);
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
      if (est > Math.max(C.entry.expand, sec.setup * 0.04) && (!best || est > best.est)) best = { d, sec, est };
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
      const E = C.entry, bar = clamp(sec.setup * E.bar[0], E.bar[1], E.bar[2]), bar0 = clamp(sec.setup * E.bar0[0], E.bar0[1], E.bar0[2]);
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
            if (f.cash < 0 && f.gold > 0) {
              const bid = goldBid(g.t), n = Math.min(f.gold, Math.ceil(-f.cash / bid));
              f.goldCost = (f.goldCost || 0) * (1 - n / f.gold); f.gold -= n; f.cash += n * bid;
              alert(g, 'Kasa eksiye düştü, kredi yetmedi: banka ' + n + ' çeyrek altınını bozdurdu.', 'bad');
            }
            const mine = g.shops.filter(s => s.firm === f.id).sort((a, b) => avg(a.profitHist) - avg(b.profitHist));
            while (f.cash < 0 && mine.length) { const s = mine.shift(); alert(g, 'Banka haciz koydu: ' + C.DIST[s.district].name + ' ' + SEC(g, s.sector).short + ' şuben yok pahasına satıldı.', 'bad'); closeShopInternal(g, s, false); }
            if (f.cash < 0) { f.bankrupt = true; g.bankrupt = true; addNews(g, f.name + ' iflas etti. Kepenkler indi.', 'you'); LM.finish(g); }
          }
        }
        return;
      }
      if (f.cash < -15000 && f.gold > 0) { const bid = goldBid(g.t), n = Math.min(f.gold, -f.cash / bid); f.gold -= n; f.cash += n * bid; }
      if (f.cash < -15000) {
        const mine = g.shops.filter(s => s.firm === f.id).sort((a, b) => avg(a.profitHist) - avg(b.profitHist));
        while (f.cash < 0 && mine.length) closeShopInternal(g, mine.shift(), true);
        if (f.cash < 0 && !g.shops.some(s => s.firm === f.id)) { f.bankrupt = true; addNews(g, f.name + ' iflas etti.', 'city'); }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
