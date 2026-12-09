/* ============================================================
   LİMAN 1995 · ÇIRAKLIK
   Eğitim şehrinde, tur bazlı ve zorunlu. Necmi Usta oyuncuyu en iyi
   rotada tutar: üç sözleşmeli işle sektörleri tanır, üç maaşla kahve
   dükkânı açar, rakibe karşılık vermeyi ve büyümeyi öğrenir.
   Her adım: metin, sarı çerçeveli hedef ve bitiş koşulu.
   ============================================================ */
(function (root) {
  'use strict';
  root.LimanCiraklik = function (ui) {
    const M = root.LimanMotor;
    const W = () => ui.W();
    const P = () => M.player(W());
    const job = sid => () => { const o = W().jobs.find(j => j.sector === sid); return o ? 'button[data-act="job"][data-id="' + o.id + '"]' : '#weekBtn'; };
    const offer = sid => W().jobs.find(j => j.sector === sid) || P().job || { wage: 0, firmName: '' };
    const shopBtn = (did, act, v) => () => { const s = ui.myShop(did, 'kahve'); return s ? 'button[data-act="' + act + '"][data-id="' + s.id + '"][data-v="' + v + '"]' : '#weekBtn'; };
    const cafe = () => ui.myShop('kampus', 'kahve');
    const sec = () => M.SEC(W(), 'kahve');
    const emp = sid => W().shops.find(s => s.firm !== 'p' && s.sector === sid && s.lw);
    const fmt = ui.fmt, money = ui.money, tl2 = ui.tl2;

    return [
      { btn: 'Başlayalım', text: () => 'Hoş geldin evlat, ben Necmi Usta. Bu şehirde herkes işe başkasının yanında başlar: önce sözleşmeli çalışıp sektörleri içeriden göreceksin, üç dört maaşla kendi kahve dükkânını açacaksın. Burası eğitim şehri; zaman sen "Haftayı bitir" deyince akar. Asıl şehirde saat herkes için aynı işler.' },

      { tab: 'is', target: () => P().job ? '#weekBtn' : job('bufe')(), weekWhen: () => !!P().job, done: () => P().salaries >= 1,
        text: () => P().job ? 'İşe başladın. Haftayı bitir: maaşını al, büfenin içini gör.'
          : 'İş ilanlarına bak. İlk işin Sanayi\'deki Kardeşler Büfe\'de tezgâhtarlık: haftada ' + money(offer('bufe').wage) + '. "Başvur"a bas.' },

      { tab: 'is', target: () => P().job ? '#weekBtn' : job('kahve')(), weekWhen: () => !!P().job, done: () => P().salaries >= 2,
        text: () => {
          if (P().job) return 'Barista oldun. Haftayı bitir; kahvenin hangi saatte dolduğunu gör.';
          const e = emp('bufe');
          return 'İlk maaşın geldi. Kardeşler Büfe bu hafta ' + fmt(e ? e.lw.sold : 0) + ' kişiye tost sattı ve bilgi defterine ilk sayfa yazıldı. Şimdi kahveyi içeriden gör: Liman Kahvesi\'nde barista ol.';
        } },

      { tab: 'is', target: () => P().job ? '#weekBtn' : job('atari')(), weekWhen: () => !!P().job, done: () => P().salaries >= 3,
        text: () => {
          if (P().job) return 'Haftayı bitir; üçüncü maaşınla kahve dükkânının parası birikecek.';
          const e = emp('kahve');
          return 'Liman Kahvesi bu hafta ' + fmt(e ? e.lw.sold : 0) + ' fincan sattı; ' + (e ? e.staff : 3) + ' kişiyle en fazla ' + fmt((e ? e.staff : 3) * sec().cap) + ' kişiye bakabiliyor. Son işin Kampüs\'teki Galaksi Atari: öğrencilerin nerede takıldığını gör.';
        } },

      { target: '.plate[data-d="kampus"]', done: () => ui.sel() === 'kampus',
        text: () => 'Üç maaşla kasan ' + money(P().cash) + ' oldu; kahve dükkânı ' + money(sec().setup) + '. Nereye açalım? Kampüs\'te öğrenciler var ama kahve dükkânı yok. Haritada Kampüs\'e tıkla.' },

      { tab: 'semt', sel: 'kampus', target: 'button[data-act="open"][data-s="kahve"]', done: () => !!cafe(),
        text: () => 'Tabloda Kahve Dükkânı satırına bak: Kampüs\'te talep yüksek, rakip yok. "Fırsat" sütunu, bugünkü rakiplerle yeni bir dükkânın tahmini haftalık kârıdır. "Aç"a bas.' },

      { tab: 'soz', target: 'button[data-act="ctr"][data-s="kahve"][data-v="long"]', done: () => { const c = P().contracts.kahve; return !!(c && c.type === 'long' && c.ends > W().t); },
        text: () => 'Malzemeyi sözleşmesiz alırsan piyasadan %45 pahalıya gelir. 2 yıllık tedarik sözleşmesi imzala; en ucuzu bu ve bütün kahve dükkânların için geçerli.' },

      { target: '#weekBtn', week: true, text: () => 'Dükkânın açıldı. Haftayı bitir ve sağ üstteki haftalık rapora bak.' },

      { tab: 'dukkan', target: shopBtn('kampus', 'st', 1), done: () => { const s = cafe(); return !!s && s.staff >= 4; },
        onEnter: () => { const s = cafe(); ui.ctx.want = Math.round(Math.max(s.lw.desired, s.lw.sold)); ui.ctx.cap = s.lw.cap; ui.ctx.staff = s.lw.staff; ui.ctx.p0 = Math.round(s.profit); },
        text: () => 'Rapor ne diyor: bu hafta ' + fmt(ui.ctx.want) + ' kişi kahve istedi ama ' + ui.ctx.staff + ' kişiyle en fazla ' + fmt(ui.ctx.cap) + ' kişiye bakabildin; kalanlar evine döndü. Her çalışan haftada ' + fmt(sec().cap) + ' fincana bakar. Personeli 4\'e çıkar: + düğmesine iki kez bas.' },

      { target: '#weekBtn', week: true, text: () => 'Personel arttı, ücret de arttı. Haftayı bitir ve kârın nasıl değiştiğine bak.' },

      { tab: 'dukkan', target: shopBtn('kampus', 'pr', 1), done: () => { const s = cafe(); return !!s && s.price >= sec().ref * 1.04; },
        onEnter: () => { ui.ctx.p1 = Math.round(cafe().profit); },
        text: () => 'Dükkân artık kimseyi geri çevirmiyor: haftalık kâr ' + money(ui.ctx.p0) + ' → ' + money(ui.ctx.p1) + '. Şimdi fiyatı dene: + düğmesine bir kez bas, fiyat %5 artsın. Müşteri biraz azalır ama her fincandan daha çok kazanırsın. Hangisinin ağır bastığını rapor söyleyecek.' },

      { target: '#weekBtn', week: true, text: () => 'Haftayı bitir ve fiyatın etkisini rapordan oku.' },

      { target: '#weekBtn', week: true,
        onEnter: () => { const s = cafe(), m = M.marketShares(W(), 'kampus', 'kahve'); ui.ctx.shareBefore = Math.round(s.lw.sold / Math.max(1, m.D) * 100); ui.ctx.p2 = Math.round(s.profit); M.forceEntrant(W(), 'kampus', 'kahve', 'Poyraz Kahve'); },
        text: () => 'Fiyat artışı kaybettiğin müşteriyi ancak karşıladı: kâr ' + money(ui.ctx.p1) + ' → ' + money(ui.ctx.p2) + '. Asıl haber şu: kâr ettiğimizi gören Poyraz Kahve yanına açıldı, üstelik senden ucuz satıyor. Haritada Kampüs\'te yeni bir dükkân belirdi. Haftayı bitir ve ne olduğuna bak.' },

      { tab: 'semt', sel: 'kampus', target: '#shares', btn: 'Anladım',
        text: () => { const s = cafe(), m = M.marketShares(W(), 'kampus', 'kahve'), now = Math.round(s.lw.sold / Math.max(1, m.D) * 100); return 'Bu çubuk Kampüs\'teki kahve pastası. Poyraz gelince payın %' + ui.ctx.shareBefore + ' → %' + now + ', haftalık kârın ' + money(ui.ctx.p2) + ' → ' + money(s.profit) + ' oldu. Pazar dengesi budur: kâr görünen yere rakip gelir, pasta bölünür, fiyatlar iner. Şimdi karşılık verelim.'; } },

      { tab: 'soz', target: () => { const td = W().tenders.find(x => x.sector === 'kahve' && x.district === 'kampus' && x.state === 'open'); return td ? 'button[data-act="tender"][data-id="' + td.id + '"]' : '#weekBtn'; },
        onEnter: () => { M.forceTender(W(), 'kahve', 'kampus', 250, 26); },
        done: () => W().tenders.some(x => x.sector === 'kahve' && x.district === 'kampus' && x.state === 'active' && x.owner === 'p'),
        text: () => { const s = cafe(); return 'Önce boş kapasiteyi doldur: ' + s.staff + ' kişilik kadron ' + fmt(s.staff * sec().cap) + ' kişiye bakabilir ama haftada ' + fmt(s.lw.sold) + ' kişi geliyor. Kampüs kütüphanesi 26 hafta boyunca haftada 250 fincan istiyor, parası garantili. 6 hafta içinde almazsan rakip alır. "Al"a bas.'; } },

      { tab: 'dukkan', target: shopBtn('kampus', 'pr', -1), done: () => { const s = cafe(); return !!s && s.price <= sec().ref * 0.97; },
        text: () => { const s = cafe(), r = W().shops.find(x => x.district === 'kampus' && x.sector === 'kahve' && x.firm !== 'p'); return 'Poyraz ' + tl2(r ? r.price : sec().ref * 0.95) + '\'den satıyor, sen ' + tl2(s.price) + '\'den. Fiyatı piyasanın altına çek: − düğmesine iki kez bas. Müşteri geri gelir.'; } },

      { tab: 'dukkan', target: shopBtn('kampus', 'st', -1), done: () => { const s = cafe(); return !!s && s.staff === 3; },
        onEnter: () => { ui.ctx.fc = ui.forecast(cafe().id); },
        text: () => { const f = ui.ctx.fc || { sold: 0, tu: 250 }; return 'Şimdi kadroyu ayarla. Yeni fiyatla haftada ~' + fmt(f.sold) + ' müşteri ve ' + fmt(f.tu) + ' ihale fincanı bekleniyor, toplam ~' + fmt(f.sold + f.tu) + '. 3 kişi ' + fmt(3 * sec().cap) + ' kişiye bakar: kimse kapıdan dönmez, boşa maaş da ödemezsin. − düğmesine bir kez bas.'; } },

      { target: '#monthBtn', month: true, text: () => 'Rakibe karşılık verdin. Şimdi 4 hafta ileri sar ve kasanın dolmasını izle. Asıl şehirde bu dört hafta yaklaşık bir gün sürer.' },

      { tab: 'banka', target: 'button[data-act="dep"]', done: () => M.tillOf(W()) < 1,
        onEnter: () => { ui.ctx.till = Math.round(Math.min(M.tillOf(W()), P().cash)); },
        text: () => 'Kasan ' + money(P().cash) + ' oldu; bunun ' + money(ui.ctx.till) + '\'si dükkânın çekmecesinde nakit duruyor. Öğrenciler kahveyi nakit öder, ücret ve kira da çekmeceden çıkar; kalan kâr orada birikir ve soyguncuları çeker. Asıl şehirde ' + money(M.config().pay.robMin) + '\'nin üstü risktir. Kartla ödeyen olursa o para komisyonu kesilip bir hafta sonra bankaya yatar. Şimdi "Nakdi bankaya yatır"a bas; bedava.' },

      { tab: 'semt', sel: 'sahil', target: 'button[data-act="open"][data-s="kahve"]', done: () => !!ui.myShop('sahil', 'kahve'),
        onEnter: () => { const p = P(), need = sec().setup + 300 - p.cash; if (need > 0) { const a = M.borrow(W(), Math.ceil(need / 1000) * 1000); if (a) ui.toast('Necmi Usta bankayla konuştu: dükkân sahibi olduğun için ' + fmt(a) + ' ₺ kredi çekildi.'); } },
        text: () => 'Kasan ' + money(P().cash) + '. İkinci kahveni nereye açalım? Kampüs yazın boşalır, Sahil yazın patlar: ikisi birbirini dengeler. Şimdi kış, Sahil sakin; ilk haftalar az kazandırır ama yazın dört katına çıkar. Sahil\'de "Aç"a bas.' },

      { tab: 'dukkan', target: '#scaleBox', btn: 'Anladım',
        text: () => 'Büyümek bedava değil. 4. dükkândan sonra muhasebe, depo, müdür gibi genel giderler başlar ve hızlanır; büyük şirket daha yüksek ücret öder; kâr arttıkça vergi oranı yükselir. Bu grafik kaç dükkânda haftada ne ödeyeceğini gösterir. Dev rakiplerin de aynı yükü taşır; bu yüzden küçük ama doğru yerde duran da kazanır.' },

      { tab: 'banka', target: '#goldBox', btn: 'Anladım',
        text: () => 'Son bir şey: bu şehirde sıralama altınla yapılır. Kuyumcuda bir çeyrek bugün ' + money(M.goldPrice(W().t)) + '. Kazandığını altına çevirirsen puanın kilitlenir; parayı işte tutarsan büyür. Sezon bitince altına çevrilmemiş servetin yarısı sayılır. İkisini dengelemek senin işin; zamanlamayı iyi seçen öne geçer.' },

      { tab: 'gelisim', target: '#devBox', btn: 'Anladım',
        text: () => { const d = M.devSummary(W().dev); return 'Bu çıraklıkta ' + fmt(d.skills.reduce((a, s) => a + s.xp, 0)) + ' gelişim puanı topladın; unvanın "' + d.title + '". Becerilerin ve bilgi defterin bu tarayıcıda saklanır ve sezonlar boyunca seninle gelir. Etkileri küçük tutuldu: yeni sezona herkes eşite yakın başlar.'; } },

      { btn: 'Şehre çık', text: () => 'Çıraklık bitti. Asıl şehirde saat herkes için aynı akar: biri 14:20 diyorsa sende de 14:20\'dir. Bir oyun günü 45 dakika, bir hafta 5 saat 15 dakika sürer; gece dükkânlar kapanır, sabah açılır, sen yokken de sözleşmeler işler. Yine sözleşmeli işle başlarsın: buradaki para gelmez, öğrendiklerin gelir. Orada maaş yevmiye olarak her gün yatar; dükkânını açana kadar İş sekmesindeki ek iş panosu ve iş yerinde çıkan durumlar da seni bekler.' }
    ];
  };
})(typeof window !== 'undefined' ? window : globalThis);
