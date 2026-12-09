/* Arayüz · açılır pencereler (arayuz/pencereler.js)
   Sen yokken, sezon sonu, kılavuz.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { $, C, M, S, devStore, esc, logoSvg, ls, medalSvg, money, recordCareer, sgn, tam } = U;
  Object.assign(U, { showAway, showEnd, showGuide, summaryText });

  function showAway(snap) {
    const w = U.G, p = M.player(w), weeks = w.t - snap.t, hours = w.H - snap.H;
    const news = w.news.filter(n => n.H >= snap.H && n.kind !== 'city').slice(0, 6), al = w.alerts.filter(a => a.H >= snap.H).slice(0, 5);
    let h = '<h2 id="awayTitle">Sen yokken</h2><p class="sub">Liman\'da ' + (weeks >= 1 ? weeks + ' hafta' : hours + ' saat') + ' geçti' + (snap.at ? ' (gerçek ' + esc(S.duration(Date.now() - snap.at)) + ')' : '') + '. Saat herkes için aktı; sözleşmeler senin yerine işledi.</p>';
    const dsc = snap.score != null ? M.scoreOf(w, p) - snap.score : null;
    h += '<div class="kv"><div><span>Kasa</span><b class="num">' + sgn(Math.round(p.cash - snap.cash)) + '</b></div><div><span>Sezon puanı</span><b class="num">' + (dsc == null ? '—' : (dsc >= 0 ? '+' : '') + tam(dsc)) + '</b></div><div><span>Çekmecelerde nakit</span><b class="num">' + money(Math.min(M.tillOf(w), Math.max(0, p.cash))) + '</b></div><div><span>Yatan maaş</span><b class="num">' + (p.salaries - snap.sal) + '</b></div></div>';
    if (w.paper && (snap.t == null || w.paper.t > snap.t)) h += '<div class="away"><b>' + esc(C().paper.name) + ', sayı ' + w.paper.no + '</b><ul><li>' + esc(w.paper.head) + '</li></ul></div>';
    if (al.length) h += '<div class="away"><b>Önemli notlar</b><ul>' + al.map(a => '<li>' + esc(a.text) + '</li>').join('') + '</ul></div>';
    if (news.length) h += '<div class="away"><b>Gazetede</b><ul>' + news.map(n => '<li>' + esc(n.text) + '</li>').join('') + '</ul></div>';
    h += '<div class="acts" style="margin-top:16px"><button class="chunky" data-close="awayOv">Tamam</button></div>';
    $('#awayBody').innerHTML = h; $('#awayOv').hidden = false;
  }

  function showEnd() {
    const w = U.G, f = w.final; if (!f) return;
    recordCareer(w);
    const car = ls('kariyer') || { seasons: {} }, d = M.devSummary(devStore()), p = M.player(w);
    let h = '<h1 id="endTitle">' + (f.bankrupt ? 'İflas' : 'Sezon ' + w.season + ' kapandı') + '</h1><p class="sub">' + (f.bankrupt ? 'Kepenkler indi. Banka her şeyi aldı; madalyaların ve becerilerin duruyor.' : C().startYear + '–' + (C().startYear + C().years - 1) + ' çağı bitti. Ekonomi sıfırlanıyor; madalyalar, profil kartı ve kişisel gelişim kalıyor.') + '</p>';
    h += '<div class="kv"><div><span>Şehir sırası</span><b class="num">#' + f.cityRank + ' / ' + f.of + '</b></div><div><span>Sezon puanı</span><b class="num">' + tam(f.score || 0) + '</b></div><div><span>Kasadaki altın</span><b class="num">' + tam(f.gold || 0) + '</b></div><div><span>Madalya</span><b class="num">' + f.medals.length + '</b></div></div>';
    if (f.nw) h += '<p class="note">Altına çevrilmemiş servetin ' + money(f.nw) + ' idi; ' + (f.nw > 0 ? 'yarısı' : 'tamamı') + ' puana sayıldı (' + tam((f.score || 0) - (f.gold || 0)) + ').</p>';
    h += f.medals.length ? '<div class="medals" style="margin-top:12px">' + f.medals.map(m => '<div class="medal">' + medalSvg(m.id === 'city1') + '<div><b>' + esc(m.title) + '</b><span>' + esc(m.sub) + '</span></div></div>').join('') + '</div>' : '<p class="note">Bu sezon madalya çıkmadı. Bir semtte birinci olmak en kolay başlangıç.</p>';
    const all = []; Object.keys(car.seasons).forEach(k => (car.seasons[k].medals || []).forEach(m => all.push(Object.assign({ season: k }, m))));
    h += '<div class="pcard"><h3><span class="pmark big">' + logoSvg(p.logo, 20) + '</span>' + esc(p.name) + '</h3><div class="t">' + esc(d.title) + ', beceri seviyesi ' + d.total + ', ' + Object.keys(car.seasons).length + ' sezon</div>' + (all.length ? '<div class="medals">' + all.slice(-8).reverse().map(m => '<div class="medal">' + medalSvg(m.id === 'city1') + '<div><b>' + esc(m.title) + '</b><span>Sezon ' + m.season + ', ' + esc(m.sub) + '</span></div></div>').join('') + '</div>' : '<div style="font-size:13.5px;opacity:.8">Kartın boş; ilk madalya bir sonraki sezonda.</div>') + '</div>';
    h += '<div class="acts" style="margin-top:18px"><button class="chunky" data-end="new">Yeni sezona geç</button><button class="chunky lite" data-end="copy">Özeti kopyala</button></div><div id="copyOut"></div>';
    $('#endBody').innerHTML = h; $('#endOv').hidden = false;
  }

  function showGuide() {
    const A = C().A, P = S.params();
    const sec = [
      ['Saat herkes için aynı', (P.test ? 'Test dünyası ' : 'Sezon 1 ') + S.realDate(P.start) + ' anında başladı; her sezon ' + A.sezonGun + ' gün sürer. Her tarayıcı geçen gerçek süreyi oyun saatine çevirir: bir oyun saati yaklaşık ' + S.duration(P.msPerHour) + ', bir oyun günü ' + S.duration(P.msPerHour * 24) + ', bir hafta ' + S.duration(P.msPerHour * 168) + '. Sen yokken de saat akar; yevmiyeler yatar, sözleşmeler işler.'],
      ['Harita', 'Sürükleyerek şehri kaydır; sağ tıkla ya da iki parmakla döndür; tekerlekle ya da iki parmakla yakınlaş. Sağ üstteki düğmeler de aynı işi yapar, ⌂ bütün şehri gösterir. Bir semte tıklayınca ayrıntıları açılır. Gece dükkânların vitrini yanar, kapanış saatinde kepenk iner; saat kulesi herkesin gördüğü oyun saatini gösterir. Bilgisayarın zorlanırsa menüden ya da 2D düğmesinden klasik haritaya geçebilirsin.'],
      ['Herkes çalışarak başlar', 'Şehre sözleşmeli çalışan olarak girersin. İlanlardan birine başvur; yevmiye her oyun günü 00:00\'da yatar. Her yeni sektör bilgi defterine bir sayfa ekler. Dükkânını açana kadar İş sekmesinde iki şey daha var: iş yerinde her gün çıkan bir durum (cevabın puan, prim ya da zam getirir) ve herkes için aynı olan ek iş panosu (günde ' + C().gigs.perDay + ' kısa iş). Genelde 3-4 haftalık maaşla kahve dükkânını açacak para birikir; ek işler bunu kısaltır. Sözleşmeli iş bir başlangıçtır: birikimin ' + money(C().jobs.cap) + '\'yi geçince yeni ilan gelmez.'],
      ['Altın ve sıralama', 'Şehir sıralaması altınla yapılır. Kazandığını Banka sekmesindeki kuyumcuda çeyrek altına çevirebilirsin; sıralamada tam altın görünür (1 tam = ' + C().gold.perTam + ' çeyrek). Sezon puanı, elindeki altın ile altına çevrilmemiş servetinin yarısıdır; sezon bitince bu hesap kesinleşir, borç tam düşülür. Altının fiyatı herkes için aynıdır, kuyumcu alırken pahalı satar (makas %' + Math.round(C().gold.spread * 100) + '). Parayı işte tutmak büyütür, altına çevirmek puanı kilitler.'],
      ['Nakit, kart ve soygun', 'Müşterinin bir kısmı nakit, bir kısmı kartla öder; kart payı semte ve yıla göre artar. Kart parası komisyonu kesilip bir hafta sonra yatar; POS cihazı olmayan dükkân kartlı müşterinin bir kısmını kaybeder. Nakit dükkânın çekmecesinde birikir: ' + money(C().pay.robMin) + '\'nin üstündeki korumasız nakit soyguncuları çeker, risk en çok Sanayi\'de. Bankaya yatırmak bedava; çelik kasa ilk ' + money(C().pay.safeCap) + '\'yi korur, para nakliyesi nakdi her gün toplar, müdür hafta kapanışında yatırır.'],
      ['Liman Postası', 'Her pazar sabahı gazetenin yeni sayısı çıkar: haftanın manşeti, altın fiyatı, soygunlar, ihaleler, yeni rakipler ve şehrin en zenginleri. Herkes aynı gazeteyi okur.'],
      ['Bir saat nasıl geçer', 'Her saat semtteki talep, o saatin yoğunluğuna göre açık dükkânlara dağılır: büfe sabah ve öğlen, video akşam, internet kafe gece dolar. Fiyatı düşük, kalitesi yüksek, markası bilinen dükkân daha çok müşteri çeker. Dükkân doluysa fazla müşteri rakibe gider ya da vazgeçer.'],
      ['Pazar dengesi', 'Kâr görünen pazara rakip gelir ve pasta bölünür. Ucuz kurulan işe rakip daha çabuk gelir. Büyüdükçe genel gider (4. dükkândan sonra), ücret baskısı ve vergi oranı artar; tekel kalıcı olmaz.'],
      ['Sözleşmeler ve dikkat', 'Tedarik sözleşmesi bitince mal %45 pahalı gelir; bitmeden 8, 4 ve 1 hafta önce haber verilir. İhaleler garantili satış getirir: açık ihaleyi 6 hafta içinde almazsan rakip alır.'],
      ['Dükkân satışı', 'Dükkân yalnızca 4 haftalık açık artırmayla satılır; en yüksek teklif kazanır, son dakika teklifi süreyi uzatır. Kapatırsan ekipman yarı fiyatına gider.'],
      ['Çağlar ve olaylar', 'Atari 1995\'te zirvede, sonra söner. İnternet kafe 1997\'de, GSM 1998\'de açılır. 2001\'de büyük kriz var. Olaylar gazetede duyurulur.'],
      ['Danışman', 'Bir dükkân 2 hafta üst üste zarar ederse Danışman sebebini söyler. Kasa 10 haftadan kısa sürede bitecekse de uyarır.'],
      ['Kişisel gelişim', 'Satış, Pazarlık ve Yönetim becerileri çalıştıkça ve yönettikçe gelişir; etkileri küçüktür ve sezonlar boyunca kalır. Unvanın profil kartında görünür.'],
      ['Sezon sonu', 'Sezon bitince ekonomi sıfırlanır; madalyalar, profil kartı ve gelişim kalır. Yeni sezon hemen başlar.']
    ];
    $('#guideBody').innerHTML = '<div class="guide"><h2 id="guideTitle">Kılavuz</h2><p class="sub">90\'ların kalın oyun kılavuzlarının ince hali.</p>' + sec.map(x => '<h3>' + esc(x[0]) + '</h3><p>' + esc(x[1]) + '</p>').join('') + '<div class="acts"><button class="chunky" data-close="guideOv">Kapat</button></div></div>';
    $('#guideOv').hidden = false;
  }

  function summaryText() { const f = U.G.final, p = M.player(U.G); return 'Liman 1995, Sezon ' + U.G.season + ': ' + p.name + ' şehirde #' + f.cityRank + '/' + f.of + ', sezon puanı ' + tam(f.score || 0) + ' altın' + (f.medals.length ? '. Madalyalar: ' + f.medals.map(m => m.title + (m.sub ? ' (' + m.sub + ')' : '')).join(', ') : '') + '.'; }
})();
