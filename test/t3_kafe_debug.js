const { M } = require('./ortam');
const C = M.config();
const g = M.createWorld({ seed: 1995, name: 'Bot' }); const p = M.player(g);
for (let w = 0; w < 60; w++) {
  const mine = M.shopsOf(g, 'p');
  if (!mine.length) {
    if (!p.job && g.jobs.length) { const o = g.jobs.slice().sort((a, b) => b.wage - a.wage)[0]; M.acceptJob(g, o.id); console.log('iş:', o.firmName, o.sector, o.district, o.wage); }
    if (p.cash >= 4200) { const s = M.openShop(g, 'kampus', 'kahve'); M.signContract(g, 'kahve', 'long'); console.log('kafe açıldı hafta', g.t, 'kasa', Math.round(p.cash)); }
  } else mine.forEach(s => { const sec = M.SEC(g, s.sector); if (s.lw) { const need = Math.ceil((Math.max(s.lw.desired, s.lw.sold) + s.lw.tenderUnits) * 1.03 / sec.cap); M.setStaff(g, s.id, Math.max(1, Math.min(6, need))); } });
  M.advanceTo(g, g.H + 168);
  const c = M.shopsOf(g, 'p')[0];
  if (c && (w < 16 || w % 6 === 0)) {
    const mk = g.market['kampus:kahve'], rivals = g.shops.filter(s => s.district === 'kampus' && s.sector === 'kahve' && s.firm !== 'p');
    console.log('hf', g.t, M.dateLabel(g.t - 1), 'staff', c.lw.staff, 'D', Math.round(mk.lw.D), 'des', Math.round(c.lw.desired), 'sold', Math.round(c.lw.sold), 'rev', Math.round(c.lw.revenue), 'cost', Math.round(c.lw.cost), 'kâr', Math.round(c.profit), 'rakip', rivals.map(r => M.firm(g, r.firm).name + '@' + r.price + '/' + r.staff).join(' '), '| net', Math.round(p.wk.net), 'kasa', Math.round(p.cash), 'vergi', Math.round(p.wk.tax));
  }
}
