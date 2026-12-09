const { M } = require('./ortam');
function run(second, tenderUnits, staffAfter) {
  const T = M.createWorld({ mode: 'egitim', seed: 1995, name: 'Çırak' }); const p = M.player(T);
  const out = [];
  const say = (...a) => out.push(a.join(' '));
  M.forceJobs(T, [{ firmName: 'Kardeşler Büfe', sector: 'bufe', district: 'sanayi' }, { firmName: 'Liman Kahvesi', sector: 'kahve', district: 'carsi' }, { firmName: 'Galaksi Atari', sector: 'atari', district: 'kampus' }]);
  say('ilanlar:', T.jobs.map(j => j.firmName + ' ' + j.title + ' ' + j.wage).join(' | '));
  for (const k of ['bufe', 'kahve', 'atari']) {
    const o = T.jobs.find(j => j.sector === k); M.acceptJob(T, o.id); const emp = T.shops.find(s => s.id === o.shopId);
    M.endWeekManual(T);
    say('maaş', k, 'kasa', Math.round(p.cash), '| işveren hf müşteri', Math.round(emp.lw.sold), 'kâr', Math.round(emp.lw.profit), 'staff', emp.staff, 'xp', JSON.stringify(T.dev.xp), 'kalan ilan', T.jobs.length);
  }
  const c = M.openShop(T, 'kampus', 'kahve'); M.signContract(T, 'kahve', 'long');
  say('kafe açıldı, kasa', Math.round(p.cash), 'beklenen', Math.round(M.expectedDemand(T, 'kampus', 'kahve')));
  M.endWeekManual(T); say('hf1: istedi', Math.round(Math.max(c.lw.desired, c.lw.sold)), 'kap', 350 * c.staff, 'sattı', Math.round(c.lw.sold), 'kâr', Math.round(c.profit));
  M.setStaff(T, c.id, 4); M.endWeekManual(T); say('hf2 staff4: sattı', Math.round(c.lw.sold), 'kâr', Math.round(c.profit));
  M.setPrice(T, c.id, c.price * 1.05); M.endWeekManual(T); say('hf3 fiyat', c.price, 'sattı', Math.round(c.lw.sold), 'kâr', Math.round(c.profit));
  let m = M.marketShares(T, 'kampus', 'kahve'); const sb = Math.round(c.lw.sold / m.D * 100), pb = Math.round(c.profit);
  M.forceEntrant(T, 'kampus', 'kahve', 'Poyraz Kahve'); M.endWeekManual(T);
  m = M.marketShares(T, 'kampus', 'kahve');
  say('hf4 rakip: pay', sb, '->', Math.round(c.lw.sold / m.D * 100), 'kâr', pb, '->', Math.round(c.profit), 'sattı', Math.round(c.lw.sold), 'kap', 350 * c.staff, 'rakip', m.list.map(x => x.f.name + ' ' + Math.round(x.sold) + '@' + x.price).join(' | '));
  const td = M.forceTender(T, 'kahve', 'kampus', tenderUnits, 26); say('ihale', td.name, td.units, td.price, M.acceptTender(T, td.id) || 'alındı');
  M.setStaff(T, c.id, staffAfter); M.endWeekManual(T); say('hf5 ihale+staff' + staffAfter + ': sattı', Math.round(c.lw.sold), '+', Math.round(c.lw.tenderUnits), 'kâr', Math.round(c.profit), 'kasa', Math.round(p.cash));
  M.endWeekManual(T); say('hf6 kasa', Math.round(p.cash), 'kâr', Math.round(c.profit));
  const exp2 = Math.round(M.expectedDemand(T, second, 'kahve'));
  const c2 = M.openShop(T, second, 'kahve'); if (typeof c2 === 'string') { say('ikinci açılamadı', c2, 'kasa', Math.round(p.cash)); return out; }
  const st2 = Math.max(1, Math.min(6, Math.round(exp2 / 350 + 0.35))); M.setStaff(T, c2.id, st2);
  M.endWeekManual(T); say('hf7 ikinci', second, 'beklenen', exp2, 'staff', st2, 'sattı', Math.round(c2.lw.sold), 'kâr', Math.round(c2.profit), '| birinci kâr', Math.round(c.profit), 'net', Math.round(p.wk.net), 'kasa', Math.round(p.cash));
  say('gelişim', JSON.stringify(M.devSummary(T.dev).skills.map(s => s.id + ' ' + s.xp + ' L' + s.level)), M.devSummary(T.dev).title, 'tarih', M.dateLabel(T.t));
  return out;
}
for (const [sec, tu, st] of [['yeni', 250, 3], ['carsi', 250, 3], ['sahil', 250, 3], ['yeni', 300, 3]]) { console.log('=== ikinci:', sec, 'ihale', tu, 'staff', st); run(sec, tu, st).forEach(l => console.log('  ' + l)); }
