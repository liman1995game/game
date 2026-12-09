/* Motor · sıralama, ödüller, danışman (motor/final.js)
   Şehir ve semt sıralaması, yıl ödülleri, sezon sonu, danışman uyarıları.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, SEC, addNews, alert, avg, cardShare, effectMult, eraMult, firm, fmt, netWorth, player, scoreOf, seasonMult, shopsOf, supplyFactor, tillOf, yearOf } = LM;
  Object.assign(LM, { yearAwards, cityRanks, districtRanks, finish, diagnose, advisor });

  /* ---------- ödüller ve final ---------- */
  function yearAwards(g) {
    const y = yearOf(g.t);
    const prof = g.shops.map(s => ({ s, p: avg(s.profitHist) })).sort((a, b) => b.p - a.p)[0];
    const busy = C.districts.map(d => ({ d, v: g.shops.filter(s => s.district === d.id).reduce((a, s) => a + s.sold, 0) })).sort((a, b) => b.v - a.v)[0];
    const cheap = g.shops.filter(s => s.sector === 'kahve').sort((a, b) => a.price - b.price)[0];
    const items = [];
    if (prof) items.push('En kârlı şube: ' + firm(g, prof.s.firm).name + ' (' + C.DIST[prof.s.district].name + ' ' + SEC(g, prof.s.sector).short + ')');
    if (busy) items.push('En kalabalık semt: ' + busy.d.name);
    if (cheap) items.push('En ucuz kahve: ' + firm(g, cheap.firm).name + ' (' + cheap.price.toFixed(2).replace('.', ',') + ' ₺)');
    g.awards.unshift({ y, items });
    addNews(g, 'Yılın Ödülleri ' + y + ': ' + items.join('; '), 'award');
  }

  /* şehir sıralaması sezon puanına göre: altın + altına çevrilmemiş servetin yarısı (çeyrek cinsinden) */
  function cityRanks(g) {
    return g.firms.filter(f => f.isPlayer || (!f.bankrupt && !f.retired)).map(f => ({ f, nw: netWorth(g, f), gold: f.gold || 0, score: scoreOf(g, f) }))
      .sort((a, b) => b.score - a.score);
  }

  function districtRanks(g, did) {
    const m = {};
    g.shops.forEach(s => { if (s.district === did) m[s.firm] = (m[s.firm] || 0) + s.revHist.reduce((a, x) => a + x, 0); });
    return Object.keys(m).map(id => ({ f: firm(g, id), rev: m[id] })).filter(x => x.rev > 0).sort((a, b) => b.rev - a.rev);
  }

  function finish(g) {
    if (g.final) return;
    g.over = true;
    const p = player(g), ranks = cityRanks(g), cityRank = ranks.findIndex(r => r.f.isPlayer) + 1;
    const medals = [];
    if (!g.bankrupt && shopsOf(g, 'p').length) {
      if (cityRank === 1) medals.push({ id: 'city1', title: 'Şehir 1.\'si', sub: 'Liman\'ın en büyüğü' });
      else if (cityRank <= 3) medals.push({ id: 'city3', title: 'Şehir ilk 3', sub: cityRank + '. sıra' });
      C.districts.forEach(d => { const r = districtRanks(g, d.id); if (r.length && r[0].f.isPlayer) medals.push({ id: 'semt-' + d.id, title: 'Semt 1.\'si', sub: d.name }); });
    }
    if (g.flags.crisis) medals.push({ id: 'crisis', title: 'Krizden sağ çıkan', sub: 'Krizde kepenk indirmedi' });
    if (g.flags.gold100) medals.push({ id: 'gold100', title: 'Yüz tam altın', sub: fmt(C.gold.medalTam) + ' tam altın biriktirdi' });
    if (g.flags.goldCrisis) medals.push({ id: 'goldcrisis', title: 'Altın vuruş', sub: 'Krizden önce altına geçti' });
    if (g.flags.wave) medals.push({ id: 'wave', title: 'Dalga avcısı', sub: 'Yeni sektöre ilk 6 ayda girdi' });
    if (g.flags.auction) medals.push({ id: 'auction', title: 'İhale ustası', sub: 'Şubesini 150.000 ₺ üstüne sattı' });
    const inv = g.shops.filter(s => s.firm === 'p' && SEC(g, s.sector) && SEC(g, s.sector).invented && avg(s.profitHist) > 0);
    if (inv.length) medals.push({ id: 'inventor', title: 'Mucit', sub: SEC(g, inv[0].sector).name });
    if (g.flags.cheat) medals.push({ id: 'cheat', title: 'Hile kodu denedi', sub: 'Hiçbir şey olmadı' });
    const me = ranks.find(r => r.f.isPlayer);
    g.final = { season: g.season, cityRank, of: ranks.length, nw: Math.round(netWorth(g, p)), gold: p.gold || 0, score: me ? +me.score.toFixed(2) : 0,
      medals, year: yearOf(Math.min(g.t, C.WEEKS - 1)), bankrupt: g.bankrupt };
  }

  /* ---------- danışman ---------- */
  function diagnose(g, s) {
    const sec = SEC(g, s.sector), f = player(g), dd = C.DIST[s.district];
    const e = eraMult(sec, g.t), e2 = eraMult(sec, g.t + 52), n = g.shops.filter(x => x.district === s.district && x.sector === s.sector).length;
    if (supplyFactor(g, f, sec.id) > 1.3) return 'Tedarik sözleşmen yok, malı %45 pahalı alıyorsun. Sözleşmeler sekmesinden imzala.';
    if (seasonMult(dd, g.t) < 0.8) return dd.season === 'school' ? 'Yaz tatili: öğrenciler gitti, Eylül\'de dönerler. O zamana kadar personeli azalt.' : 'Kış: ' + dd.loc + ' turist yok, yazın talep katlanır. Yaza kadar personeli azalt.';
    if (effectMult(g, dd.id, sec.id, g.t) < 0.9) return 'Şehirde talep düştü (gazeteye bak). Geçene kadar personeli azalt, fiyatı koru.';
    if (e2 < e * 0.8) return 'Bu sektör sönüyor. Değeri düşmeden açık ihaleye çıkar ya da kapat.';
    if (s.util < 0.5 && s.staff > 1) return 'Kapasitenin yarısı boş: personeli azalt.';
    if (s.price > sec.ref * 1.1) return 'Fiyatın piyasanın üstünde, müşteri kaçıyor: fiyatı düşür.';
    if (n >= 4) return 'Bu pazarda ' + n + ' dükkân var, pasta küçüldü. Başka semtte büyümeyi düşün.';
    if (s.quality === 3) return 'Lüks kalitenin maliyeti yüksek; müşteri bunu ödemiyor olabilir.';
    if (s.util > 0.97) return 'Dükkân dolu ama kâr yok: fiyatı biraz artır.';
    return 'Kira ve ücretler bu cirayı kaldırmıyor. Personeli azalt ya da daha ucuz bir semte geç.';
  }

  function advisor(g) {
    const p = player(g);
    g.shops.forEach(s => {
      if (s.firm !== 'p' || s.frozen) return;
      const nm = C.DIST[s.district].name + ' ' + SEC(g, s.sector).short;
      s.ploss = s.profit < 0 ? (s.ploss || 0) + 1 : 0;
      s.pfull = s.util > 0.98 ? (s.pfull || 0) + 1 : 0;
      if (s.ploss === 2 || s.ploss === 8) alert(g, 'Danışman: ' + nm + ' ' + s.ploss + ' haftadır zararda. ' + diagnose(g, s), 'bad');
      if (s.pfull === 3) alert(g, 'Danışman: ' + nm + ' tıklım tıklım, müşteri kaçıyor. Personel ekle ya da fiyatı biraz artır.', 'info');
    });
    const net = p.wk.net || 0;
    if (net < 0 && p.cash > 0 && p.cash / -net < 10) { if (!g.runwayWarned) { g.runwayWarned = g.t + 1; alert(g, 'Danışman: bu gidişle kasa ' + Math.max(1, Math.floor(p.cash / -net)) + ' haftada biter.', 'bad'); } }
    else if (net >= 0) g.runwayWarned = 0;
    /* kartla ödemek isteyen çoğaldıysa POS'u olmayan dükkân için yılda bir hatırlatma */
    g.shops.forEach(s => {
      if (s.firm !== 'p' || s.pos || s.frozen || (s.posHint || 0) >= yearOf(g.t)) return;
      const cs = cardShare(g, s.district, s.quality, s.sector);
      if (cs >= 0.22) { s.posHint = yearOf(g.t); alert(g, 'Danışman: ' + C.DIST[s.district].name + ' ' + SEC(g, s.sector).short + ' müşterilerinin %' + Math.round(cs * 100) + '\'i kartla ödemek istiyor; POS\'u olmayan dükkân onların bir kısmını kaçırıyor. Dükkânlar sekmesinden POS kurmayı düşün.', 'info'); }
    });
    const till = tillOf(g);
    if (!g.calm && !p.nakliye && till > C.pay.robMin * 2.4 && g.t >= (g.tillWarned || 0)) {
      g.tillWarned = g.t + 6;
      alert(g, 'Danışman: dükkânlarının çekmecesinde ' + fmt(till) + ' ₺ nakit birikti; soyguncular bunu sever. Banka sekmesinden bankaya yatır ya da para nakliyesi tut.', 'warn');
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
