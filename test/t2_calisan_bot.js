const { M } = require('./ortam');
const C = M.config();
function bot(seed, opts) {
  opts = opts || {};
  const g = M.createWorld({ seed, name: 'Bot' }); const p = M.player(g);
  const log = { openWeek: null, salariesAtOpen: null, cafeProfit10: [], marks: {} };
  for (let w = 0; w < C.WEEKS && !g.over; w++) {
    const mine = M.shopsOf(g, 'p');
    if (!mine.length) {
      if (!p.job && g.jobs.length) { const o = g.jobs.slice().sort((a, b) => b.wage - a.wage)[0]; M.acceptJob(g, o.id); }
      const kahve = M.SEC(g, 'kahve');
      if (p.cash >= kahve.setup + (opts.buffer || 200)) {
        let best = null; C.districts.forEach(d => { const e = M.marketEstimate(g, d, kahve, 3); if (!best || e > best.e) best = { d, e }; });
        const s = M.openShop(g, best.d.id, 'kahve');
        if (typeof s !== 'string') { M.signContract(g, 'kahve', 'long'); log.openWeek = g.t; log.salariesAtOpen = p.salaries; log.district = best.d.id; log.cashAfter = Math.round(p.cash); }
      }
    } else {
      mine.forEach(s => { const sec = M.SEC(g, s.sector); if (s.lw) { const need = Math.round((Math.max(s.lw.desired, s.lw.sold) + s.lw.tenderUnits) / sec.cap + 0.35); M.setStaff(g, s.id, Math.max(1, Math.min(6, need))); } });
      // genişleme
      const cafes = mine.filter(s => s.sector === 'kahve').length;
      const kahve = M.SEC(g, 'kahve');
      if (cafes < 3 && p.cash >= kahve.setup + 3000) {
        let best = null; C.districts.forEach(d => { if (mine.some(s => s.district === d.id && s.sector === 'kahve')) return; const e = M.marketEstimate(g, d, kahve, 3); if (!best || e > best.e) best = { d, e }; });
        if (best && best.e > 300) M.openShop(g, best.d.id, 'kahve');
      } else if (cafes >= 3 && opts.grow) {
        let best = null; C.districts.forEach(d => M.allSectors(g).forEach(sec => { if (g.t < sec.unlock || sec.id === 'kahve') return; if (M.eraMult(sec, g.t + 52) < M.eraMult(sec, g.t) * 0.85) return; const e = M.marketEstimate(g, d, sec, 3); if (p.cash + Math.max(0, M.loanLimit(g, p) - p.debt) * 0.5 >= sec.setup + 5000 && (!best || e > best.e)) best = { d, sec, e }; }));
        if (best && best.e > 700) { if (p.cash < best.sec.setup + 5000) M.borrow(g, best.sec.setup + 5000 - p.cash); const s = M.openShop(g, best.d.id, best.sec.id); if (typeof s !== 'string') M.signContract(g, best.sec.id, 'long'); }
      }
      Object.keys(p.contracts).forEach(sid => { if (p.contracts[sid].ends - g.t <= 2) M.signContract(g, sid, 'long'); });
      if (p.debt > 0 && p.cash > 20000) M.repay(g, p.cash - 15000);
    }
    M.advanceTo(g, g.H + 168);
    const cafe = M.shopsOf(g, 'p').find(s => s.sector === 'kahve');
    if (cafe && log.cafeProfit10.length < 10) log.cafeProfit10.push(Math.round(cafe.profit));
    if ([26, 52, 104, 208, 415].includes(g.t)) log.marks[g.t] = Math.round(M.netWorth(g, p));
  }
  const ranks = M.cityRanks(g);
  log.rank = ranks.findIndex(r => r.f.isPlayer) + 1; log.of = ranks.length;
  log.cafesInCity = g.shops.filter(s => s.sector === 'kahve').length;
  log.devTotal = M.devSummary(g.dev).total; log.title = M.devSummary(g.dev).title; log.medals = g.final ? g.final.medals.map(m => m.title).join(', ') : '';
  return log;
}
for (const seed of [1995, 7, 11, 23, 42]) {
  const a = bot(seed), b = bot(seed, { grow: true });
  console.log('seed', seed, '| café hafta', a.openWeek, 'maaş', a.salariesAtOpen, a.district, 'kalan', a.cashAfter, '| ilk 10 hf kâr', a.cafeProfit10.join(' '));
  console.log('   sadece kahve: nw', JSON.stringify(a.marks), 'sıra', a.rank + '/' + a.of, '| büyüyen: nw', JSON.stringify(b.marks), 'sıra', b.rank + '/' + b.of, '| şehirdeki kahveci', b.cafesInCity, '| gelişim', b.devTotal, b.title, '|', b.medals);
}
