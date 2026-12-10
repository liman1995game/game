/* Arayüz · Dükkânlar ve Sözleşme sekmeleri (arayuz/sekme-dukkan.js)
   Haftalık defter, dükkân kartları (nakit, POS, çelik kasa), ihaleler ve tedarik.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { C, D, M, QN, S, W, esc, fmt, insideSvg, money, pc1, scaleBox, secIcon, sgn, tl2 } = U;
  Object.assign(U, { tabDukkan, tillShown, cashLine, realOf, tenderCard, tabSoz });

  /* yapay zekâ kartının kendi ayar adı (örneğin fiyat yerine "Bardak fiyatı") */
  const et = (sec, k, d) => (sec.yz && sec.yz.etiket && sec.yz.etiket[k]) || d;

  const plRow = (label, v, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + label + '</td><td class="num ' + (v < 0 ? 'neg' : '') + '">' + money(v) + '</td></tr>';

  function tabDukkan() {
    const w = W(), p = M.player(w), mine = M.shopsOf(w, 'p');
    let h = '<h2>Dükkânlar</h2>';
    if (!mine.length) return h + '<div class="empty">Henüz dükkânın yok.<br>İş sekmesinde maaş biriktir, sonra Semt sekmesinden "Aç"a bas.</div>' + scaleBox(0);
    const lw = p.lastWk;
    if (lw && lw.n != null) {
      h += '<p class="lede">Geçen haftanın defteri' + (U.mode === 'canli' ? '; bu hafta şimdiye kadar dükkân kârı ' + sgn(Math.round(p.wk.shopProfit || 0)) : '') + '.</p><table class="pl">';
      h += plRow('Dükkânların toplam kârı (kira, ücret, mal, POS ve kart komisyonu sonrası)', lw.shopProfit || 0) + plRow('Genel gider (' + lw.n + ' dükkân)', -(lw.overhead || 0)) + plRow('Radyo reklamı', -(p.ads || 0));
      if (lw.mgr) h += plRow('Müdür maaşı', -lw.mgr);
      if (lw.nak) h += plRow('Para nakliyesi', -lw.nak);
      if (lw.interest) h += plRow('Kredi faizi', -lw.interest);
      if (lw.fines) h += plRow('İhale cezaları', -lw.fines);
      h += plRow('Vergi (%' + Math.round((lw.taxRate || 0.15) * 100) + ')', -(lw.tax || 0));
      if (lw.robbed) h += plRow('Soygun', -lw.robbed);
      if (lw.salary) h += plRow('Sözleşmeli maaş', lw.salary);
      h += plRow('Net', lw.net || 0, 'tot') + '</table>';
      if (lw.comm) h += '<p class="note" style="margin:-4px 0 10px">Bu hafta kart komisyonu ' + money(lw.comm) + '; dükkân kârından düşüldü. Kart parası bir hafta sonra bankaya yatar.</p>';
    } else h += '<p class="lede">İlk hafta kapanınca defter burada görünür.' + (U.mode === 'canli' ? ' Bu hafta şimdiye kadar dükkân kârı ' + sgn(Math.round(p.wk.shopProfit || 0)) + '.' : '') + '</p>';
    h += scaleBox(mine.length);
    mine.forEach(s => {
      const sec = M.SEC(w, s.sector), d = D(s.district), a = s.auction, L = s.lw;
      const prof = M.avg(s.profitHist), sup = M.supplyFactor(w, p, sec.id), m = M.marketShares(w, s.district, s.sector);
      const share = L && m.D > 0 ? Math.round(L.sold / m.D * 100) : 0;
      h += '<div class="card me' + (s.frozen ? ' frz' : '') + '"><div class="chead"><div><span class="sec">' + secIcon(sec) + esc(d.name) + ', ' + esc(sec.name) + '</span>';
      h += '<span class="thought">"' + esc(s.thought || 'Yeni açılmış, bir bakalım!') + '"</span></div><div class="num" style="text-align:right;font-size:13px;color:var(--mut)">Değer<br><b style="color:var(--ink);font-size:15px">' + money(M.shopValue(w, s)) + '</b></div></div>';
      h += insideSvg(w, s, sec);
      const now = U.mode === 'canli' ? '<div><span>Bu saat</span><b class="num">' + fmt((s.hSold || 0) + (s.hTU || 0)) + ' müşteri</b><span class="' + ((s.hProfit || 0) < 0 ? 'neg' : 'pos') + '">' + sgn(Math.round(s.hProfit || 0)) + '</span></div>' : '';
      h += '<div class="kv">' + now + '<div><span>Geçen hafta</span><b class="num">' + (L ? fmt(L.sold + L.tenderUnits) + ' / ' + fmt(L.cap) : '—') + '</b><div class="ubar"><i style="width:' + Math.min(100, Math.round((L ? L.util : 0) * 100)) + '%"></i></div></div><div><span>Pazar payı</span><b class="num">%' + share + '</b><span>' + Math.max(0, m.list.length - 1) + ' rakip</span></div><div><span>Kâr (13 hf ort.)</span><b class="num ' + (prof < 0 ? 'neg' : 'pos') + '">' + money(prof) + '</b></div>' + (U.mode === 'canli' ? '' : '<div><span>Tedarik</span><b>' + (sup > 1.3 ? '<span class="neg">Yok, +%45</span>' : sup > 1.03 ? 'Kısa' : 'Uzun') + '</b></div>') + '</div>';
      if (L && prof < 0 && s.profitHist.length >= 2) h += '<div class="advbox"><b>Danışman:</b> ' + esc(M.diagnose(w, s)) + '</div>';
      h += cashLine(w, s);
      if (a) {
        h += '<p style="margin:6px 0"><b>Açık ihalede.</b> ' + (a.highFirm ? 'En yüksek teklif <b class="num">' + money(a.high) + '</b> (' + esc(a.bids[0].firm) + ')' : 'Henüz teklif yok') + ', ' + Math.max(0, a.ends - w.t) + ' hafta kaldı. Varlıklar donduruldu.</p>';
        if (a.bids.length) h += '<div class="note">' + a.bids.slice(0, 4).map(b => esc(b.firm) + ': ' + money(b.amount) + (b.ext ? ' (son dakika, süre uzadı)' : '')).join('; ') + '</div>';
      } else {
        h += '<div class="ctrls"><div><span class="lbl">' + esc(et(sec, 'fiyat', 'Fiyat')) + ' (piyasa ' + tl2(sec.ref) + ')</span><div class="step"><button data-act="pr" data-id="' + s.id + '" data-v="-1" data-k="pr-' + s.id + '-m" aria-label="Fiyatı düşür">−</button><b class="num">' + tl2(s.price) + '</b><button data-act="pr" data-id="' + s.id + '" data-v="1" data-k="pr-' + s.id + '-p" aria-label="Fiyatı artır">+</button></div></div>';
        h += '<div><span class="lbl">' + esc(sec.yz ? sec.yz.rol : 'Personel') + ' (kişi başı ' + fmt(sec.cap) + (sec.yz && sec.yz.model === 'sozlesme' ? ' birim' : ' müşteri') + '/hf' + (sec.wageF > 1 ? ', ücret ×' + String(sec.wageF).replace('.', ',') : '') + ')</span><div class="step"><button data-act="st" data-id="' + s.id + '" data-v="-1" data-k="st-' + s.id + '-m" aria-label="Personel azalt">−</button><b class="num">' + s.staff + ' kişi</b><button data-act="st" data-id="' + s.id + '" data-v="1" data-k="st-' + s.id + '-p" aria-label="Personel artır">+</button></div></div>';
        h += '<div><span class="lbl">' + esc(et(sec, 'kalite', 'Kalite')) + '</span><div class="qseg">' + [1, 2, 3].map(q => '<button data-act="q" data-id="' + s.id + '" data-v="' + q + '" data-k="q-' + s.id + '-' + q + '" aria-pressed="' + (s.quality === q) + '">' + QN[q] + '</button>').join('') + '</div></div></div>';
        h += '<div class="acts"><button class="btn alt sm" data-act="auc" data-id="' + s.id + '" data-k="auc-' + s.id + '">Açık ihaleye çıkar</button><button class="btn alt sm" data-act="close" data-id="' + s.id + '" data-k="close-' + s.id + '">' + (U.confirmClose === s.id ? 'Emin misin? Ekipman yarı fiyatına gider' : 'Kapat') + '</button></div>';
      }
      if (U.mudKutu) h += U.mudKutu(w, s, sec);
      h += '</div>';
    });
    return h;
  }

  /* dükkânın nakit durumu: çekmecedeki para, soygun riski, kart payı, POS ve çelik kasa */
  function tillShown(w, s) { const T = M.tillOf(w), cap = Math.max(0, M.player(w).cash), v = Math.max(0, s.till || 0); return T > cap && T > 0 ? v * cap / T : v; }

  function cashLine(w, s) {
    const p = M.player(w), P = C().pay, till = tillShown(w, s), ex = Math.max(0, till - (s.safe ? P.safeCap : 0)), risk = M.robChance(w, s, ex), cs = M.cardShare(w, s.district, s.quality, s.sector);
    let h = '<div class="cashl"><span>Çekmecede <b class="num">' + money(till) + '</b> nakit</span><span>Soygun riski <b class="' + (risk > 0.01 ? 'neg' : '') + '">' + (risk > 0 ? pc1(risk) + '/hf' : 'yok') + '</b></span><span>Kartla ödemek isteyen <b>' + pc1(cs) + '</b></span></div>';
    if (s.auction) return h;
    h += '<div class="acts cashacts"><label class="chk sm"><input type="checkbox" data-act="pos" data-id="' + s.id + '" data-k="pos-' + s.id + '"' + (s.pos ? ' checked' : '') + '><span>POS cihazı: kart kabul et<small>' + money(P.posRent) + '/hf kira, komisyon ' + pc1(M.commRate(w)) + '. Yoksa kartlı müşterinin ' + pc1(P.noPos) + '\'i vazgeçer.</small></span></label>';
    h += s.safe ? '<span class="tagok">Çelik kasa var: ilk ' + money(P.safeCap) + ' güvende</span>' : '<button class="btn alt sm" data-act="safe" data-id="' + s.id + '" data-k="safe-' + s.id + '"' + (p.cash < P.safePrice ? ' disabled' : '') + '>Çelik kasa al, ' + money(P.safePrice) + '</button>';
    return h + '</div>';
  }

  function realOf(weeks) { return U.mode === 'canli' && U.clk ? ' (~' + S.duration(weeks * 168 * U.clk.msPerHour) + ')' : ''; }

  function tenderCard(td) {
    const w = W(), sec = M.SEC(w, td.sector), d = D(td.district);
    const hasShop = w.shops.some(s => s.firm === 'p' && s.district === td.district && s.sector === td.sector), left = td.deadline - w.t;
    let h = '<div class="card"><div class="chead"><div><span class="sec">' + secIcon(sec) + esc(td.name) + '</span><div class="note">' + esc(d.name) + ', ' + esc(sec.short) + ', haftada ' + fmt(td.units) + ' adet × ' + tl2(td.price) + ', ' + td.weeks + ' hafta' + esc(realOf(td.weeks)) + '</div></div>';
    if (td.state === 'open' || td.state === 'renewal') h += '<div style="text-align:right"><button class="btn sm' + (left <= 2 ? ' tom' : '') + '" data-act="tender" data-id="' + td.id + '" data-k="td-' + td.id + '"' + (hasShop ? '' : ' disabled') + '>' + (td.state === 'renewal' ? 'Yenile' : 'Al') + '</button><span class="why">' + left + ' hafta kaldı' + esc(realOf(left)) + '</span></div>';
    else if (td.state === 'active') h += '<div class="num" style="text-align:right"><b>Senin</b><br><span class="note">' + Math.max(0, td.ends - w.t) + ' hafta</span></div>';
    else if (td.state === 'npc') h += '<div style="text-align:right" class="note">' + esc(M.firm(w, td.owner).name) + '<br>' + Math.max(0, td.ends - w.t) + ' hafta</div>';
    h += '</div>';
    if (!hasShop && (td.state === 'open' || td.state === 'renewal')) h += '<span class="why">Almak için ' + esc(d.loc) + ' ' + esc(sec.short) + ' dükkânın olmalı.</span>';
    return h + '</div>';
  }

  function tabSoz() {
    const w = W(), p = M.player(w);
    let h = '<h2>Sözleşmeler</h2><p class="lede">Tedarik sözleşmesi takip ister: biterse malı piyasadan %45 pahalı alırsın. 2 yıllık en ucuzu, 6 aylık %6 pahalı.</p>';
    const secs = M.allSectors(w).filter(sec => w.shops.some(s => s.firm === 'p' && s.sector === sec.id));
    if (!secs.length) h += '<div class="empty">Dükkân açınca tedarik sözleşmelerin burada görünür.</div>';
    else {
      h += '<table class="tbl stack"><thead><tr><th>Sektör</th><th>Durum</th><th></th></tr></thead><tbody>';
      secs.forEach(sec => {
        const c = p.contracts[sec.id], ok = c && c.ends > w.t, left = ok ? c.ends - w.t : 0;
        const st = ok ? (c.type === 'long' ? '2 yıllık' : '6 aylık (+%6)') + ', <b class="num' + (left <= 8 ? ' neg' : '') + '">' + left + ' hafta kaldı</b>' + esc(realOf(left)) : '<b class="neg">Yok: piyasa +%45</b>';
        h += '<tr><td data-l="Sektör"><span class="sec">' + secIcon(sec) + esc(sec.name) + '</span></td><td data-l="Durum">' + st + '</td><td class="r" data-l=""><button class="btn sm" data-act="ctr" data-s="' + sec.id + '" data-v="long" data-k="ctr-' + sec.id + '-l">2 yıllık</button> <button class="btn alt sm" data-act="ctr" data-s="' + sec.id + '" data-v="short" data-k="ctr-' + sec.id + '-s">6 aylık</button></td></tr>';
      });
      h += '</tbody></table>';
    }
    const open = w.tenders.filter(td => td.state === 'open' || (td.state === 'renewal' && td.owner === 'p'));
    const mineT = w.tenders.filter(td => td.state === 'active'), npc = w.tenders.filter(td => td.state === 'npc');
    h += '<h3>Açık ihaleler</h3>' + (open.length ? open.map(tenderCard).join('') : '<p class="note">Şu an açık ihale yok. Yenileri gazetede ve raporda duyurulur.</p>');
    if (mineT.length) h += '<h3>Senin yürüttüklerin</h3>' + mineT.map(tenderCard).join('');
    if (npc.length) h += '<h3>Rakiplerin yürüttükleri</h3>' + npc.slice(0, 5).map(tenderCard).join('') + '<p class="note">Süresi bitince yeniden ihaleye çıkar; o zaman kapabilirsin.</p>';
    return h;
  }

  Object.assign(U, { plRow });
})();
