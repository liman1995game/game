// Denge raporu (0.4): farklı oyun tarzları sezonu kaçıncı ve kaç tam altınla bitiriyor?
//   node test/t6_altin_denge.js            5 tohum
//   node test/t6_altin_denge.js 1995 7     yalnız bu tohumlar
// Geçti/kaldı vermez; denge değişikliğinden önce ve sonra karşılaştır.
// Hedef: tek kahveyle bile maaşın ~1,5 katı kazanılır (kolay kazanç); şehir birinciliği
// büyüyüp altına zamanında geçen, nakdini koruyan oyuncunun olur (iyi yönetim).
const { M } = require('./ortam');
const C = M.config();
const tam = q => (q / C.gold.perTam).toFixed(1);

function bot(seed, o) {
  const g = M.createWorld({ seed, name: 'Bot' }), p = M.player(g);
  const kahve = M.SEC(g, 'kahve');
  const log = { cafeProfit: [], salary: [], robbed: 0, robN: 0 };
  for (let w = 0; w < C.WEEKS && !g.over; w++) {
    const mine = M.shopsOf(g, 'p');
    if (!mine.length) {
      if (!p.job && g.jobs.length) { const j = g.jobs.slice().sort((a, b) => b.wage - a.wage)[0]; M.acceptJob(g, j.id); }
      if (o.shops > 0 && p.cash >= kahve.setup + 200) {
        let best = null; C.districts.forEach(d => { const e = M.marketEstimate(g, d, kahve, 3); if (!best || e > best.e) best = { d, e }; });
        const s = M.openShop(g, best.d.id, 'kahve'); if (typeof s !== 'string') M.signContract(g, 'kahve', 'long');
      }
      if (o.gold && !o.shops && p.cash > 1500) M.buyGold(g, Math.floor((p.cash - 1000) / M.goldAsk(g.t)));
    } else {
      mine.forEach(s => { const sec = M.SEC(g, s.sector); if (s.lw) { const need = Math.round((Math.max(s.lw.desired, s.lw.sold) + s.lw.tenderUnits) / sec.cap + 0.35); M.setStaff(g, s.id, Math.max(1, Math.min(6, need))); } });
      const cafes = mine.filter(s => s.sector === 'kahve').length, closing = o.sellEnd && g.t >= C.WEEKS - 10;
      if (closing) { /* sezon finali: yeni dükkân yok */ }
      else if (cafes < o.shops && p.cash >= kahve.setup + 3000) {
        let best = null; C.districts.forEach(d => { if (mine.some(s => s.district === d.id && s.sector === 'kahve')) return; const e = M.marketEstimate(g, d, kahve, 3); if (!best || e > best.e) best = { d, e }; });
        if (best && best.e > 300) M.openShop(g, best.d.id, 'kahve');
      } else if (cafes >= o.shops && o.grow && g.t < C.WEEKS - 60) {
        let best = null; C.districts.forEach(d => M.allSectors(g).forEach(sec => { if (g.t < sec.unlock || sec.id === 'kahve') return; if (M.eraMult(sec, g.t + 52) < M.eraMult(sec, g.t) * 0.85) return; const e = M.marketEstimate(g, d, sec, 3); if (p.cash + Math.max(0, M.loanLimit(g, p) - p.debt) * 0.5 >= sec.setup + 5000 && (!best || e > best.e)) best = { d, sec, e }; }));
        if (best && best.e > 700) { if (p.cash < best.sec.setup + 5000) M.borrow(g, best.sec.setup + 5000 - p.cash); const s = M.openShop(g, best.d.id, best.sec.id); if (typeof s !== 'string') M.signContract(g, best.sec.id, 'long'); }
      }
      Object.keys(p.contracts).forEach(sid => { if (p.contracts[sid].ends - g.t <= 2) M.signContract(g, sid, 'long'); });
      if (p.debt > 0 && p.cash > 20000) M.repay(g, p.cash - 15000);
      if (o.deposit) M.deposit(g);
      if (o.nakliye && !p.nakliye && mine.length >= 3) M.setNakliye(g, true);
      // altın: kasada tamponun üstünü çevir (büyüyen bot son 2 yılda çevirir)
      const from = o.goldFrom != null ? o.goldFrom : 0;
      if (o.gold && g.t >= from && g.t % 4 === 0 && p.debt === 0) { const keep = o.keep || 6000; if (p.cash > keep + 2000) M.buyGold(g, Math.floor((p.cash - keep) / M.goldAsk(g.t))); }
      if (o.gold && g.t >= C.WEEKS - 2) { if (p.debt > 0) M.repay(g, p.debt); M.buyGold(g, 1e9); }
      // sezon sonuna doğru şubeleri açık artırmaya çıkar
      if (o.sellEnd && g.t === C.WEEKS - 8) M.shopsOf(g, 'p').forEach(s => M.startAuction(g, s.id));
    }
    M.advanceTo(g, g.H + 168);
    const cafe = M.shopsOf(g, 'p').find(s => s.sector === 'kahve');
    if (cafe && g.t > 26) log.cafeProfit.push(cafe.profit);
    if (p.lastWk && p.lastWk.robbed) { log.robbed += p.lastWk.robbed; log.robN++; }
  }
  const r = M.cityRanks(g), k = r.findIndex(x => x.f.isPlayer);
  return { rank: k + 1, of: r.length, score: r[k].score, gold: p.gold, nw: r[k].nw, cafe: M.avg(log.cafeProfit), robbed: log.robbed, robN: log.robN,
    top: r.filter(x => !x.f.isPlayer).slice(0, 3).map(x => x.f.name.split(' ')[0] + ' ' + tam(x.score)).join(', '), g };
}

const STR = [
  ['maaşçı + altın', { shops: 0, gold: true }],
  ['tek kahve, unutkan', { shops: 1 }],
  ['tek kahve + altın', { shops: 1, gold: true, deposit: true }],
  ['3 kahve + altın', { shops: 3, gold: true, deposit: true }],
  ['büyüyen, altınsız', { shops: 3, grow: true, deposit: true }],
  ['büyüyen + altın', { shops: 3, grow: true, gold: true, deposit: true, nakliye: true, goldFrom: 52 * 5, keep: 40000, sellEnd: true }]
];
module.exports = { bot, STR };
if (require.main !== module) return;
const seeds = process.argv.slice(2).map(Number).filter(x => x > 0);
for (const seed of (seeds.length ? seeds : [1995, 7, 11, 23, 42])) {
  console.log('seed', seed);
  STR.forEach(([ad, o]) => {
    const b = bot(seed, o);
    console.log('  ' + ad.padEnd(20) + ' #' + String(b.rank).padStart(2) + '/' + b.of + '  puan ' + tam(b.score).padStart(6) + ' tam  altın ' + tam(b.gold).padStart(6) + '  kahve kârı/hf ' + String(Math.round(b.cafe)).padStart(5) + '  soygun ' + b.robN + 'x ' + Math.round(b.robbed) + ' ₺  | ilk 3 rakip: ' + b.top);
  });
}
const j = M.config().jobs, km = Math.round(j.base * (j.mult.kahve || 1)); console.log('Kahve işinin maaşı ~' + km + ' ₺/hf; hedef: tek kahvenin ortalama kârı bunun 1,5 katı (' + Math.round(km * 1.5) + ' ₺/hf) civarı');
