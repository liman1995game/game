// Hızlı kontrol: motorun temel sözleşmeleri bozuldu mu? Her değişiklikten sonra çalıştır.
//   node test/kontrol.js
// Hepsi geçerse "BAŞARILI" yazar; geçmeyen kontrolü adıyla yazar ve 1 koduyla çıkar.
const { M, errors } = require('./ortam');
const C = M.config();
const satirlar = [];
function kontrol(ad, ok, detay) { satirlar.push({ ad, ok: !!ok, detay: detay || '' }); }
const kasalar = g => g.firms.map(f => Math.round(f.cash)).join(',');

// 1. veri/ dosyaları motorun kurallarına uyuyor
kontrol('veri dosyaları hatasız', errors.length === 0, errors.slice(0, 3).join(' | '));

// 2. aynı tohum, aynı şehir (herkes aynı dünyayı görür)
const a = M.createWorld({ seed: 7 }), b = M.createWorld({ seed: 7 });
M.advanceTo(a, 168 * 30); M.advanceTo(b, 168 * 30);
kontrol('aynı tohum aynı sonuç', kasalar(a) === kasalar(b));

// 3. saat saat ilerlemek, haftalık hızlı yolla aynı sonucu verir
const saatlik = M.createWorld({ seed: 7 }), haftalik = M.createWorld({ seed: 7 });
M.advanceTo(haftalik, 168 * 12);
for (let h = 0; h < 168 * 12; h++) M.advanceTo(saatlik, saatlik.H + 1);
kontrol('saatlik = haftalık', kasalar(saatlik) === kasalar(haftalik));

// 4. oyuncu dükkân açabiliyor ve kayıt (v:2) geri yüklenince aynı yerden devam ediyor
const k = M.createWorld({ seed: 9 }); M.player(k).cash = 20000;
M.advanceTo(k, 168 * 2);
const acildi = M.openShop(k, 'kampus', 'kahve');
M.advanceTo(k, 168 * 20);
const yuklenen = M.reconcile(JSON.parse(JSON.stringify(k)));
M.advanceTo(k, 168 * 40); M.advanceTo(yuklenen, 168 * 40);
kontrol('dükkân açılıyor', !!acildi && M.shopsOf(k, 'p').length >= 1);
kontrol('kayıt v:2, yüklenince aynı devam', k.v === 2 && kasalar(k) === kasalar(yuklenen));

// 5. tam sezon sonuna kadar akar, sezon sonu özeti çıkar, hızlıdır
const t0 = Date.now(); const z = M.createWorld({ seed: 11 }); M.advanceTo(z, C.HOURS); const ms = Date.now() - t0;
kontrol('tam sezon bitiyor', z.over && !!z.final && M.cityRanks(z).length > 5);
kontrol('tam sezon 5 sn altında', ms < 5000, ms + ' ms');

// 6. (0.4) oyuncu dükkânıyla da saatlik = haftalık: kart payı, POS, çekmecedeki nakit dahil
const dukkanli = seed => { const w = M.createWorld({ seed }); M.player(w).cash = 30000; M.openShop(w, 'carsi', 'kahve'); M.openShop(w, 'sanayi', 'kahve'); M.signContract(w, 'kahve', 'long'); return w; };
const ps = dukkanli(5), pw = dukkanli(5);
M.advanceTo(pw, 168 * 14);
for (let h = 0; h < 168 * 14; h++) M.advanceTo(ps, ps.H + 1);
const iz = w => kasalar(w) + '|' + Math.round(M.tillOf(w)) + '|' + Math.round(M.player(w).cardIn) + '|' + w.robLog.length;
kontrol('saatlik = haftalık (kart, nakit, soygun)', iz(ps) === iz(pw), iz(ps).slice(-40) + ' / ' + iz(pw).slice(-40));

