const { M, errors } = require('./ortam');
console.log('veri hataları:', errors.length ? errors : 'yok');
const C = M.config();
console.log('olaylar:', C.events.map(e => e.label + ' ' + e.name + ' w' + e.week + ' ' + e.demand.map(d => (d.sector||'*') + '/' + (d.district||'*') + ' ' + d.shape + ' x' + d.mult + ' ' + d.weeks + 'h').join(',') + (e.rate != null ? ' faiz ' + e.rate : '') + (e.crisis ? ' KRİZ' : '')).join('\n  '));
console.log('sektör açılışları:', C.sectors.map(s => s.id + '@' + s.unlock).join(' '));
// eşdeğerlik: saatlik ve haftalık yol aynı sonucu vermeli
const a = M.createWorld({ seed: 7 }), b = M.createWorld({ seed: 7 });
M.advanceTo(a, 168 * 12);
for (let h = 0; h < 168 * 12; h++) M.advanceTo(b, b.H + 1);
const ca = a.firms.map(f => Math.round(f.cash)).join(','), cb = b.firms.map(f => Math.round(f.cash)).join(',');
console.log('eşdeğerlik:', ca === cb ? 'AYNI' : 'FARKLI\n ' + ca + '\n ' + cb, '| firmalar', a.firms.length, b.firms.length);
// performans: bütün sezon
let t0 = Date.now(); const g = M.createWorld({ seed: 11 }); M.advanceTo(g, C.HOURS); console.log('tam sezon (hızlı yol):', Date.now() - t0, 'ms; bitti', g.over, 'firma', g.firms.length, 'dükkân', g.shops.length);
t0 = Date.now(); const h = M.createWorld({ seed: 11 }); M.advanceTo(h, 168 * 20); for (let i = 0; i < 168 * 4; i++) M.advanceTo(h, h.H + 1); console.log('4 hafta saat saat:', Date.now() - t0, 'ms');
const ck = M.clock(168 * 3 + 24 * 2 + 14.5); console.log('saat örneği:', ck.dayName, ck.date, ck.time);
console.log('kahve dükkânları sezon sonunda:', g.shops.filter(s => s.sector === 'kahve').map(s => s.district).join(','));
console.log('sezon sonu sıralama ilk 5 (sezon puanı, tam altın):', M.cityRanks(g).slice(0, 5).map(r => r.f.name + ' ' + (r.score / C.gold.perTam).toFixed(1)).join(' | '));
