/* Arayüz · Şehir ve Gazete sekmeleri (arayuz/sekme-sehir.js)
   Altın sıralaması, semtler, canlı madalyalar; Liman Postası ve haber akışı.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { C, D, M, W, esc, firmMark, fmt, ls, medalSvg, money, pc1, tam } = U;
  Object.assign(U, { liveMedals, tabSehir, paperUnread, paperSeen, tabGazete });

  function liveMedals() {
    const w = W(), ranks = M.cityRanks(w), r = ranks.findIndex(x => x.f.isPlayer) + 1, out = [];
    if (M.shopsOf(w, 'p').length) {
      if (r === 1) out.push(['Şehir 1.\'si', 'Şu an öndesin', true]); else if (r <= 3) out.push(['Şehir ilk 3', r + '. sıradasın', false]);
      C().districts.forEach(d => { const dr = M.districtRanks(w, d.id); if (dr.length && dr[0].f.isPlayer) out.push(['Semt 1.\'si', d.name, false]); });
    }
    if (w.flags.gold100) out.push(['Yüz tam altın', 'Kazanıldı', false]);
    if (w.flags.goldCrisis) out.push(['Altın vuruş', 'Krizden önce altına geçti', false]);
    if (w.flags.wave) out.push(['Dalga avcısı', 'Kazanıldı', false]);
    if (w.flags.auction) out.push(['İhale ustası', 'Kazanıldı', false]);
    if (w.flags.cheat) out.push(['Hile kodu denedi', 'Hiçbir şey olmadı', false]);
    return out;
  }

  function tabSehir() {
    const w = W(), ranks = M.cityRanks(w), me = ranks.findIndex(x => x.f.isPlayer);
    let h = '<h2>Şehir</h2><p class="lede">Sıralama altınla yapılır. Sezon puanı = elindeki altın + altına çevrilmemiş servetinin (kasa, dükkânlar, alacaklar, eksi borç) yarısı. Semt birinciliği herkes için gerçekçi hedef, şehir birinciliği efsane.</p>';
    h += '<table class="tbl"><thead><tr><th>#</th><th>Şirket</th><th class="r">Dükkân</th><th class="r">Altın</th><th class="r">Puan</th></tr></thead><tbody>';
    const row = (x, i) => '<tr' + (x.f.isPlayer ? ' class="me"' : '') + '><td class="num">' + (i + 1) + '</td><td>' + firmMark(x.f) + esc(x.f.name) + '</td><td class="r num">' + M.shopsOf(w, x.f.id).length + '</td><td class="r num">' + tam(x.gold) + '</td><td class="r num"><b>' + tam(x.score) + '</b></td></tr>';
    ranks.slice(0, 10).forEach((x, i) => { h += row(x, i); });
    if (me >= 10) h += row(ranks[me], me);
    h += '</tbody></table><h3>Semtler (son 13 haftanın cirosu)</h3><table class="tbl"><thead><tr><th>Semt</th><th>Lider</th><th class="r">Senin sıran</th></tr></thead><tbody>';
    C().districts.forEach(d => { const dr = M.districtRanks(w, d.id), k = dr.findIndex(x => x.f.isPlayer); h += '<tr' + (k === 0 ? ' class="me"' : '') + '><td>' + esc(d.name) + '</td><td>' + (dr[0] ? esc(dr[0].f.name) : '—') + '</td><td class="r num">' + (k >= 0 ? '#' + (k + 1) : '—') + '</td></tr>'; });
    h += '</tbody></table><h3>Sezon bitse şunları alırdın</h3>';
    const lm = liveMedals();
    h += lm.length ? '<div class="medals">' + lm.map(m => '<div class="medal">' + medalSvg(m[2]) + '<div><b>' + esc(m[0]) + '</b><span>' + esc(m[1]) + '</span></div></div>').join('') + '</div>' : '<p class="note">Henüz madalya yok. Bir semtte birinci olmak en yakın hedef.</p>';
    return h + '<p class="note" style="margin-top:14px">Şehrin haberleri ve her pazar çıkan Liman Postası Gazete sekmesinde.</p>';
  }

  /* ---------- Liman Postası ---------- */
  const paperKey = w => (w.mode === 'egitim' ? 'e' : 's' + w.season) + ':' + (w.startMs || 0);

  function paperUnread(w) { if (!w || !w.paper || U.mode !== 'canli') return false; const r = ls('gazete') || {}; return r.k !== paperKey(w) || r.no < w.paper.no; }

  function paperSeen(w) { if (w && w.paper && U.mode === 'canli') ls('gazete', { k: paperKey(w), no: w.paper.no }); }

  function tabGazete() {
    const w = W(), z = w.paper, P = C().paper;
    let h = '';
    const kose = U.koseKutu ? U.koseKutu(w) : '';
    if (!z) h += kose + '<div class="empty">Liman Postası pazar sabahı çıkar. İlk sayı bu hafta kapanınca kapında.</div>';
    else {
      const ch = z.gold.prev ? z.gold.p / z.gold.prev - 1 : 0, mine = z.top.findIndex(x => x.me);
      h += '<article class="paper"><div class="pmast">' + esc(P.name) + '</div><div class="pmeta"><span>Sayı ' + z.no + '</span><span>Pazar, ' + esc(z.date) + '</span><span>Fiyatı ' + esc(P.price) + '</span></div>' + (P.motto ? '<div class="pmotto">' + esc(P.motto) + '</div>' : '');
      h += '<h3 class="phead">' + esc(z.head) + '</h3>' + (z.sub ? '<p class="psub">' + esc(z.sub) + '</p>' : '') + kose;
      h += '<div class="pcols"><section><h4>Kuyumcular Çarşısı</h4><p class="pgold"><b class="num">' + money(z.gold.p) + '</b> çeyrek <span class="' + (ch > 0.001 ? 'pos' : ch < -0.001 ? 'neg' : '') + '">' + (ch >= 0 ? '▲ ' : '▼ ') + pc1(Math.abs(ch)) + '</span></p><p>Alış ' + money(z.gold.ask) + ', bozdurma ' + money(z.gold.bid) + '. Banka faizi yıllık %' + Math.round(z.rate * 100) + '.</p></section>';
      h += '<section><h4>Hava</h4><p>' + esc(z.weather || 'Hava açık.') + '</p></section></div>';
      h += '<section><h4>Asayiş</h4>' + (z.robs.length ? '<ul>' + z.robs.map(r => '<li' + (r.me ? ' class="you"' : '') + '>' + esc(r.where) + ': ' + esc(r.name) + ', ' + money(r.loss) + ' nakit gitti.</li>').join('') + '</ul><p class="note">Emniyet uyarıyor: nakdi dükkânda biriktirmeyin.</p>' : '<p>Bu hafta soygun yok; emniyet müdürü memnun.</p>') + '</section>';
      h += '<section><h4>İhale ilanları</h4>' + (z.tenders.length ? '<ul>' + z.tenders.map(td => '<li><b>' + esc(td.name) + '</b>: ' + esc(D(td.d).name) + ', haftada ' + fmt(td.units) + ' adet, ' + td.weeks + ' hafta. ' + (td.left > 0 ? 'Son başvuru ' + td.left + ' hafta içinde.' : 'Son başvuru bu hafta!') + '</li>').join('') + '</ul>' : '<p>Bu hafta açık ihale yok.</p>') + '</section>';
      if (z.city.length) h += '<section><h4>Şehirden</h4><ul>' + z.city.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></section>';
      h += '<section><h4>Liman\'ın zenginleri</h4><table class="ptbl">' + z.top.map((x, i) => '<tr' + (x.me ? ' class="me"' : '') + '><td>' + (i + 1) + '.</td><td>' + firmMark(x) + esc(x.name) + '</td><td class="r num">' + tam(x.score) + '</td></tr>').join('') + '</table>' + (mine < 0 && z.you ? '<p class="note">Sen ' + z.you + '. sıradasın (' + z.of + ' şirket).</p>' : '') + '<p class="note">Sezon puanı: altın ve altına çevrilmemiş servetin yarısı.</p></section>';
      if (z.ads.length) h += '<section class="pads"><h4>Seri ilanlar</h4>' + z.ads.map(a => '<p>' + esc(a) + '</p>').join('') + '</section>';
      h += '</article>';
    }
    h += '<h3>Haber akışı</h3><ul class="news">';
    w.news.slice(0, 40).forEach(n => { h += '<li class="' + n.kind + '">' + esc(n.text) + '<small>' + esc(M.dateLabel(Math.min(n.t, C().WEEKS - 1))) + '</small></li>'; });
    return h + '</ul>';
  }

  Object.assign(U, { paperKey });
})();
