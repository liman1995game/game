/* Arayüz · üst çubuk ve rapor (arayuz/ust.js)
   Kasa, altın, sıra, saat; haftalık rapor ve uyarılar.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { $, C, D, M, S, W, esc, fmt, money, sgn, tam, tl2 } = U;
  let lastShake = -1;
  Object.assign(U, { renderTop, renderClock, reportLines, fmtWeeks, renderReport });

  /* ---------- üst çubuk ---------- */
  function renderTop() {
    const w = W(); if (!w) return;
    const p = M.player(w), ranks = M.cityRanks(w), r = ranks.findIndex(x => x.f.isPlayer) + 1;
    const edu = U.mode === 'egitim';
    $('#brandSub').textContent = edu ? 'Eğitim şehri, çıraklık' : 'Sezon ' + w.season + ', ' + C().startYear + '–' + (C().startYear + C().years - 1);
    $('#hCash').textContent = money(p.cash);
    $('#hGold').textContent = tam(p.gold || 0);
    /* dükkânı olmayan için bu haftanın yevmiye + ek iş geliri */
    const wkp = edu ? (p.lastWk ? p.lastWk.net : 0) : Math.round(M.shopsOf(w, 'p').length ? (p.wk.shopProfit || 0) : (p.wk.net || 0));
    $('#hNetL').textContent = edu ? 'Geçen hafta' : 'Bu hafta';
    const hn = $('#hNet'); hn.textContent = (edu && !p.lastWk) ? '—' : sgn(Math.round(wkp)); hn.className = 'num ' + (wkp > 0 ? 'up' : wkp < 0 ? 'down' : '');
    $('#hRank').textContent = '#' + r + ' / ' + ranks.length;
    $('#weekBtn').hidden = !edu; $('#monthBtn').hidden = !edu; $('#weekClose').hidden = edu;
    $('#weekBtn').disabled = w.over; $('#monthBtn').disabled = w.over || (U.tut.on && !(U.TUT[U.tut.i] && U.TUT[U.tut.i].month));
    const k = w.news.length + ':' + (w.news[0] && w.news[0].text), tk = $('#ticker');
    if (tk.dataset.k !== k) { tk.dataset.k = k; tk.innerHTML = w.news.slice(0, 7).map(n => '<b>' + esc(M.dateLabel(Math.min(n.t, C().WEEKS - 1))) + '</b>' + esc(n.text)).join('<span style="opacity:.4;margin:0 14px">|</span>'); }
    const d = M.devSummary(w.dev);
    $('#devChip').textContent = d.title; $('#devChip').title = 'Gelişim: toplam beceri seviyesi ' + d.total;
    renderClock();
    document.querySelectorAll('#tabs button').forEach(b => { b.setAttribute('aria-selected', String(b.dataset.tab === U.tab)); });
    const urgent = w.alerts.some(a => a.t >= w.t - 1 && a.level !== 'info' && /sözleşme|ihale/i.test(a.text));
    const sb = $('#tabs button[data-tab="soz"]'); sb.innerHTML = 'Sözleşme' + (urgent ? '<span class="dot" aria-label="yeni uyarı"></span>' : '');
    const shiftNew = U.mode === 'canli' && !!M.shiftToday(w);
    const jb = $('#tabs button[data-tab="is"]'); jb.innerHTML = 'İş' + ((!M.shopsOf(w, 'p').length && !p.job && w.jobs.length) || shiftNew ? '<span class="dot" aria-label="' + (shiftNew ? 'iş yerinde yeni durum' : 'ilan var') + '"></span>' : '');
    const gb = $('#tabs button[data-tab="gazete"]'); gb.innerHTML = 'Gazete' + (U.paperUnread(w) ? '<span class="dot" aria-label="yeni sayı"></span>' : '');
    if (U.yzUst) U.yzUst(w);
    const tbar = $('#tabs'), tsel = tbar.querySelector('[aria-selected="true"]');
    if (tsel) { const rr = tsel.getBoundingClientRect(), tr = tbar.getBoundingClientRect(); if (rr.left < tr.left || rr.right > tr.right) tbar.scrollLeft += rr.left - tr.left - 12; }
  }

  function renderClock() {
    const w = W(), lcd = $('#lcd');
    if (!w) { if (U.clk && U.clk.before) { lcd.className = 'lcd'; $('#lcdTime').textContent = 'KAPALI'; $('#lcdDate').textContent = 'açılışa ' + S.duration(U.clk.msToStart); $('#weekClose').textContent = ''; } return; }
    if (U.mode === 'egitim') { lcd.className = 'lcd'; $('#lcdTime').textContent = 'HAFTA ' + (M.weekIn(w.t)); $('#lcdDate').textContent = M.dateLabel(Math.min(w.t, C().WEEKS - 1)) + ', eğitim'; return; }
    if (!U.clk || U.clk.before) return;
    const ck = M.clock(U.clk.H);
    const nt = U.MAP && U.MAP.nightOf ? U.MAP.nightOf(U.clk.H) : 0;
    lcd.className = 'lcd' + (U.clk.test ? ' test' : '') + (nt > 0.3 ? ' gece' : '');
    $('#lcdTime').textContent = ck.dayName.slice(0, 3) + ' ' + ck.time;
    $('#lcdDate').textContent = ck.date + (U.clk.test ? ', test ×' + U.clk.test : '');
    const next = (w.t + 1) * 168, ms = S.msUntilHour(w.season, next), p = M.player(w);
    const pay = p.job ? '<span>Yevmiye: <b>' + esc(S.duration(S.msUntilHour(w.season, (Math.floor(w.H / 24) + 1) * 24))) + '</b></span> ' : '';
    $('#weekClose').innerHTML = w.over ? 'Sezon bitti' : pay + '<span>Hafta kapanışı: <b>' + esc(S.duration(ms)) + '</b></span> <span>Sezon sonu: ' + esc(S.duration(U.clk.seasonEnd - Date.now())) + '</span>';
    /* İş sekmesindeki sayaçlar ve ek iş çubuğu */
    document.querySelectorAll('[data-cd]').forEach(e => { e.textContent = S.duration(Number(e.dataset.cd) - Date.now()); });
    document.querySelectorAll('[data-pg]').forEach(e => { const ab = e.dataset.pg.split(',').map(Number); e.style.width = Math.round(Math.max(0, Math.min(1, (Date.now() - ab[0]) / Math.max(1, ab[1] - ab[0]))) * 100) + '%'; });
  }

  /* ---------- rapor ---------- */
  function reportLines(w) {
    const p = M.player(w), lines = [];
    if (p.lastWk && p.lastWk.salary) lines.push({ k: 1e7, txt: (U.mode === 'canli' ? 'Bu hafta yevmiyelerin: +' : 'Maaşın yattı: +') + money(p.lastWk.salary) + (p.job ? ' (' + p.job.firmName + ', ' + fmtWeeks(p.job.done) + '/' + p.job.weeks + ' hafta)' : '') + '.' });
    if (p.lastWk && p.lastWk.gig) lines.push({ k: 9e6, txt: 'Ek işler, bahşiş ve primler: +' + money(p.lastWk.gig) + '.' });
    M.shopsOf(w, 'p').forEach(s => {
      const a = s.lwPrev, b = s.lw, sec = M.SEC(w, s.sector); if (!b || !sec) return;
      const name = D(s.district).name + ' ' + sec.short, want = Math.round(Math.max(b.desired, b.sold) + b.tenderUnits), sold = Math.round(b.sold + b.tenderUnits);
      if (!a) { lines.push({ k: 1e6, txt: name + ': ilk haftası. ' + fmt(want) + ' kişi geldi, ' + fmt(sold) + ' kişiye satabildin' + (want > sold + 5 ? ' (kapasite ' + fmt(b.cap) + ')' : '') + '. Kâr ' + money(b.profit) + '.' }); return; }
      const parts = [];
      if (b.rv > a.rv) parts.push(b.rv - a.rv === 1 ? 'yeni rakip geldi (artık ' + b.rv + ' rakip)' : (b.rv - a.rv) + ' yeni rakip geldi');
      if (b.rv < a.rv) parts.push('bir rakip kapandı');
      if (b.staff !== a.staff) parts.push('personel ' + a.staff + ' → ' + b.staff);
      if (Math.abs(b.price - a.price) > 0.005) parts.push('fiyat ' + tl2(a.price) + ' → ' + tl2(b.price));
      if (b.tenderUnits > a.tenderUnits + 1) parts.push('ihale başladı: haftada ' + fmt(b.tenderUnits) + ' garantili satış');
      if (b.tenderUnits < a.tenderUnits - 1) parts.push('ihale bitti');
      if (b.sup > a.sup + 0.2) parts.push('tedarik sözleşmesi bitti, mal %45 pahalı');
      if (b.sup < a.sup - 0.2) parts.push('tedarik sözleşmesi devrede, mal ucuzladı');
      if (!parts.length && Math.abs(b.D - a.D) / Math.max(1, a.D) > 0.1) parts.push(b.D > a.D ? 'semtte talep arttı (mevsim, moda ya da olay)' : 'semtte talep düştü (mevsim ya da olay)');
      const dp = b.profit - a.profit;
      if (parts.length || Math.abs(dp) > 150) {
        let txt = name + ': ' + (parts.length ? parts.join(', ') + '. ' : '') + 'Müşteri ' + fmt(a.sold + a.tenderUnits) + ' → ' + fmt(sold) + ', kâr ' + (dp >= 0 ? '+' : '') + money(dp) + '.';
        if (want > b.cap * 1.02) txt += ' Dükkân doldu: ' + fmt(want - sold) + ' kişi rakibe ya da evine gitti.';
        lines.push({ k: Math.abs(dp) + parts.length * 1000, txt });
      }
    });
    lines.sort((x, y) => y.k - x.k);
    return lines.slice(0, 3).map(x => x.txt);
  }

  function fmtWeeks(x) { return (Math.round(x * 10) / 10).toString().replace('.', ','); }

  function renderReport() {
    const w = W(), box = $('#report'); if (!w) return;
    const p = M.player(w);
    let h = '';
    if (U.mode === 'canli' && U.clk && !U.clk.before) {
      const mine = M.shopsOf(w, 'p'), ck = M.clock(U.clk.H);
      if (mine.length) {
        const openN = mine.filter(s => M.isOpen(M.SEC(w, s.sector), U.clk.H)).length, cust = mine.reduce((a, s) => a + (s.hSold || 0) + (s.hTU || 0), 0), pr = mine.reduce((a, s) => a + (s.hProfit || 0), 0);
        h += '<div class="now"><span>Saat <b>' + esc(ck.time) + '</b></span><span>' + (openN ? '<b>' + openN + '</b> dükkânın açık' : 'Dükkânların kapalı') + '</span><span>Bu saat <b class="num">' + fmt(cust) + '</b> müşteri</span><span>Saatlik <b class="num ' + (pr < 0 ? 'neg' : 'pos') + '">' + sgn(Math.round(pr)) + '</b></span></div>';
      } else if (p.job || p.gig) {
        const sec = p.job && M.SEC(w, p.job.sector), open = sec && M.isOpen(sec, U.clk.H);
        h += '<div class="now"><span>Saat <b>' + esc(ck.time) + '</b></span>' + (p.job ? '<span>' + esc(p.job.firmName) + ' ' + (open ? 'açık, çalışıyorsun' : 'kapalı, mesai bitti') + '</span><span>Sonraki yevmiye <b class="num">~' + money(Math.round(p.job.wage / 7)) + '</b></span>' : '') + (p.gig ? '<span>Ek iş: <b>' + esc(p.gig.name) + '</b></span>' : '') + '</div>';
      }
    }
    const lines = reportLines(w);
    const net = p.lastWk ? Math.round(p.lastWk.net || 0) : null;
    h += '<h3>Haftalık rapor' + (net != null ? '<span class="num ' + (net < 0 ? 'neg' : 'pos') + '">Net ' + sgn(net) + '</span>' : '<span class="note" style="font-weight:500">ilk hafta kapanınca burada</span>') + '</h3>';
    if (net != null) h += '<ul>' + (lines.length ? lines.map(l => '<li class="why">' + esc(l) + '</li>').join('') : '<li class="why">Sakin bir hafta: büyük değişiklik yok.</li>') + '</ul>';
    const al = w.alerts.filter(a => a.t >= w.t - 1).slice(0, 3);
    if (al.length) h += '<div class="sep"></div><ul>' + al.map(a => { const adv = a.text.indexOf('Danışman: ') === 0; return '<li class="' + a.level + '">' + (adv ? '<span class="adv">Danışman</span>' + esc(a.text.slice(10)) : esc(a.text)) + '<small>' + esc(M.dateLabel(Math.min(a.t, C().WEEKS - 1))) + '</small></li>'; }).join('') + '</ul>';
    box.innerHTML = h;
    if (w.nudge >= 0 && w.nudge !== lastShake && w.nudge >= w.H - 168) { lastShake = w.nudge; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); U.buzz(); }
  }
})();
