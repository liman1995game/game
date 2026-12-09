/* Arayüz · İş sekmesi (arayuz/sekme-is.js)
   İş ilanları ve çalışılan dükkânın içeriden görünümü.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { C, D, M, S, W, esc, fmt, fmtWeeks, money, secIcon, tl2 } = U;
  Object.assign(U, { trendOf, insideSvg, tabIs, dailyNotice });

  /* ---------- sekmeler ---------- */
  function trendOf(sec) { const w = W(); if (w.t < sec.unlock) return ''; const e = M.eraMult(sec, w.t), e2 = M.eraMult(sec, w.t + 52); return e2 > e * 1.08 ? '<span class="tr u" title="Yükselen dalga">↗</span>' : e2 < e * 0.92 ? '<span class="tr d" title="Sönen dalga">↘</span>' : '<span class="tr" title="Durağan">→</span>'; }

  const hoursTxt = sec => { const o = sec.open; return String(Math.round(o[0]) % 24).padStart(2, '0') + '–' + String(Math.round(o[1]) % 24).padStart(2, '0'); };

  function insideSvg(w, sh, sec) {
    const live = U.mode === 'canli' && U.clk && !U.clk.before, H = live ? U.clk.H : 12, open = live ? M.isOpen(sec, H) : true;
    const n = live ? U.MAP.nightOf(H) : 0;
    let q;
    if (live) { const frac = M.weightsFor(D(sh.district), sec)[Math.floor(H) % 168] || 0, capH = sec.cap * sh.staff * frac; q = capH > 0 ? Math.round(Math.min(1.5, (sh.hDes || 0) / capH) * 5) : 0; }
    else q = sh.lw ? Math.round(Math.min(1.5, Math.max(sh.lw.desired, sh.lw.sold) / Math.max(1, sh.lw.cap)) * 5) : 2;
    if (!open) q = 0;
    const AW = { kahve: '#6b4f3a', bufe: '#d8402f', video: '#2c4a7a', atari: '#7b2fa0', netkafe: '#147a7a', gsm: '#f08a24' }[sec.id] || '#5b7c99';
    const wall = { kahve: '#f3e2c7', bufe: '#fbe9e1', video: '#e2e8f5', atari: '#2a1f3d', netkafe: '#dff3f1', gsm: '#fff1dc' }[sec.id] || '#eef1f3';
    const shirts = ['#e85d4a', '#3f7cc7', '#f2b632', '#4caf7a', '#9b5fc0', '#e88bb0', '#5f8f9f'];
    const pawn = (x, y, col, k) => '<g class="pawn" style="animation-delay:' + (k * 0.17).toFixed(2) + 's"><rect x="' + (x - 6) + '" y="' + (y - 16) + '" width="12" height="15" rx="5" fill="' + col + '" stroke="#1d2b36" stroke-width="1.2"/><circle cx="' + x + '" cy="' + (y - 21) + '" r="5" fill="#f2c9a0" stroke="#1d2b36" stroke-width="1.2"/></g>';
    let s = '<svg class="inside" viewBox="0 0 320 104" role="img" aria-label="' + esc(sec.name) + ' içi: ' + sh.staff + ' çalışan, ' + q + ' müşteri">';
    s += '<rect width="320" height="104" fill="' + wall + '"/><rect y="84" width="320" height="20" fill="#c9a77c"/>';
    for (let x = 0; x < 320; x += 20) s += '<path d="M' + x + ' 84v20" stroke="#b38f63" stroke-width="1"/>';
    const sky = n > 0.3 ? '#14294a' : n > 0 ? '#e7a36b' : '#a8dcf0';
    s += '<rect x="236" y="12" width="56" height="44" rx="3" fill="' + sky + '" stroke="#1d2b36" stroke-width="2"/><path d="M264 12v44M236 34h56" stroke="#1d2b36" stroke-width="1.5"/>';
    if (n > 0.3) s += '<circle cx="246" cy="21" r="1.2" fill="#fff"/><circle cx="281" cy="27" r="1" fill="#fff"/><circle cx="273" cy="45" r="4" fill="#ffe9a8"/>';
    s += '<rect x="298" y="30" width="18" height="54" rx="2" fill="' + (open ? '#8a6a4d' : '#5b5b5b') + '" stroke="#1d2b36" stroke-width="1.5"/>';
    if (sec.id === 'kahve') s += '<rect x="22" y="18" width="40" height="34" rx="4" fill="#9aa5ad" stroke="#1d2b36" stroke-width="1.5"/><circle cx="42" cy="30" r="6" fill="#fff" stroke="#1d2b36"/><path d="M80 26h110" stroke="#8a6a4d" stroke-width="3"/>' + [88, 104, 120, 136, 152, 168].map((x, i) => '<path d="M' + x + ' 18h10v6a5 5 0 0 1 -10 0z" fill="' + shirts[i % 7] + '" stroke="#1d2b36"/>').join('');
    else if (sec.id === 'bufe') s += '<rect x="22" y="26" width="50" height="22" rx="3" fill="#8a8f94" stroke="#1d2b36" stroke-width="1.5"/>' + [28, 38, 48, 58].map(x => '<path d="M' + x + ' 30v14" stroke="#ffb14a" stroke-width="2"/>').join('') + '<rect x="150" y="10" width="40" height="44" rx="3" fill="#e9f5fb" stroke="#1d2b36" stroke-width="1.5"/>' + [158, 168, 178].map(x => '<rect x="' + x + '" y="20" width="6" height="12" rx="2" fill="#fff" stroke="#1d2b36"/>').join('');
    else if (sec.id === 'video') { s += '<path d="M14 24h196M14 44h196" stroke="#8a6a4d" stroke-width="3"/>'; for (let i = 0; i < 18; i++) s += '<rect x="' + (18 + i * 11) + '" y="' + (i % 2 ? 30 : 10) + '" width="8" height="13" fill="' + shirts[i % 7] + '" stroke="#1d2b36" stroke-width=".8"/>'; }
    else if (sec.id === 'atari') [20, 70, 120, 170].forEach((x, i) => { s += '<rect x="' + x + '" y="10" width="34" height="60" rx="4" fill="' + shirts[(i + 2) % 7] + '" stroke="#1d2b36" stroke-width="1.5"/><rect x="' + (x + 5) + '" y="16" width="24" height="18" fill="' + (open ? '#7df9ff' : '#222') + '" stroke="#1d2b36"/>'; });
    else if (sec.id === 'netkafe') [20, 75, 130, 185].forEach(x => { s += '<rect x="' + x + '" y="20" width="36" height="28" rx="3" fill="#d9dccf" stroke="#1d2b36" stroke-width="1.5"/><rect x="' + (x + 4) + '" y="24" width="28" height="18" fill="' + (open ? '#2b6cb0' : '#222') + '"/>'; });
    else if (sec.id === 'gsm') { s += '<rect x="20" y="12" width="180" height="40" rx="4" fill="#fff" stroke="#1d2b36" stroke-width="1.5"/>'; for (let i = 0; i < 9; i++) s += '<rect x="' + (28 + i * 19) + '" y="20" width="10" height="20" rx="2" fill="' + shirts[i % 7] + '" stroke="#1d2b36" stroke-width=".8"/>'; }
    else s += '<path d="M20 30h180" stroke="#8a6a4d" stroke-width="3"/>';
    for (let i = 0; i < Math.min(6, sh.staff); i++) s += pawn(42 + i * 22, 64, AW, i);
    s += '<rect x="26" y="60" width="150" height="24" rx="3" fill="#a77b4f" stroke="#1d2b36" stroke-width="1.5"/><rect x="26" y="60" width="150" height="5" fill="#c29a6b" stroke="#1d2b36" stroke-width="1"/>';
    for (let i = 0; i < Math.min(8, q); i++) s += pawn(192 + i * 13, 86, shirts[(i * 3 + sh.id) % 7], i + 3);
    s += '<rect x="96" y="66" width="34" height="13" rx="2" fill="#fff" stroke="#1d2b36"/><text x="113" y="76" text-anchor="middle" font-family="Rubik,sans-serif" font-size="9" font-weight="700" fill="#1d2b36">' + esc(tl2(sh.price).replace(' ₺', '₺')) + '</text>';
    if (!open) s += '<rect width="320" height="104" fill="#0b1d3a" opacity=".55"/><rect x="118" y="38" width="84" height="22" rx="4" fill="#cf3b3b" stroke="#1d2b36" stroke-width="1.5"/><text x="160" y="53" text-anchor="middle" font-family="Bungee,sans-serif" font-size="11" fill="#fff">KAPALI</text>';
    return s + '</svg>';
  }

  /* ---------- 0.4.2: yevmiye, mesai, ek iş panosu ---------- */
  const live = () => U.mode === 'canli' && U.clk && !U.clk.before;
  const hh = n => (n === 24 ? '24' : String(n % 24).padStart(2, '0')) + ':00';
  const realDur = hours => S.duration(hours * (U.clk ? U.clk.msPerHour : 112500));
  /* sayaç: gerçek zamanda bitiş anı; renderClock her saniye günceller */
  const cd = (w, H) => { const at = Math.round(S.realTimeOf(w.season, H)); return '<b data-cd="' + at + '">' + esc(S.duration(at - Date.now())) + '</b>'; };

  function goalCard(w, p, cafe) {
    const goal = cafe ? cafe.setup : 4000, prog = Math.min(1, p.cash / goal), left = Math.max(0, goal - p.cash);
    let txt;
    if (left <= 0) txt = 'Paran yetiyor! Semt sekmesinden bir semt seç ve "Aç"a bas.';
    else if (live()) txt = p.job ? 'Yalnız yevmiyeyle ~' + realDur(left / (p.job.wage / 168)) + ' sonra. Ek işler ve bahşişler bu süreyi kısaltır.' : 'Bir ilana başvur: yevmiye her gün yatar. Beklerken ek iş panosundan kısa işler de yapabilirsin.';
    else txt = 'Bir maaş ' + (w.jobs.length ? 'şu an ' + money(Math.min.apply(null, w.jobs.map(o => o.wage))) + ' ile ' + money(Math.max.apply(null, w.jobs.map(o => o.wage))) + ' arası' : 'ortalama ' + money(C().jobs.base)) + '. ' + (p.salaries ? p.salaries + ' maaş aldın; genelde 3-4 maaşta dükkân açılır.' : 'Genelde 3-4 maaşta dükkân açılır.');
    return '<div class="card"><div class="chead"><b>İlk dükkânın: ' + esc(cafe ? cafe.name : 'Kahve Dükkânı') + '</b><b class="num">' + money(p.cash) + ' / ' + money(goal) + '</b></div><div class="ubar save"><i style="width:' + Math.round(prog * 100) + '%"></i></div><p class="note" style="margin:6px 0 0">' + esc(txt) + '</p></div>';
  }

  function shiftCard(w) {
    if (!live()) return '';
    const s = M.shiftToday(w); if (!s) return '';
    return '<div class="card shift" id="shiftBox"><div class="lbl">Bugün dükkânda</div><p class="shift-q">' + esc(s.ev.text) + '</p><div class="acts">' +
      s.ev.options.map((o, k) => '<button class="btn sm' + (k ? ' alt' : ' tom') + '" data-act="shift" data-v="' + k + '" data-k="shift-' + s.day + '-' + k + '">' + esc(o.label) + '</button>').join('') +
      '</div><p class="note" style="margin:6px 0 0">Gün bitene kadar cevap verebilirsin (' + cd(w, (s.day + 1) * 24) + '). Cevap vermezsen bir şey kaybetmezsin.</p></div>';
  }

  function gigsHtml(w, p) {
    if (!live()) return '';
    const board = M.gigBoard(w); if (!board.length) return '';
    const day = Math.floor(w.H / 24), used = p.gigDay === day ? p.gigN : 0, max = C().gigs.perDay;
    let h = '<h3 id="gigBox">Ek işler</h3><p class="note" style="margin-top:-4px">Bugünün panosu herkes için aynı. Günde en fazla ' + max + ' iş' + (used ? ', bugün ' + used + ' yaptın' : '') + '. Yeni pano ' + cd(w, (day + 1) * 24) + ' sonra.</p>';
    const g0 = p.gig;
    if (g0) {
      const a = Math.round(S.realTimeOf(w.season, g0.startH)), b = Math.round(S.realTimeOf(w.season, g0.endH)), f = Math.max(0, Math.min(1, (Date.now() - a) / Math.max(1, b - a)));
      h += '<div class="card gig on"><div class="chead"><div><span class="sec">' + U.icon('ekis') + 'Şu an: ' + esc(g0.name) + '</span><div class="note">' + esc(g0.place) + '</div></div><div style="text-align:right"><b class="num" style="font-size:16px">' + money(g0.pay) + '</b><div class="note">bitmesine ' + cd(w, g0.endH) + '</div></div></div><div class="ubar save"><i data-pg="' + a + ',' + b + '" style="width:' + Math.round(f * 100) + '%"></i></div></div>';
    }
    const LBL = { gecti: 'Geçti', yapildi: 'Yapıldı', dolu: 'Yarın', mesgul: 'Elin dolu' };
    board.forEach(o => {
      const st = M.gigStatus(w, o); if (st === 'suruyor') return;
      const btn = st === 'acik' ? '<button class="btn sm tom" data-act="gig" data-g="' + esc(o.id) + '" data-k="gig-' + esc(o.id) + '">Yap</button>' : '<button class="btn sm alt" disabled>' + (st === 'erken' ? hh(o.from) + '\'da' : LBL[st] || '—') + '</button>';
      h += '<div class="card gig' + (st === 'gecti' || st === 'yapildi' ? ' past' : '') + '"><div class="chead"><div><span class="sec">' + U.icon('ekis') + esc(o.name) + '</span><div class="note">' + esc(o.place) + '. ' + esc(o.desc) + '</div><div class="note">' + hh(o.from) + '–' + hh(o.to) + ' arası başla · ' + o.dur + ' oyun saati (~' + esc(realDur(o.dur)) + ')' + (st === 'erken' ? ' · başlamasına ' + cd(w, o.startH) : '') + '</div></div><div style="text-align:right"><b class="num" style="font-size:16px">' + money(o.pay) + '</b>' + (o.tip ? '<div class="note">+ bahşiş</div>' : '') + btn + '</div></div></div>';
    });
    return h;
  }

  /* yevmiye ve biten ek iş için kısa haber; dünyaya ilk bakışta sessiz kalır */
  let seen = null;
  function dailyNotice(w, quiet) {
    const p = M.player(w), payH = p.dayPay ? p.dayPay.H : -1, gigH = p.gigLast ? p.gigLast.H : -1;
    if (!seen || seen.w !== w) { seen = { w, payH, gigH }; return; }
    const msgs = [];
    if (gigH > seen.gigH && w.H - gigH < 6) { const gl = p.gigLast; msgs.push(gl.name + ' bitti: +' + money(gl.pay + gl.tip) + (gl.tip ? ' (' + money(gl.tip) + ' bahşiş)' : '') + '. ' + gl.text); }
    if (payH > seen.payH && w.H - payH < 6) msgs.push('Yevmiye yattı: +' + money(p.dayPay.amt) + '.');
    seen.payH = payH; seen.gigH = gigH;
    if (msgs.length) { U.toast(msgs.join(' ')); if (!quiet) U.kaching(); }
  }

  function tabIs() {
    const w = W(), p = M.player(w), mine = M.shopsOf(w, 'p'), cafe = M.SEC(w, 'kahve'), lv = live();
    let h = '<h2>İş</h2>';
    if (!mine.length) h += goalCard(w, p, cafe);
    if (p.job) {
      const j = p.job, sec = M.SEC(w, j.sector), shop = w.shops.find(s => s.id === j.shopId), day = Math.floor(w.H / 24);
      h += '<p class="lede">' + (lv ? 'Sözleşmeli çalışıyorsun. Yevmiyen her oyun günü 00:00\'da yatar (bir oyun günü ~' + esc(realDur(24)) + '); sen oyunda olmasan da.' : 'Sözleşmeli çalışıyorsun. Maaş her hafta kapanışında yatar; sen oyunda olmasan da.') + '</p>';
      h += '<div class="card job"><div class="chead"><div><span class="sec">' + secIcon(sec) + esc(j.title) + ', ' + esc(j.firmName) + '</span><div class="note">' + esc(D(j.district).name) + ', ' + esc(sec.name) + '</div></div><div class="num" style="text-align:right"><b style="font-size:17px">' + money(j.wage) + '</b><div class="note">haftalık' + (lv ? ', günde ~' + money(Math.round(j.wage / 7)) : '') + '</div></div></div>';
      if (shop) h += insideSvg(w, shop, sec);
      h += '<div class="kv"><div><span>Sözleşme</span><b class="num">' + fmtWeeks(j.done) + ' / ' + j.weeks + ' hafta</b></div><div><span>' + (lv ? 'Sonraki yevmiye' : 'Sonraki maaş') + '</span>' + (lv ? cd(w, (day + 1) * 24) : '<b>hafta sonunda</b>') + '</div><div><span>Dükkânın geçen haftası</span><b class="num">' + (shop && shop.lw ? fmt(shop.lw.sold) + ' müşteri' : '—') + '</b></div><div><span>Çalışma saatleri</span><b>' + hoursTxt(sec) + '</b></div></div>';
      const tips = w.dev.worked[sec.id] ? sec.insights : [];
      h += '<div class="lbl">Bu işte öğrendiklerin</div>' + (tips.length ? '<ul style="margin:4px 0 0;padding-left:18px;font-size:13.5px">' + tips.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '<p class="note" style="margin:2px 0 0">Hafta kapanışında bilgi defterine bu sektörün sırları yazılacak.</p>');
      h += '<div class="acts"><button class="btn alt sm" data-act="quit" data-k="quit">' + (U.confirmQuit ? (lv ? 'Emin misin? Bugünün yevmiyesi yanar' : 'Emin misin? Bu haftanın maaşı yanar') : 'İstifa et') + '</button></div></div>';
      h += shiftCard(w);
    }
    if (!mine.length) {
      if (!p.job) {
        h += '<h3>İş ilanları</h3>';
        if (M.jobCapped(w)) h += '<div class="empty">Birikimin ' + money(C().jobs.cap) + '\'yi geçti: işverenler artık seni patron adayı görüyor, yeni ilan gelmiyor. Sözleşmeli iş bir başlangıçtı; şimdi Semt sekmesinden kendi dükkânını aç.</div>';
        else if (!w.jobs.length) h += '<div class="empty">Bu hafta açık ilan kalmadı. Hafta kapanışında yenileri gelir; o zamana kadar ek işlerle kazan.</div>';
        w.jobs.forEach(o => {
          const sec = M.SEC(w, o.sector), fresh = !w.dev.worked[o.sector], sk = C().dev.skills.find(s => s.id === o.skill);
          h += '<div class="card"><div class="chead"><div><span class="sec">' + secIcon(sec) + esc(o.title) + ', ' + esc(o.firmName) + '</span><div class="note">' + esc(D(o.district).name) + ', ' + esc(sec.name) + ', ' + o.weeks + ' haftalık sözleşme' + (lv ? ' (~' + esc(S.duration(o.weeks * 168 * U.clk.msPerHour)) + ')' : '') + '</div><div class="note">' + (sk ? esc(sk.ad) + ' becerisi gelişir' : '') + (fresh ? '. Yeni sektör: bilgi defterine sayfa' : '') + '</div></div><div style="text-align:right"><b class="num" style="font-size:16px">' + money(o.wage) + '</b><div class="note">haftalık' + (lv ? ', günde ~' + money(Math.round(o.wage / 7)) : '') + '</div><button class="btn sm tom" style="margin-top:6px" data-act="job" data-id="' + o.id + '" data-k="job-' + o.id + '">Başvur</button></div></div></div>';
        });
      }
      h += gigsHtml(w, p);
    } else {
      h += '<p class="lede">Artık dükkân sahibisin; sözleşmeli iş ilanları sana açık değil. İşlerini Dükkânlar sekmesinden yönet.</p>';
    }
    return h;
  }

  Object.assign(U, { hoursTxt });
})();
