/* Arayüz · tıklama ve klavye olayları (arayuz/olaylar.js)
   Bütün data-act düğmeleri burada işlenir. En son yüklenir ve oyunu başlatır (boot).
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { $, C, D, KONAMI, M, W, ac, actionDone, advanceEdu, applyTut, boot, ceyrek, checkTut, enterLive, fmt, goTut, loadLive, ls, lsDel, mapState, modem, money, renderMenu, renderTab, renderTop, runInvent, saveLive, setView, settings, showGuide, showMenu, startTutorial, stepTarget, summaryText, tam, toast } = U;
  let retro = false;
  let keyBuf = '';
  let kIdx = 0;
  Object.assign(U, { selectPlate, bindEvents });

  /* ---------- olaylar ---------- */
  function selectPlate(d) {
    if (U.mode === 'menu') return;
    if (U.tut.on) { const tg = stepTarget(U.TUT[U.tut.i]); if (!tg || tg.indexOf('data-d="' + d + '"') < 0) { toast('Önce Necmi Usta\'nın gösterdiği sarı çerçeveli adımı yap.'); return; } }
    U.sel = d; U.tab = 'semt'; renderTop(); U.MAP.draw(W(), mapState()); renderTab(); applyTut(false); checkTut();
  }

  function bindEvents() {
    $('#weekBtn').addEventListener('click', () => { const a = ac(); if (a && a.resume) a.resume(); advanceEdu(1); });
    $('#monthBtn').addEventListener('click', () => advanceEdu(4));
    $('#guideBtn').addEventListener('click', showGuide);
    $('#menuBtn').addEventListener('click', () => { saveLive(); showMenu(); });
    $('#devChip').addEventListener('click', () => { if (U.mode === 'menu' || U.tut.on) return; U.tab = 'gelisim'; renderTop(); renderTab(); });
    $('#tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (!b) return; U.tab = b.dataset.tab; U.confirmClose = null; U.confirmQuit = false; renderTop(); renderTab(); applyTut(false); $('#tab').scrollTop = 0; });
    $('#sndBtn').addEventListener('click', () => { settings.sound = !settings.sound; $('#sndBtn').textContent = settings.sound ? 'Ses açık' : 'Ses kapalı'; $('#sndBtn').setAttribute('aria-pressed', String(settings.sound)); ls('ayar', settings); });
    $('#sndBtn').textContent = settings.sound ? 'Ses açık' : 'Ses kapalı';
    $('#coach').addEventListener('click', e => { const b = e.target.closest('[data-coach]'); if (!b) return; const a = ac(); if (a && a.resume) a.resume(); if (b.dataset.coach === 'week') advanceEdu(1); else if (b.dataset.coach === 'month') advanceEdu(4); else goTut(U.tut.i + 1); });
    $('#goTut').addEventListener('click', () => { modem(); startTutorial(); });
    document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view, true)));
    $('#to3d').addEventListener('click', () => setView('3d', true));
    $('#goLive').addEventListener('click', () => { modem(); enterLive(); });
    $('#testReset').addEventListener('click', () => { ['dunya', 'sonGiris', 'baslangic'].forEach(lsDel); try { localStorage.removeItem('liman.v2.test.baslangic'); } catch (e) { } location.reload(); });
    document.querySelectorAll('[data-close]').forEach(() => { });
    document.addEventListener('click', e => { const b = e.target.closest('[data-close]'); if (b) $('#' + b.dataset.close).hidden = true; });
    $('#tab').addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); const w = W(); if (!b || !w || w.over) return;
      const act = b.dataset.act, id = Number(b.dataset.id), v = b.dataset.v;
      if (act === 'mgr' || act === 'nak' || act === 'pos') return;
      if (act === 'job') { const r = M.acceptJob(w, id); if (r) toast(r); else if (!U.tut.on) toast(U.mode === 'canli' ? 'İşe başladın. Yevmiyen her oyun günü 00:00\'da yatar. Dükkânda bugün bir durum var, bak.' : 'İşe başladın. Maaşın her hafta kapanışında yatar.'); }
      else if (act === 'gig') { const o = M.gigBoard(w).find(x => x.id === b.dataset.g), r = M.takeGig(w, b.dataset.g); toast(r || (o ? o.name + ' başladı. ' + o.dur + ' oyun saati sürecek; bitince parası kasana yatar.' : 'İş başladı.')); }
      else if (act === 'shift') { const o = M.answerShift(w, Number(v)); if (o) { const sk = o.skill && C().dev.skills.find(x => x.id === o.skill), ef = [o.money ? (o.money > 0 ? '+' : '') + money(o.money) : '', o.raise ? 'maaşına %' + o.raise + ' zam' : '', sk && o.xp ? sk.ad + ' +' + o.xp : ''].filter(Boolean); toast(o.result + (ef.length ? ' (' + ef.join(', ') + ')' : '')); } }
      else if (act === 'quit') { if (U.confirmQuit) { M.quitJob(w); U.confirmQuit = false; toast('İstifa ettin. Yeni bir ilana başvurabilirsin.'); } else { U.confirmQuit = true; setTimeout(() => { U.confirmQuit = false; if (U.tab === 'is') renderTab(); }, 3500); } }
      else if (act === 'open') { const r = M.openShop(w, U.sel, b.dataset.s); if (typeof r === 'string') toast(r); else { if (!U.tut.on) toast(D(U.sel).loc + ' ' + M.SEC(w, b.dataset.s).short + ' açıldı. Tedarik sözleşmesini unutma!'); U.bubble = r; } }
      else if (act === 'pr') { const s = w.shops.find(x => x.id === id); if (s) M.setPrice(w, id, s.price * (v === '1' ? 1.05 : 1 / 1.05)); }
      else if (act === 'st') { const s = w.shops.find(x => x.id === id); if (s) M.setStaff(w, id, s.staff + Number(v)); }
      else if (act === 'q') M.setQuality(w, id, Number(v));
      else if (act === 'auc') { M.startAuction(w, id); toast('Dükkânın 4 haftalık açık artırmada. Alıcıyı sen seçemezsin; en yüksek teklif kazanır.'); }
      else if (act === 'close') { if (U.confirmClose === id) { M.closeShop(w, id); U.confirmClose = null; toast('Dükkân kapandı, ekipman yarı fiyatına satıldı.'); } else { U.confirmClose = id; setTimeout(() => { if (U.confirmClose === id) { U.confirmClose = null; if (U.tab === 'dukkan') renderTab(); } }, 3500); } }
      else if (act === 'ctr') { M.signContract(w, b.dataset.s, v); if (!U.tut.on) toast((v === 'long' ? '2 yıllık' : '6 aylık') + ' tedarik sözleşmesi imzalandı.'); }
      else if (act === 'tender') { const r = M.acceptTender(w, id); if (r || !U.tut.on) toast(r || 'İhale senin. Kapasiteni ayır!'); }
      else if (act === 'borrow') { const a = M.borrow(w, Number(v)); toast(fmt(a) + ' ₺ kredi çekildi.'); }
      else if (act === 'repay') { const a = M.repay(w, Number(v)); toast(fmt(a) + ' ₺ borç ödendi.'); }
      else if (act === 'ads') M.setAds(w, Number(v));
      else if (act === 'dep') { const a = M.deposit(w); toast(a > 0 ? money(a) + ' nakit bankaya yatırıldı. Çekmeceler boş, soyguncular eli boş döner.' : 'Çekmecede yatırılacak nakit yok.'); }
      else if (act === 'safe') { const r = M.buySafe(w, id); toast(r || 'Çelik kasa kuruldu: dükkândaki ilk ' + money(C().pay.safeCap) + ' güvende.'); }
      else if (act === 'gbuy') { const n = M.buyGold(w, Number(v)); toast(n > 0 ? ceyrek(n) + ' altın aldın (' + money(n * M.goldAsk(w.t)) + '). Kasanda artık ' + tam(M.player(w).gold) + ' var.' : 'Kasa bu kadar altına yetmiyor.'); }
      else if (act === 'gsell') { const n = M.sellGold(w, Number(v)); toast(n > 0 ? ceyrek(n) + ' altın bozdurdun: +' + money(n * M.goldBid(w.t)) + '.' : 'Bozdurulacak altın yok.'); }
      else if (act === 'inv') { if (U.sample) { $('#invLeft').textContent = w.inventQuota; $('#invOut').innerHTML = ''; $('#invOv').hidden = false; $('#invIdea').focus(); } return; }
      actionDone();
    });
    $('#tab').addEventListener('change', e => {
      const c = e.target.closest('[data-act]'); const w = W(); if (!c || !w || w.over) return;
      const act = c.dataset.act;
      if (act === 'mgr') { M.setManager(w, c.checked); toast(c.checked ? 'Müdür işe başladı: 900 ₺/hf.' : 'Müdür gönderildi.'); }
      else if (act === 'nak') { const a = M.setNakliye(w, c.checked); toast(c.checked ? 'Para nakliyesi başladı: nakit her gün bankaya gidiyor.' + (a > 0 ? ' Çekmecedeki ' + money(a) + ' de yatırıldı.' : '') : 'Para nakliyesi bitti; nakdi artık sen yatırırsın.'); }
      else if (act === 'pos') { M.setPos(w, Number(c.dataset.id), c.checked); toast(c.checked ? 'POS cihazı kuruldu: kart geçiyor.' : '"Kart geçmez" tabelası asıldı.'); }
      else return;
      actionDone();
    });
    $('#logoPick').addEventListener('click', e => {
      const b = e.target.closest('[data-logo]'); if (!b) return;
      ls('marka', b.dataset.logo); renderMenu();
      if (U.G) { M.setLogo(U.G, b.dataset.logo); saveLive(); U.MAP.draw(U.G, mapState()); }
    });
    $('#endBody').addEventListener('click', e => {
      const b = e.target.closest('[data-end]'); if (!b) return;
      if (b.dataset.end === 'new') { $('#endOv').hidden = true; lsDel('dunya'); loadLive(); enterLive(); }
      else { const txt = summaryText(); navigator.clipboard.writeText(txt).then(() => toast('Özet panoya kopyalandı.')).catch(() => { $('#copyOut').innerHTML = '<textarea rows="3" style="width:100%;margin-top:10px;font:14px Rubik,sans-serif" readonly></textarea>'; const ta = $('#copyOut textarea'); ta.value = txt; ta.select(); }); }
    });
    $('#invForm').addEventListener('submit', e => { e.preventDefault(); const idea = $('#invIdea').value.trim(); if (idea.length < 4) { toast('Biraz daha anlat: en az birkaç kelime.'); return; } runInvent(idea); });
    $('#invEx').addEventListener('click', e => { const b = e.target.closest('[data-ex]'); if (b) { $('#invIdea').value = b.dataset.ex; $('#invIdea').focus(); } });
    document.addEventListener('keydown', e => {
      const k = e.key;
      kIdx = (k === KONAMI[kIdx] || k.toLowerCase() === KONAMI[kIdx]) ? kIdx + 1 : (k === KONAMI[0] ? 1 : 0);
      if (kIdx === KONAMI.length) { kIdx = 0; retro = !retro; document.body.classList.toggle('retro', retro); toast(retro ? 'Retro mod: tüplü ekran açıldı.' : 'Retro mod kapandı.'); }
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (k.length === 1) { keyBuf = (keyBuf + k.toLowerCase()).slice(-12); if (/rosebud$|motherlode$/.test(keyBuf) && W() && U.mode !== 'menu') { keyBuf = ''; M.cheat(W()); toast('Bu şehirde hile yok. Kasan aynı, ama denediğini gazete yazdı.'); actionDone(); } }
      if (k === 'Escape') ['invOv', 'guideOv', 'awayOv'].forEach(id => { $('#' + id).hidden = true; });
    });
  }

  boot();
})();
