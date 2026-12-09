/* Arayüz · eğitim şehri ve çıraklık bağlantısı (arayuz/egitim.js)
   Tur bazlı zaman, koç kutusu, hedef vurgusu, tıklama kilidi.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { $, M, USTA, W, afterAdvance, enterLive, esc, fmt, ls, money, renderAll, syncDev, tl2, toast } = U;
  Object.assign(U, { advanceEdu, pickBubble, forecast, myShop, stepTarget, scrollToTarget, applyTut, goTut, checkTut, endTut });

  /* ---------- eğitim şehrinde zaman ---------- */
  function advanceEdu(weeks) {
    if (!U.T || U.T.over) return;
    for (let i = 0; i < weeks; i++) M.endWeekManual(U.T);
    pickBubble();
    afterAdvance(1, false, true);
    checkTut();
  }

  function pickBubble() {
    const w = W(); if (!w) return;
    const mine = M.shopsOf(w, 'p'), here = w.shops.filter(s => s.district === U.sel);
    const pool = mine.length && Math.random() < 0.7 ? mine : here.length ? here : w.shops;
    U.bubble = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }

  function forecast(shopId) {
    const c = JSON.parse(JSON.stringify(U.T)); M.endWeekManual(c);
    const s = c.shops.find(x => x.id === shopId);
    return s && s.lw ? { sold: Math.round(s.lw.sold), tu: Math.round(s.lw.tenderUnits), profit: Math.round(s.lw.profit) } : { sold: 0, tu: 0, profit: 0 };
  }

  /* ---------- çıraklık ---------- */
  const uiApi = { W: () => W(), sel: () => U.sel, tab: () => U.tab, myShop: (did, sid) => myShop(did, sid), toast: m => toast(m), fmt, money, tl2, forecast: id => forecast(id), get ctx() { return U.tut.ctx; } };

  function myShop(did, sid) { const w = W(); return w ? w.shops.find(s => s.firm === 'p' && s.district === did && s.sector === sid) : null; }

  function stepTarget(st) { return typeof st.target === 'function' ? st.target() : st.target; }

  function scrollToTarget(e) {
    if (window.matchMedia('(max-width:720px)').matches) { const r = e.getBoundingClientRect(); window.scrollBy(0, r.top - 96); }
    else if (e.scrollIntoView) e.scrollIntoView({ block: 'center' });
  }

  function applyTut(scroll) {
    const box = $('#coach');
    document.body.classList.toggle('tut-on', !!(U.tut.on && U.T && U.mode === 'egitim'));
    document.querySelectorAll('.tut-hl').forEach(e => e.classList.remove('tut-hl'));
    if (!U.tut.on || U.mode !== 'egitim' || !U.T) { box.hidden = true; return; }
    const st = U.TUT[U.tut.i], tg = stepTarget(st);
    const showWeek = st.week || (st.weekWhen && st.weekWhen());
    box.hidden = false;
    box.innerHTML = '<div class="who">' + USTA + '<div><b>Necmi Usta</b><span>Çıraklık ' + (U.tut.i + 1) + ' / ' + U.TUT.length + '</span></div></div><div class="prog"><i style="width:' + Math.round((U.tut.i + 1) / U.TUT.length * 100) + '%"></i></div><p>' + esc(st.text()) + '</p>' +
      (st.btn ? '<button class="chunky" data-coach="next">' + esc(st.btn) + '</button>' : st.month ? '<button class="chunky" data-coach="month">4 hafta ileri</button>' : showWeek ? '<button class="chunky" data-coach="week">Haftayı bitir</button>' : '<p class="hint">Sarı çerçeveli yere tıkla.</p>');
    if (tg) document.querySelectorAll(tg).forEach(e => e.classList.add('tut-hl'));
    if (scroll && tg) { const e = document.querySelector('#tab .tut-hl'); if (e) scrollToTarget(e); else if (window.matchMedia('(max-width:720px)').matches && tg.indexOf('plate') >= 0) { const m = document.querySelector('.mapwrap'); if (m) scrollToTarget(m); } }
  }

  function goTut(i) {
    if (i >= U.TUT.length) { endTut(); return; }
    U.tut.i = i; U.tut.mark = U.T.t;
    const st = U.TUT[i];
    if (st.onEnter) st.onEnter();
    if (st.sel) U.sel = st.sel;
    if (st.tab) U.tab = st.tab;
    renderAll(); $('#tab').scrollTop = 0; applyTut(true);
  }

  function checkTut() {
    if (!U.tut.on || U.mode !== 'egitim') return;
    const st = U.TUT[U.tut.i];
    const done = st.week ? U.T.t >= U.tut.mark + 1 : st.month ? U.T.t >= U.tut.mark + 4 : st.done ? st.done() : false;
    if (done) goTut(U.tut.i + 1); else applyTut(false);
  }

  function endTut() {
    U.tut.on = false; ls('ciraklik', 1); syncDev(U.T);
    applyTut(false);
    toast('Çıraklık bitti. Şehre çıkıyorsun.');
    enterLive();
  }

  document.addEventListener('click', e => {
    if (!U.tut.on || U.mode !== 'egitim') return;
    if (e.target.closest('#coach') || e.target.closest('.ov') || e.target.closest('#sndBtn') || e.target.closest('#guideBtn') || e.target.closest('#menuBtn')) return;
    const tg = stepTarget(U.TUT[U.tut.i]);
    if (tg && e.target.closest(tg)) return;
    if (e.target.closest('.c3d-canvas') || e.target.closest('.c3d-ctl') || e.target.closest('#to3d')) return;
    const pm = tg && tg.match(/data-d="(\w+)"/), hit = e.target.closest('.mapwrap [data-d]');
    if (pm && hit && hit.getAttribute('data-d') === pm[1]) return;
    e.preventDefault(); e.stopPropagation();
    toast('Önce Necmi Usta\'nın gösterdiği sarı çerçeveli adımı yap.');
  }, true);

  Object.assign(U, { uiApi });
})();
