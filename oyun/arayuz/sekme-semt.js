/* Arayüz · Semt sekmesi (arayuz/sekme-semt.js)
   Semt bilgisi, pazar payları, dükkân açma, ölçek kutusu.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { D, M, W, esc, fmt, hoursTxt, money, secIcon, tl2, trendOf } = U;
  Object.assign(U, { sharesBox, tabSemt, scaleBox });

  function sharesBox(did) {
    const w = W(), secs = M.allSectors(w).filter(sec => w.shops.some(s => s.district === did && s.sector === sec.id));
    if (!secs.length) return '<div id="shares"><h3>Pazar payları</h3><p class="note">Bu semtte henüz dükkân yok: bütün pasta boşta.</p></div>';
    let h = '<div id="shares"><h3>Pazar payları (geçen hafta)</h3><p class="note" style="margin-top:-4px">Her çubuk bir pazarın haftalık talebi. Renkler dükkânların aldığı müşteri; çizgili kısım karşılanamayan ya da vazgeçen talep.</p>';
    secs.forEach(sec => {
      const m = M.marketShares(w, did, sec.id), tot = Math.max(1, m.D);
      h += '<div class="share"><div class="shead"><span class="sec">' + secIcon(sec) + esc(sec.name) + '</span><span class="note num">talep ' + fmt(m.D) + '/hf</span></div>';
      h += '<div class="sbar">' + m.list.map(x => '<i style="width:' + (x.sold / tot * 100).toFixed(1) + '%;background:' + x.f.color + '" title="' + esc(x.f.name) + ': ' + fmt(x.sold) + ' müşteri"></i>').join('') + '</div>';
      h += '<div class="slg">' + m.list.slice(0, 4).map(x => '<span' + (x.f.isPlayer ? ' class="me"' : '') + '><b style="background:' + x.f.color + '"></b>' + esc(x.f.name) + ' %' + Math.round(x.sold / tot * 100) + ', ' + tl2(x.price) + '</span>').join('') + (m.lost > 1 ? '<span>boşta %' + Math.round(m.lost / tot * 100) + '</span>' : '') + '</div></div>';
    });
    return h + '</div>';
  }

  function tabSemt() {
    const w = W(), d = D(U.sel), p = M.player(w);
    const wage = Math.round(M.wageRate(w, d, p, w.shops.filter(s => s.district === d.id).reduce((a, s) => a + s.staff, 0)));
    const sea = d.season === 'summer' ? 'Yazın talep %60 artar, kışın düşer' : d.season === 'school' ? 'Yaz tatilinde öğrenciler gider' : 'Mevsimden etkilenmez';
    let h = '<h2>' + esc(d.name) + '</h2><p class="lede">' + esc(d.desc) + '</p>';
    h += '<div class="chips"><span class="chip">Kira <b class="num">' + money(M.rentOf(w, d)) + '</b>/hf</span><span class="chip">Ücret <b class="num">' + money(wage) + '</b>/kişi</span><span class="chip">' + sea + '</span></div>';
    h += '<table class="tbl stack"><thead><tr><th>Sektör</th><th class="r">Talep/hf</th><th>Fırsat</th><th></th></tr></thead><tbody>';
    M.allSectors(w).forEach(sec => {
      const locked = w.t < sec.unlock, mk = w.market[d.id + ':' + sec.id];
      const shops = w.shops.filter(s => s.district === d.id && s.sector === sec.id), mine = shops.filter(s => s.firm === 'p').length;
      const avgP = shops.length ? M.avg(shops.map(s => s.price)) : sec.ref;
      const est = locked ? null : M.marketEstimate(w, d, sec, 3);
      const opp = est == null ? '<span class="opp d">—</span>' : est > 1500 ? '<span class="opp y">Yüksek</span>' : est > 600 ? '<span class="opp o">Orta</span>' : est > 0 ? '<span class="opp d">Düşük</span>' : '<span class="opp k">Kötü</span>';
      const why = M.canOpen(w, d.id, sec.id);
      h += '<tr' + (mine ? ' class="me"' : '') + '><td data-l="Sektör"><span class="sec">' + secIcon(sec) + esc(sec.name) + trendOf(sec) + '</span><span class="why">' + shops.length + ' dükkân' + (mine ? ' (' + mine + ' senin)' : '') + ', ort. ' + tl2(avgP) + ', açık ' + hoursTxt(sec) + '</span></td>';
      h += '<td class="r num" data-l="Talep/hf">' + (locked ? M.yearOf(sec.unlock) + '\'de' : fmt(mk ? mk.D : 0)) + '</td><td data-l="Fırsat">' + opp + '</td>';
      h += '<td class="r" data-l=""><button class="btn sm" data-act="open" data-s="' + sec.id + '" data-k="open-' + sec.id + '"' + (why ? ' disabled' : '') + '>Aç, ' + fmt(sec.setup) + ' ₺</button>' + (why && !locked ? '<span class="why">' + esc(why) + '</span>' : '') + '</td></tr>';
    });
    h += '</tbody></table><p class="note">Fırsat: 3 kişilik yeni bir dükkânın bugünkü rakiplerle tahmini haftalık kârı; mevsimi ve gelecek rakibi hesaba katmaz. ↗ yükselen, ↘ sönen dalga.</p>';
    h += sharesBox(d.id);
    const tds = w.tenders.filter(td => td.district === d.id && (td.state === 'open' || (td.state === 'renewal' && td.owner === 'p')));
    if (tds.length) h += '<h3>Bu semtteki ihaleler</h3>' + tds.map(U.tenderCard).join('');
    if (U.mode === 'canli') {
      h += '<h3>Aklındaki işi kur</h3>';
      h += U.sample && U.tabHayal ? '<p class="note">Ne açmak istediğini yaz; yapay zekâ işin pazarını ve dönemdeki seyrini tasarlar, motor sayıları denetler. Bu sezon ' + (w.yz ? w.yz.kartHak : 8) + ' yeni kart hakkın var.</p><button class="btn alt" data-yz="kart" data-k="yz-semt-kart">Yeni iş kur</button>' : '<p class="note">Yapay zekâyla yeni iş kurmak şimdilik yalnız Claude içindeki önizlemede çalışır; hesap sistemiyle birlikte gelecek.</p>';
    }
    return h;
  }

  function scaleBox(n) {
    const w = W(), max = M.overheadOf(12), p = M.player(w), lw = p.lastWk || {};
    let h = '<div class="scale" id="scaleBox"><div class="lbl">Ölçek maliyeti: dükkân sayısına göre haftalık genel gider</div><div class="bars">';
    for (let k = 1; k <= 12; k++) { const v = M.overheadOf(k, w); h += '<div class="sb' + (k === n ? ' on' : '') + '" title="' + k + ' dükkân: ' + money(v) + '/hf"><i style="height:' + Math.max(2, v / max * 74).toFixed(0) + 'px"></i><span>' + k + '</span></div>'; }
    return h + '</div><p class="note" style="margin:4px 0 0">İlk 3 dükkân genel gidersizdir. 6 dükkânda ' + money(M.overheadOf(6, w)) + ', 10 dükkânda ' + money(M.overheadOf(10, w)) + ' haftada ödersin; büyük şirket ayrıca daha yüksek ücret verir. Vergi oranın şu an %' + Math.round((lw.taxRate || 0.15) * 100) + '; yıllık kâr arttıkça %45\'e kadar çıkar.</p></div>';
  }
})();
