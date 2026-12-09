const { M } = require('./ortam');
function base() {
  const T = M.createWorld({ mode: 'egitim', seed: 1995, name: 'Çırak' }); const p = M.player(T);
  M.forceJobs(T, [{ firmName: 'Kardeşler Büfe', sector: 'bufe', district: 'sanayi' }, { firmName: 'Liman Kahvesi', sector: 'kahve', district: 'carsi' }, { firmName: 'Galaksi Atari', sector: 'atari', district: 'kampus' }]);
  for (const k of ['bufe', 'kahve', 'atari']) { const o = T.jobs.find(j => j.sector === k); M.acceptJob(T, o.id); M.endWeekManual(T); }
  const c = M.openShop(T, 'kampus', 'kahve'); M.signContract(T, 'kahve', 'long');
  M.endWeekManual(T); M.setStaff(T, c.id, 4); M.endWeekManual(T); M.setPrice(T, c.id, c.price * 1.05); M.endWeekManual(T);
  M.forceEntrant(T, 'kampus', 'kahve', 'Poyraz Kahve'); M.endWeekManual(T);
  const td = M.forceTender(T, 'kahve', 'kampus', 250, 26); M.acceptTender(T, td.id);
  return { T, p, c };
}
for (const price of [3.15, 3.0, 2.85]) for (const staff of [2, 3]) {
  const { T, p, c } = base(); M.setPrice(T, c.id, price); M.setStaff(T, c.id, staff);
  const prof = []; for (let i = 0; i < 5; i++) { M.endWeekManual(T); prof.push(Math.round(c.profit)); }
  console.log('fiyat', price, 'staff', staff, '| 5 hf kâr', prof.join(' '), '| sattı', Math.round(c.lw.sold), '+', Math.round(c.lw.tenderUnits), 'kap', 350 * staff, '| kasa', Math.round(p.cash));
}
// ikinci kafe seçenekleri 4 hafta sonra (fiyat 3.0 staff 3)
for (const d of ['sahil', 'yeni', 'carsi', 'sanayi']) {
  const { T, p, c } = base(); M.setPrice(T, c.id, 3.0); M.setStaff(T, c.id, 3);
  M.advanceTo(T, T.H + 168 * 4);
  const cash0 = Math.round(p.cash), exp = Math.round(M.expectedDemand(T, d, 'kahve'));
  const c2 = M.openShop(T, d, 'kahve'); if (typeof c2 === 'string') { console.log(d, c2, cash0); continue; }
  const st = Math.max(1, Math.min(6, Math.round(exp / 350 + 0.35))); M.setStaff(T, c2.id, st);
  const prof = [];
  // bir yıl boyunca bot gibi yönet
  for (let i = 0; i < 52; i++) { M.endWeekManual(T); [c, c2].forEach(s => { if (s.lw) M.setStaff(T, s.id, Math.max(1, Math.min(6, Math.round((Math.max(s.lw.desired, s.lw.sold) + s.lw.tenderUnits) / 350 + 0.35)))); }); prof.push(Math.round(c2.profit)); }
  const sum = prof.reduce((a, x) => a + x, 0);
  console.log('ikinci', d, 'kasa öncesi', cash0, 'beklenen', exp, 'staff', st, '| ilk hf', prof[0], 'ilk 4', prof.slice(0, 4).join(' '), '| 1 yıl toplam', sum, '| yaz (hf 20-30)', prof.slice(20, 30).join(' '));
}
