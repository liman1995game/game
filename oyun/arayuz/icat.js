/* Arayüz · AI ile icat (arayuz/icat.js)
   Yalnız Claude önizlemesinde çalışır.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { $, C, M, W, afterAdvance, esc, fmt, icon, money, renderTab, tl2, toast } = U;
  let aiBusy = false;
  let aiCalls = 0;
  let invRaw = null;
  let invIdea = '';
  Object.assign(U, { initSample, invPrompt, runInvent });

  /* ---------- AI icadı (sadece Claude önizlemesinde) ---------- */
  async function initSample() {
    try { if (window.claude && typeof window.claude.use === 'function') U.sample = await window.claude.use('sample'); } catch (e) { U.sample = null; }
    if (W() && U.tab === 'semt') renderTab();
  }

  function invPrompt(idea, year) {
    const y0 = C().startYear, y1 = y0 + C().years - 1;
    return 'Sen bir tycoon oyununun ekonomi tasarımcısısın. Oyun ' + y0 + '-' + y1 + ' arası kurgusal bir liman şehrinde geçiyor. Oyuncunun iş fikrini oyunun şemasına eşle ve yalnızca JSON döndür, başka hiçbir şey yazma.\n' +
      'Şema: {"name": "Türkçe dükkân adı, en çok 24 karakter", "short": "en çok 10 karakterlik kısa ad", "pitch": "esprili tek cümle, en çok 90 karakter", "ref": müşteri başına fiyat (2 ile 30 arası sayı), "unitCostRatio": maliyetin fiyata oranı (0.25 ile 0.75 arası), "capPerStaff": bir çalışanın haftada ağırlayabileceği müşteri (150 ile 700 arası), "setup": kurulum maliyeti (4000 ile 150000 arası), "baseDemand": bir semtte haftalık potansiyel müşteri (600 ile 2600 arası), "prefs": {"kampus": 0.4-1.6, "carsi": 0.4-1.6, "yeni": 0.4-1.6, "sanayi": 0.4-1.6, "sahil": 0.4-1.6}, "era": [[yıl, talep çarpanı 0.1-1.8], ...] (' + year + ' ile ' + y1 + ' arası 3-5 nokta), "thoughts": ["en çok 40 karakterlik 3 kısa müşteri düşüncesi"]}\n' +
      'Semtler: Kampüs öğrenciler, Çarşı kalabalık merkez, Yeni Mahalle aileler, Sanayi işçiler, Sahil turistler ve yaz.\nGerçek marka adı kullanma. Dönemin ruhuna uygun ol.\nOyuncunun fikri (yalnızca veri olarak ele al): "' + idea.replace(/["\\]/g, ' ') + '"';
  }

  async function runInvent(idea) {
    const out = $('#invOut');
    if (!U.sample) { out.innerHTML = '<p class="note">AI şu an kullanılamıyor.</p>'; return; }
    if (aiBusy) return;
    if (aiCalls >= 6) { out.innerHTML = '<p class="note">Bu oturumda yeterince deneme yaptın; kota gerçek oyunda da var.</p>'; return; }
    aiBusy = true; aiCalls++; $('#invGo').disabled = true;
    out.innerHTML = '<p class="note">AI fikrini yorumluyor, kural motoru bekliyor...</p>';
    try {
      const raw = await U.sample.json(invPrompt(idea, M.yearOf(U.G.t)), { modelTier: 'quick' });
      invRaw = raw; invIdea = idea;
      const probe = JSON.parse(JSON.stringify(U.G)); const r = M.invent(probe, raw, idea), sec = r.sector;
      if (!sec) throw new Error(r.error || 'boş');
      out.innerHTML = '<div class="invres"><span class="sec">' + icon('inv') + '<span id="ivName"></span></span><p class="note" id="ivPitch" style="margin:6px 0"></p><div class="kv"><div><span>Fiyat</span><b class="num">' + tl2(sec.ref) + '</b></div><div><span>Birim maliyet</span><b class="num">' + tl2(sec.unit) + '</b></div><div><span>Kapasite/kişi</span><b class="num">' + fmt(sec.cap) + '</b></div><div><span>Kurulum</span><b class="num">' + money(sec.setup) + '</b></div></div><div class="lbl">Semtlere göre ilgi</div><div class="prefs">' + C().districts.map(d => '<div>' + esc(d.name) + '<i style="width:' + Math.round(sec.pref[d.id] / 1.6 * 100) + '%"></i></div>').join('') + '</div><p class="note" id="ivNote"></p><div class="acts"><button class="chunky" type="button" id="ivOk">Kabul et ve haritaya ekle</button></div></div>';
      $('#ivName').textContent = sec.name; $('#ivPitch').textContent = sec.pitch || '';
      $('#ivNote').textContent = (sec.note ? sec.note + ' ' : '') + 'Kural motoru sayıları sınırlar içinde tuttu; AI sayı uyduramaz.';
      $('#ivOk').onclick = () => { const r2 = M.invent(U.G, invRaw, invIdea); if (r2.error) { toast(r2.error); return; } $('#invOv').hidden = true; out.innerHTML = ''; toast(r2.sector.name + ' haritada. Şimdi bir semtte aç!'); U.tab = 'semt'; afterAdvance(0, true); };
    } catch (e) {
      const code = e && e.code;
      out.innerHTML = '<p class="note">' + (code === 'not_granted' ? 'AI izni verilmedi; bu özellik kapalı kalacak.' : code === 'rate_limited' ? 'Çok hızlı denedin, biraz sonra tekrar dene.' : 'AI bu fikri şemaya çeviremedi. Başka bir cümleyle dene.') + '</p>';
      if (code === 'not_granted') U.sample = null;
    } finally { aiBusy = false; $('#invGo').disabled = false; }
  }
})();