// 7. kart parası bir hafta sonra yatar, POS'suz dükkânda kart yok
const kw = dukkanli(6), kp = M.player(kw), carsi = M.shopsOf(kw, 'p').find(s => s.district === 'carsi'), sanayi = M.shopsOf(kw, 'p').find(s => s.district === 'sanayi');
M.advanceTo(kw, 168 * 3);
kontrol('kart parası bir hafta sonra yatar', carsi.pos === true && sanayi.pos === false && kp.cardIn > 0 && kp.lastWk.cardIn > 0, 'POS çarşı ' + carsi.pos + ', sanayi ' + sanayi.pos + ', bekleyen ' + Math.round(kp.cardIn));

// 8. altın: al ve hemen sat, kayıp tam olarak makas kadar; sıralama altını sayar
const aw = M.createWorld({ seed: 3 }), ap = M.player(aw); ap.cash = 50000;
const once = ap.cash, al = M.buyGold(aw, 10), sat = M.sellGold(aw, 10), kayip = once - ap.cash;
const makas = 10 * (M.goldAsk(aw.t) - M.goldBid(aw.t));
ap.gold = 40; const puan = M.cityRanks(aw).find(r => r.f.isPlayer).score;
kontrol('altın al-sat makas kadar kaybettirir', al === 10 && sat === 10 && Math.abs(kayip - makas) < 1e-6, kayip + ' ≈ ' + makas);
kontrol('sıralama puanı altını ve servetin yarısını sayar', Math.abs(puan - (40 + M.netWorth(aw, ap) * C.gold.conv / M.goldBid(aw.t))) < 1e-9);

// 9. soygun yalnız korumasız nakde bakar; çelik kasa ve eşik korur
const sw = dukkanli(8), ss = M.shopsOf(sw, 'p')[0];
ss.till = 3000; const r0 = M.robChance(sw, ss); ss.till = 40000; const r1 = M.robChance(sw, ss);
M.player(sw).cash = 60000; M.buySafe(sw, ss.id); const r2 = M.robChance(sw, ss);
kontrol('soygun riski eşik, nakit ve çelik kasaya göre', r0 === 0 && r1 > 0 && r2 < r1, [r0, r1, r2].map(x => x.toFixed(3)).join(' '));

// 10. 0.3 kaydı (yeni alanlar yok) yüklenir ve bozulmadan akar
const eski = JSON.parse(JSON.stringify(dukkanli(12)));
eski.firms.forEach(f => { delete f.gold; delete f.goldCost; delete f.cardIn; delete f.cardDue; delete f.nakliye; delete f.logo; });
eski.shops.forEach(s => { delete s.till; delete s.pos; delete s.safe; });
delete eski.robLog; delete eski.paper; delete eski.tillWarned; delete eski.flags.gold100; delete eski.flags.goldCrisis;
const yeni = M.reconcile(eski); M.advanceTo(yeni, 168 * 30);
kontrol('0.3 kaydı yüklenip devam ediyor', yeni.v === 2 && yeni.firms.every(f => isFinite(f.cash) && isFinite(f.gold)) && isFinite(M.player(yeni).cardIn) && !!yeni.paper);

// 11. Liman Postası her hafta çıkar; birikimi tavanı geçen oyuncuya iş ilanı gelmez
const gw = M.createWorld({ seed: 4 }); M.advanceTo(gw, 168 * 9);
const gz = gw.paper;
const tw = M.createWorld({ seed: 4 }); M.player(tw).cash = C.jobs.cap + 1000; M.refreshJobs(tw);
kontrol('gazete her hafta çıkıyor', gz && gz.t >= gw.t - 1 && gz.head && gz.top.length > 3 && gz.gold.p > 0 && gz.ads.length === 3);
kontrol('birikim tavanında iş ilanı kesiliyor', tw.jobs.length === 0 && M.jobCapped(tw));

