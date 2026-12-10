/* Arayüz · menü (arayuz/menu.js)
   Açılış penceresi, logo seçici, çıraklığa ve canlı şehre giriş.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { $, C, M, S, W, afterAdvance, awayMs, can3D, devStore, drawPreview, esc, loadLive, logoSvg, ls, myLogo, playerName, renderAll, settings, toast, tutDone } = U;
  Object.assign(U, { showMenu, renderMenu, updateMenuClock, startTutorial, enterLive, saveName });

  /* ---------- menü ---------- */
  function showMenu() {
    U.mode = 'menu'; U.tut.on = false; U.applyTut(false);
    U.clk = S.now();
    renderAll();
    if (!W()) {
      /* sezon başlamadan: arkada limanın ilk hâli görünür */
      drawPreview();
      U.renderClock();
    }
    renderMenu();
    $('#menuOv').hidden = false;
  }

  function renderMenu() {
    const done = tutDone(), c = ls('kariyer') || { seasons: {} }, d = M.devSummary(devStore());
    $('#stName').value = ls('isim') || '';
    $('#stSound').checked = settings.sound;
    const lg = myLogo();
    $('#logoPick').innerHTML = C().logos.map(l => '<button type="button" role="radio" data-logo="' + esc(l.id) + '" aria-checked="' + (l.id === lg) + '" title="' + esc(l.name) + '" aria-label="' + esc(l.name) + '">' + logoSvg(l.id, 22) + '</button>').join('');
    $('#goLive').hidden = !done && !(window.LIMAN_ONIZLEME && window.LIMAN_ONIZLEME.atla); $('#goTut').textContent = done ? 'Çıraklığı tekrar oyna' : 'Çıraklığa başla';
    $('#goTut').className = done ? 'chunky lite' : 'chunky';
    $('#tutNote').textContent = done ? 'Çıraklığı bitirdin. Şehirde saat akıyor.' : 'İlk seferde çıraklık zorunlu: 10 dakikada sözleşmeli işten kahve dükkânına.';
    const ss = Object.keys(c.seasons);
    $('#career').innerHTML = '<b>Unvanın:</b> ' + esc(d.title) + ' (beceri seviyesi ' + d.total + '). ' + (ss.length ? ss.length + ' sezon oynadın, en iyi şehir sırası #' + Math.min.apply(null, ss.map(k => c.seasons[k].rank || 99)) + '.' : 'Madalyaların ve becerilerin bu tarayıcıda saklanır; sezonlar arasında kalır.');
    $('#testBox').hidden = !S.testSpeed();
    $('#verLbl').textContent = 'Sürüm ' + (window.LIMAN_SURUM || '?');
    $('#viewBox').hidden = !can3D();
    updateMenuClock();
  }

  function updateMenuClock() {
    U.clk = S.now();
    const el = $('#menuClock'); if (!el) return;
    if (U.clk.before) { el.innerHTML = '<div class="lcd"><b>KAPALI</b><span>Sezon 1 ' + esc(S.duration(U.clk.msToStart)) + ' sonra</span></div><div class="note">Liman henüz uyuyor. Bu arada çıraklığı oynayabilirsin.</div>'; $('#goLive').disabled = true; return; }
    const ck = M.clock(U.clk.H);
    el.innerHTML = '<div class="lcd' + (U.clk.test ? ' test' : '') + '"><b>' + esc(ck.dayName.slice(0, 3) + ' ' + ck.time) + '</b><span>' + esc(ck.date) + '</span></div><div class="note">Şu an Liman\'da saat bu; herkes için aynı. Sezon ' + U.clk.season + ' bitimine ' + esc(S.duration(U.clk.seasonEnd - Date.now())) + '.' + (U.clk.test ? ' Test modu: ×' + U.clk.test + ' hızlı, ayrı dünya.' : '') + '</div>';
    $('#goLive').disabled = false;
  }

  function startTutorial() {
    saveName();
    U.T = M.createWorld({ mode: 'egitim', seed: Number(C().A.ciraklikTohumu) || 1995, name: playerName(), dev: devStore(), logo: myLogo() });
    M.forceJobs(U.T, [{ firmName: 'Kardeşler Büfe', sector: 'bufe', district: 'sanayi' }, { firmName: 'Liman Kahvesi', sector: 'kahve', district: 'carsi' }, { firmName: 'Galaksi Atari', sector: 'atari', district: 'kampus' }]);
    U.mode = 'egitim'; U.tab = 'is'; U.sel = 'sanayi'; U.bubble = null;
    $('#menuOv').hidden = true;
    U.tut = { on: true, i: 0, mark: U.T.t, sal: 0, ctx: {}, keepDev: !tutDone() };
    U.goTut(0);
  }

  function enterLive() {
    saveName();
    loadLive();
    if (!U.G) { toast('Sezon henüz başlamadı. Liman açılınca saat herkes için aynı anda işlemeye başlar.'); showMenu(); return; }
    if (M.player(U.G).name !== playerName() && playerName() !== 'Yeni Esnaf') M.player(U.G).name = playerName();
    M.setLogo(U.G, myLogo());
    U.mode = 'canli'; U.tut.on = false; U.T = null;
    const mine0 = M.shopsOf(U.G, 'p');
    U.tab = mine0.length ? 'dukkan' : 'is'; U.sel = mine0.length ? mine0[0].district : 'carsi'; U.bubble = null;
    if (U.yzGiris) U.tab = U.yzGiris(U.G) || U.tab;
    $('#menuOv').hidden = true;
    const last = ls('sonGiris');
    U.lastTick = Date.now();
    if (last && last.season === U.G.season && Date.now() - last.at >= awayMs() && U.G.H > last.H) U.showAway(last);
    afterAdvance(0, true);
    toast(M.shopsOf(U.G, 'p').length ? 'Şehre döndün. Saat herkes için aynı akıyor.' : 'Şehirdesin. Bir ilana başvur, yevmiye her gün yatar. Ek iş panosu da seni bekliyor.');
  }

  function saveName() { const n = $('#stName').value.trim().slice(0, 28); if (n) ls('isim', n); settings.sound = $('#stSound').checked; ls('ayar', settings); }
})();