// 12. (0.4.2) yevmiye her gün yatar; ek iş ve yevmiye saat saat de haftalık hızlı yolla da aynı sonucu verir
const isli = seed => { const w = M.createWorld({ mode: 'canli', seed }); M.acceptJob(w, w.jobs[0].id); return w; };
const yv = isli(21), yp = M.player(yv), yc0 = yp.cash; M.advanceTo(yv, 24);
kontrol('yevmiye her gün yatar', yp.cash - yc0 === Math.round(yp.job.wage * 24 / 168) && yp.cash > yc0, (yp.cash - yc0) + ' ₺');
/* ek iş hafta kapanışını aşsın: haftalık yol onu hafta sonunda, saatlik yol bittiği saatte öder */
const ys = isli(21), yw = isli(21), pano6 = M.gigBoard(ys, 6), gece = pano6.find(o => o.from <= 22 && o.to > 22) || pano6[0];
const basla = 6 * 24 + (gece.from <= 22 && gece.to > 22 ? 22 : gece.from);
[ys, yw].forEach(w => { M.advanceTo(w, basla); M.takeGig(w, gece.id); M.answerShift(w, 0); });
M.advanceTo(yw, 168 * 6);
for (let h = ys.H; h < 168 * 6; h++) M.advanceTo(ys, ys.H + 1);
const yi = w => { const p = M.player(w); return Math.round(p.cash) + '|' + p.salaries + '|' + (p.gigCount || 0) + '|' + JSON.stringify(w.dev.xp); };
kontrol('yevmiye ve ek iş: saatlik = haftalık', yi(ys) === yi(yw) && M.player(ys).gigCount === 1, yi(ys) + ' / ' + yi(yw));

// 13. (0.4.2) ek iş panosu: her gün dolu, iş süresi dolunca öder, günlük sınır işler; dükkân açınca pano kapanır
const ew = M.createWorld({ mode: 'canli', seed: 22 }), ep = M.player(ew), pano = M.gigBoard(ew, 1).slice().sort((a, b) => a.from - b.from);
let yapilan = 0, kazanc = 0; M.advanceTo(ew, 24);
pano.forEach(o => {
  if (ew.H < o.startH) M.advanceTo(ew, o.startH);
  if (M.gigStatus(ew, o) !== 'acik') return;
  const c = ep.cash; if (M.takeGig(ew, o.id)) return;
  yapilan++; M.advanceTo(ew, ew.H + o.dur); kazanc += ep.cash - c;
});
const doluMu = pano.some(o => ['dolu', 'gecti', 'yapildi'].indexOf(M.gigStatus(ew, o)) >= 0);
const her = [0, 1, 2, 3, 4, 5, 6, 30, 200].every(d => M.gigBoard(ew, d).length === C.gigs.board);
ep.cash = 30000; M.openShop(ew, 'kampus', 'kahve');
kontrol('ek iş panosu, ödeme ve günlük sınır', her && yapilan === Math.min(C.gigs.perDay, pano.length) && kazanc > 0 && doluMu && M.gigBoard(ew).length === 0,
  yapilan + ' iş, +' + kazanc + ' ₺, pano ' + pano.map(o => o.id).join(','));

// 14. (0.4.2) mesai: günde bir durum, cevaplanınca o gün kapanır; 0.4.1 kaydı (yeni alanlar yok) işle birlikte açılır
const mw = isli(23), mp = M.player(mw), d1 = M.shiftToday(mw), mc = mp.cash, secim = d1 && M.answerShift(mw, 0);
const eskiIs = JSON.parse(JSON.stringify(isli(24))), ep2 = eskiIs.firms.find(f => f.isPlayer);
['gig', 'gigDay', 'gigN', 'gigIds', 'shiftDay', 'shiftSeen'].forEach(k => delete ep2[k]); delete ep2.job.wkT; delete ep2.job.wkPaid;
const yeniIs = M.reconcile(eskiIs), yc = M.player(yeniIs).cash; M.advanceTo(yeniIs, 48);
kontrol('mesai durumu ve 0.4.1 kaydı', !!d1 && !!secim && M.shiftToday(mw) === null && mp.cash - mc === (secim.money || 0) && M.player(yeniIs).cash > yc && M.player(yeniIs).gig === null,
  d1 ? d1.ev.id : 'durum yok');

satirlar.forEach(s => console.log((s.ok ? 'tamam ' : 'DÜŞTÜ ') + s.ad + (s.detay ? '  (' + s.detay + ')' : '')));
const dusen = satirlar.filter(s => !s.ok).length;
console.log(dusen ? 'BAŞARISIZ · ' + dusen + ' kontrol düştü' : 'BAŞARILI');
process.exit(dusen ? 1 : 0);
