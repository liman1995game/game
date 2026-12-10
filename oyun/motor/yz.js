/* Motor · yapay zekâ deneyimi (motor/yz.js) · ÖNİZLEME PROTOTİPİ
   İlke: yapay zekâ tasarlar, motor denetler. Yapay zekâdan gelen ham veri
   burada ölçeğe göre güvenli aralıklara kırpılır; ekonomiye yalnız kırpılmış
   kart girer. Hayal yol haritası, müdavimler ve köşe olayları g.yz'de durur.
   Müdavimler ekonomiyi değiştirmez: motorun hesapladığı talebi insan yüzüyle gösterir.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, QUTIL, SEC, W0, addNews, avg, clamp, demandOf, eraMult, fmt, player, rentOf, shopsOf, str, wageRate } = LM;

  /* ---------- ölçek ve eleman kademesi ----------
     Büyüdükçe mutlak kâr artar, geri dönüş süresi uzar.
     kur: kurulum aralığı (₺), fiyat: birim fiyat aralığı, talep: semtte haftalık birim talep aralığı,
     donus: hedef geri dönüş (hafta), kira: semt kirasının katı, kisi: hesapta varsayılan personel. */
  const OLCEK = [null,
    { ad: 'Tezgâh', kur: [3000, 12000], fiyat: [0.5, 15], talep: [0.5, 4000], donus: 10, kira: 0.5, kisi: 2 },
    { ad: 'Dükkân', kur: [12000, 50000], fiyat: [1, 40], talep: [0.5, 3000], donus: 15, kira: 1, kisi: 3 },
    { ad: 'İşletme', kur: [50000, 200000], fiyat: [2, 150], talep: [0.5, 2000], donus: 20, kira: 1.2, kisi: 4 },
    { ad: 'Atölye', kur: [200000, 800000], fiyat: [10, 800], talep: [0.5, 800], donus: 28, kira: 1.6, kisi: 5 },
    { ad: 'Fabrika', kur: [800000, 3000000], fiyat: [50, 5000], talep: [0.5, 300], donus: 38, kira: 2.5, kisi: 6 },
    { ad: 'Dev tesis', kur: [3000000, 10000000], fiyat: [200, 40000], talep: [0.2, 150], donus: 50, kira: 4, kisi: 6 }];
  const KADEME = [null, { ad: 'Tezgâhtar', f: 1 }, { ad: 'Usta', f: 1.5 }, { ad: 'Teknisyen', f: 2.5 }, { ad: 'Mühendis', f: 4 }, { ad: 'Uzman', f: 7 }];
  const AYAR = ['fiyat', 'kalite', 'personel'];
    const KART_HAKKI = 8;          // sezonda yapay zekâyla yeni kart (önizleme)
  const BUYUK = ['ilkdukkan', 'basamak', 'hayal', 'gitti', 'kurucu'];
  const NEDEN = { fiyat: 'fiyat yüksek', kalite: 'kalite düştü', kalabalik: 'çok kalabalık, bekletiliyor', tedarik: 'malzeme kötü', iyi: 'memnun', 'kalite+': 'kaliteyi seviyor', ucuz: 'fiyat hoşuna gidiyor' };
  /* hazır kartların genel türleri: yapay zekâ aynı işi yeniden icat etmesin */
  const HAZIR = { kahve: ['kahve-dukkani', 'kahvehane', 'kahve', 'kafe'], bufe: ['tost-bufesi', 'bufe', 'tostcu', 'tost'], video: ['video-kulubu', 'video-kiralama', 'videocu'],
    atari: ['atari-salonu', 'oyun-salonu', 'atari'], netkafe: ['internet-kafe', 'internet-kafesi', 'net-kafe'], gsm: ['gsm-bayii', 'cep-telefonu-bayii', 'gsm'] };

  /* ---------- durum ---------- */
  function yz(g) {
    if (!g.yz) g.yz = { v: 1, n: 0, oid: 0, hayal: null, mud: {}, olay: [], kose: [], koseT: -99, koseIste: false, koseOlay: 0, kartHak: KART_HAKKI, degisimHak: 1, ilkDukkan: null, sermaye: false };
    return g.yz;
  }

  function yzReconcile(g) {
    const Y = g.yz; if (!Y || typeof Y !== 'object') { delete g.yz; return; }
    if (!isFinite(Y.n)) Y.n = 0; if (!isFinite(Y.oid)) Y.oid = 0;
    if (!Y.mud || typeof Y.mud !== 'object') Y.mud = {};
    ['olay', 'kose'].forEach(k => { if (!Array.isArray(Y[k])) Y[k] = []; });
    if (!isFinite(Y.koseT)) Y.koseT = -99; if (!isFinite(Y.koseOlay)) Y.koseOlay = 0;
    if (!isFinite(Y.kartHak)) Y.kartHak = KART_HAKKI; if (!isFinite(Y.degisimHak)) Y.degisimHak = 1;
    if (Y.hayal && Y.hayal.sira === undefined) Y.hayal.sira = null;
  }

  function olay(g, tur, metin, shop) {
    const Y = yz(g);
    Y.olay.push({ id: ++Y.oid, t: g.t, tur, metin: str(metin, 160), shop: shop == null ? null : shop });
    if (Y.olay.length > 40) Y.olay.splice(0, Y.olay.length - 40);
    if (BUYUK.includes(tur)) Y.koseIste = true;
  }

  const TR = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'i̇': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
  function kanonOf(x) {
    return String(x || '').toLocaleLowerCase('tr').replace(/[çğıöşüâîû]|i̇/g, c => TR[c] || c).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || 'is';
  }

  /* aynı işin kartı zaten var mı: önce yapay zekâ kartları, sonra hazır kartlar */
  function kartBul(g, kanon) {
    const k = kanonOf(kanon);
    const yzk = Object.values(g.sectors || {}).find(s => s.yz && s.yz.kanon === k);
    if (yzk) return yzk.id;
    for (const id of Object.keys(HAZIR)) if (HAZIR[id].includes(k) && C.SEC[id]) return id;
    return null;
  }

  /* ---------- kart denetimi ---------- */
  /* en iyi semtte, en iyi personelle haftalık kâr tahmini (rakipsiz, mevsimsiz). eraK verilirse çağ çarpanı yerine o kullanılır. */
  function tahminHesap(g, sec, eraK) {
    let best = null;
    const p = player(g);
    C.districts.forEach(d => {
      const n = g.shops.filter(s => s.district === d.id && s.sector === sec.id).length, staffD = g.shops.filter(s => s.district === d.id).reduce((a, s) => a + s.staff, 0);
      const D = sec.base * (sec.pref[d.id] || 1) * (eraK != null ? eraK : eraMult(sec, g.t)) * d.traffic;
      for (let st = 1; st <= 6; st++) {
        const sold = Math.min(sec.cap * st, D / (n + 1 + W0));
        const F = rentOf(g, d) * sec.rentF + st * wageRate(g, d, p, staffD + st) * (sec.wageF || 1);
        const kar = sold * (sec.ref - sec.unit) - F;
        if (!best || kar > best.kar) best = { d: d.id, kisi: st, kar, F, ucret: wageRate(g, d, p, staffD + st) * (sec.wageF || 1) };
      }
    });
    return best;
  }

  /* sezonun kalanında ortalama çağ çarpanı */
  function eraOrt(sec, t) { let s = 0, n = 0; for (let x = t; x < C.WEEKS; x += 13) { s += eraMult(sec, x); n++; } return n ? s / n : eraMult(sec, t); }

  /* kapasite: en iyi semtte yakalanan talebi ölçeğin varsayılan personeli karşılasın; yapay zekânın değeri bu aralıkta kalır */
  function capOf(sec, O, raw, eK) {
    const D = sec.base * Math.max.apply(null, Object.values(sec.pref)) * eK * 1.25 / (1 + W0);
    const c = clamp(raw, Math.max(D / 6, D / (O.kisi * 1.5)), D / Math.max(1, O.kisi * 0.67));
    return Math.max(0.2, c >= 10 ? Math.round(c) : +c.toFixed(1));
  }

  function eraNorm(raw) {
    const yEnd = C.startYear + C.years;
    let era = Array.isArray(raw) ? raw.filter(p => Array.isArray(p) && p.length >= 2).map(p => [Math.round(clamp(p[0], C.startYear, yEnd)), +clamp(p[1], 0.1, 2).toFixed(2)]) : [];
    const by = {}; era.forEach(p => { by[p[0]] = p[1]; });
    era = Object.keys(by).map(Number).sort((a, b) => a - b).map(y => [y, by[y]]);
    if (!era.length) era = [[C.startYear, 1], [yEnd, 1]];
    if (era[0][0] > C.startYear) era.unshift([C.startYear, era[0][1]]);
    if (era[era.length - 1][0] < yEnd) era.push([yEnd, era[era.length - 1][1]]);
    let s = 0, n = 0;
    for (let y = 0; y < C.years; y++) { s += eraMult({ era }, y * 52 + 26); n++; }
    const m = n ? s / n : 1;
    if (m > 1.15) { const k = 1.15 / m; era = era.map(p => [p[0], +Math.max(0.1, p[1] * k).toFixed(2)]); return { era: era.slice(0, 10), not: 'Çağ eğrisi fazla iyimserdi; motor ortalamayı düşürdü.' }; }
    return { era: era.slice(0, 10), not: '' };
  }

  /* raw: yapay zekânın kartı. opts: { olcek (yol haritası basamağı), basamak, fikir, kurucu, ilk, bedava } */
  function kartKur(g, raw, opts) {
    opts = opts || {}; raw = raw && typeof raw === 'object' ? raw : {};
    const Y = yz(g), notlar = [];
    if (!opts.bedava && Y.kartHak <= 0) return { error: 'Bu sezonluk kart hakkın bitti' };
    let ol = Math.round(clamp(raw.olcek, 1, 6));
    if (opts.olcek) { const o2 = Math.round(clamp(ol, opts.olcek - 1, opts.olcek + 1)); if (o2 !== ol) notlar.push('Ölçek yol haritasındaki basamağa göre ' + o2 + ' oldu.'); ol = o2; }
    ol = Math.max(1, Math.min(6, ol));
    const O = OLCEK[ol], model = raw.model === 'sozlesme' ? 'sozlesme' : 'yaya', el = raw.eleman || {};
    const kad = Math.round(clamp(el.kademe, 1, Math.min(5, ol + 1)));
    const rk = Number(raw.kurulum), K0 = clamp(rk, O.kur[0], O.kur[1]);
    const setup = K0 >= 100000 ? Math.round(K0 / 10000) * 10000 : Math.round(K0 / 1000) * 1000;
    if (isFinite(rk) && (rk > O.kur[1] * 1.05 || rk < O.kur[0] * 0.95)) notlar.push('Kurulum bu ölçeğin aralığına çekildi (' + fmt(O.kur[0]) + '–' + fmt(O.kur[1]) + ' ₺).');
    const ref0 = clamp(raw.fiyat, O.fiyat[0], O.fiyat[1]), ref = ref0 >= 100 ? Math.round(ref0) : +ref0.toFixed(2);
    const unit = +(ref * clamp(raw.birimMaliyetOrani, 0.2, 0.8)).toFixed(2);
    const talep0 = clamp(raw.talep, O.talep[0], O.talep[1]);
    let open, peaks, weekend;
    const sa = raw.saatler || {};
    if (model === 'sozlesme') { open = [8, 18]; peaks = [10, 14]; weekend = 0.4; }
    else {
      const a = Math.round(clamp(sa.acik && sa.acik[0], 0, 22)), b = Math.round(clamp(sa.acik && sa.acik[1], a + 4, a + 20));
      open = [a, b];
      peaks = (Array.isArray(sa.yogun) ? sa.yogun : []).map(h => Math.round(clamp(h, a, b - 1))).filter((h, i, arr) => arr.indexOf(h) === i).slice(0, 4);
      if (!peaks.length) peaks = [Math.round((a + b) / 2)];
      weekend = +clamp(raw.haftaSonu, 0.3, 1.6).toFixed(2);
    }
    const pref = {};
    C.districts.forEach(d => { const v = clamp(raw.semtIlgisi && raw.semtIlgisi[d.id], 0.3, 1.8); pref[d.id] = +(model === 'sozlesme' ? 1 + (v - 1) * 0.3 : v).toFixed(2); });
    const pm = avg(Object.values(pref)); if (pm > 1.1) Object.keys(pref).forEach(k => { pref[k] = +(pref[k] * 1.1 / pm).toFixed(2); });
    const E = eraNorm(raw.cag); if (E.not) notlar.push(E.not);

    const kitleler = (Array.isArray(raw.kitleler) ? raw.kitleler : []).slice(0, 4).map(k => ({ ad: str(k && k.ad, 18), pay: clamp(k && k.pay, 0.05, 1) })).filter(k => k.ad);
    const top = kitleler.reduce((s, k) => s + k.pay, 0) || 1; kitleler.forEach(k => { k.pay = +(k.pay / top).toFixed(2); });
    const etiket = {}, ipucu = {};
    (Array.isArray(raw.ayarlar) ? raw.ayarlar : []).forEach(a => { if (a && AYAR.includes(a.tur) && !etiket[a.tur]) { etiket[a.tur] = str(a.etiket, 22); ipucu[a.tur] = str(a.ipucu, 80); } });
    const thoughts = (Array.isArray(raw.dusunceler) ? raw.dusunceler : []).map(x => str(x, 40)).filter(Boolean).slice(0, 3);
    const insights = (Array.isArray(raw.ipuclari) ? raw.ipuclari : []).map(x => str(x, 110)).filter(Boolean).slice(0, 2);
    const name = str(raw.ad, 24) || str(opts.fikir, 24) || 'Yeni İş', short = str(raw.kisa, 10) || name.slice(0, 10);
    const id = 'yz' + (++Y.n);
    const sec = { id, name, short, ref, unit, cap: 1, setup, base: talep0, rentF: O.kira, unlock: g.t, unlockNews: '', pref, era: E.era, open, peaks, weekend,
      thoughts: thoughts.length ? thoughts : ['Bu da neymiş?', 'İlginç bir dükkân', 'Bir de bunu deneyelim'], insights, tenders: {}, suffixes: [short],
      invented: true, pitch: str(raw.slogan, 100), idea: str(opts.fikir, 80), note: notlar.join(' '), wageF: KADEME[kad].f,
      yz: { kanon: kanonOf(raw.kanon || name), olcek: ol, olcekAd: O.ad, model, kademe: kad, rol: str(el.rol, 18) || KADEME[kad].ad, kitleler, etiket, ipucu,
        donemNotu: str(raw.donemNotu, 160), kurucu: str(opts.kurucu, 28) || player(g).name, ilk: !!opts.ilk, notlar, t: g.t, basamak: opts.basamak == null ? null : opts.basamak, acildi: null } };
    /* kâr bandı: en iyi semtte ve sezonun kalanının ortalama çağında haftalık kâr, hedef geri dönüşün
       1,5 katı hızı ile 3 katı yavaşlığı arasında kalır. Yapay zekânın talep tahmini bu bant içinde belirleyicidir. */
    const eK = eraOrt(sec, g.t), Phedef = setup / O.donus, Pmax = Phedef * 1.5, Pmin = Phedef / 3;
    const karAt = x => { sec.base = x; sec.cap = capOf(sec, O, raw.kapasite, eK); return tahminHesap(g, sec, eK).kar; };
    const k0 = karAt(talep0), hedef = k0 > Pmax ? Pmax : k0 < Pmin ? Pmin : null;
    if (hedef != null) {
      /* kâr tabanla birlikte artar: ikiye bölerek bandın kenarını bul */
      let lo = hedef === Pmax ? 0.05 : talep0, hi = talep0;
      if (hedef === Pmin) while (karAt(hi) < hedef && hi < 1e8) hi *= 2;
      for (let i = 0; i < 48; i++) { const mid = (lo + hi) / 2; if (karAt(mid) < hedef) lo = mid; else hi = mid; }
      karAt(hedef === Pmax ? lo : hi);
    }
    sec.base = sec.base >= 100 ? Math.round(sec.base) : +sec.base.toFixed(2);
    sec.cap = capOf(sec, O, raw.kapasite, eK);
    const oran = sec.base / Math.max(0.05, talep0);
    if (oran < 0.97) notlar.push('Talep fazla iyimserdi; motor %' + Math.round((1 - oran) * 100) + ' kıstı.');
    else if (oran > 1.03) notlar.push('Talep çok düşüktü; motor işi ancak ayakta kalacak kadar canlandırdı. Zor bir iş.');
    sec.note = notlar.join(' ');
    g.sectors[id] = sec;
    if (!opts.bedava) Y.kartHak--;
    C.districts.forEach(d => { g.market[d.id + ':' + id] = { D: demandOf(g, d, sec, g.t), served: 0, hD: 0, hServed: 0, lw: null }; });
    if (opts.basamak != null && Y.hayal && Y.hayal.basamaklar[opts.basamak]) Y.hayal.basamaklar[opts.basamak].kart = id;
    addNews(g, player(g).name + ' Liman\'a yeni bir iş getirdi: ' + name + (sec.yz.ilk ? '. Şehirde bir ilk!' : '.'), 'you');
    if (sec.yz.ilk) olay(g, 'kurucu', name + ' kartının kurucusu oldun.');
    return { sector: sec, notlar };
  }

  /* var olan kartı bir basamağa bağla (yapay zekâ çağrısı gerekmez) */
  function kartBagla(g, sid, basamak) {
    const Y = yz(g), b = Y.hayal && Y.hayal.basamaklar[basamak];
    if (!b || !SEC(g, sid)) return { error: 'Kart bulunamadı' };
    b.kart = sid; yzKontrol(g);
    return { sector: SEC(g, sid) };
  }

  /* kart önizlemesi için: en iyi semtte varsayılan personelle tahmini haftalık kâr ve geri dönüş */
  function kartTahmin(g, sid) {
    const sec = SEC(g, sid); if (!sec) return null;
    const e = tahminHesap(g, sec), o = tahminHesap(g, sec, eraOrt(sec, g.t));
    return { semt: e.d, kisi: e.kisi, kar: Math.round(e.kar), karOrt: Math.round(o.kar), donus: o.kar > 0 ? Math.ceil(sec.setup / o.kar) : null, ucret: Math.round(e.ucret) };
  }

  /* ---------- hayal ve yol haritası ---------- */
  function hayalKur(g, raw, metin) {
    const Y = yz(g); raw = raw && typeof raw === 'object' ? raw : {};
    if (Y.hayal && Y.degisimHak <= 0) return { error: 'Bu sezon hayalini bir kez değiştirdin' };
    const h = raw.hayal || {}, ol = Math.round(clamp(h.olcek, 1, 6));
    let bs = (Array.isArray(raw.basamaklar) ? raw.basamaklar : []).slice(0, 5).map(b => {
      const tur = b && b.tur === 'is' ? 'is' : 'dukkan';
      return { ad: str(b && b.ad, 34) || 'Basamak', tur, aciklama: str(b && b.aciklama, 130), hedef: str(b && b.hedef, 70), ipucu: str(b && b.ipucu, 70),
        olcek: tur === 'is' ? 0 : Math.round(clamp(b && b.olcek, 1, 6)), hedefPara: tur === 'is' ? Math.round(clamp(b && b.hedefPara, 2000, 300000) / 500) * 500 : 0,
        kart: null, tamam: false, tT: null, son: false };
    });
    bs = bs.filter((b, i) => b.tur !== 'is' || i === 0);
    if (!bs.length || bs[bs.length - 1].tur !== 'dukkan') bs.push({ ad: str(h.ad, 34) || 'Hayalin', tur: 'dukkan', aciklama: str(h.ozet, 130), hedef: 'Hayalindeki işi aç', ipucu: '', olcek: ol, hedefPara: 0, kart: null, tamam: false, tT: null, son: false });
    const L = bs[bs.length - 1]; L.olcek = ol; L.son = true;
    for (let i = 0; i < bs.length - 1; i++) {
      if (bs[i].tur !== 'dukkan') continue;
      bs[i].olcek = Math.min(bs[i].olcek, ol);
      const prev = bs.slice(0, i).reverse().find(x => x.tur === 'dukkan');
      if (prev && bs[i].olcek < prev.olcek) bs[i].olcek = prev.olcek;
    }
    const degis = !!Y.hayal;
    Y.hayal = { metin: str(metin, 120), ad: str(h.ad, 28) || 'Hayalin', ozet: str(h.ozet, 150), olcek: ol, donemNotu: str(raw.donemNotu, 170), uygun: raw.uygun !== false, basamaklar: bs, t: g.t, gerceklesti: null, sira: null };
    if (degis) Y.degisimHak--;
    addNews(g, player(g).name + ' Liman\'a bir hayalle geldi: ' + Y.hayal.ad + '.', 'you');
    yzKontrol(g);
    return { hayal: Y.hayal };
  }

  /* basamakları, ilk dükkânı ve kurucu haberlerini denetler; arayüz her hamleden sonra, motor her hafta çağırır */
  function yzKontrol(g) {
    const Y = g.yz; if (!Y) return;
    const p = player(g), mine = shopsOf(g, 'p');
    if (mine.length && !Y.ilkDukkan) { Y.ilkDukkan = g.t; const s = mine[0]; olay(g, 'ilkdukkan', 'İlk dükkânın açıldı: ' + C.DIST[s.district].name + ', ' + SEC(g, s.sector).name + '.', s.id); }
    mine.forEach(s => {
      const sec = SEC(g, s.sector);
      if (sec && sec.yz && sec.yz.ilk && sec.yz.acildi == null) { sec.yz.acildi = g.t; addNews(g, 'Liman\'da bir ilk: ' + sec.name + ' ' + C.DIST[s.district].loc + ' açıldı. Kurucusu ' + p.name + '.', 'city'); }
    });
    if (!Y.hayal) return;
    const kanonu = sid => { const k = SEC(g, sid); return k && k.yz ? k.yz.kanon : sid; };
    Y.hayal.basamaklar.forEach(b => {
      if (b.tamam) return;
      let ok = false;
      if (b.tur === 'is') ok = p.cash >= b.hedefPara || mine.length > 0;
      else if (b.kart) { const kan = kanonu(b.kart); ok = mine.some(s => s.sector === b.kart || kanonu(s.sector) === kan); }
      if (ok) { b.tamam = true; b.tT = g.t; if (!b.son) { olay(g, 'basamak', 'Yol haritasında bir basamak tamam: ' + b.ad + '.'); addNews(g, p.name + ' hayal yolunda ilerliyor: ' + b.ad + '.', 'you'); } }
    });
    const bs = Y.hayal.basamaklar;
    /* yol yürüdükçe açılır: oyuncu yalnız geçtiği basamakları ve sıradakini görür */
    const sira = bs.findIndex(b => !b.tamam);
    if (Y.hayal.sira !== sira) {
      const ilk = Y.hayal.sira == null; Y.hayal.sira = sira;
      if (!ilk && sira >= 0) olay(g, 'acildi', 'Hayal yolunda yeni bir basamak açıldı: ' + bs[sira].ad + '.');
    }
    if (!Y.hayal.gerceklesti && bs.length && bs[bs.length - 1].tamam) {
      Y.hayal.gerceklesti = g.t; olay(g, 'hayal', 'Hayalin gerçek oldu: ' + Y.hayal.ad + '.');
      addNews(g, p.name + ' hayalini gerçekleştirdi: ' + Y.hayal.ad + '! Liman bunu konuşuyor.', 'you');
    }
  }

  /* ---------- müdavimler ---------- */
  function mudKur(g, shopId, list) {
    const s = g.shops.find(x => x.id === shopId && x.firm === 'p'); if (!s) return { error: 'Dükkân bulunamadı' };
    const src = Array.isArray(list) ? list : list && Array.isArray(list.mudavimler) ? list.mudavimler : [];
    const arr = src.slice(0, 7).map((m, i) => ({
      ad: str(m && m.ad, 22) || 'Müşteri', yas: Math.round(clamp(m && m.yas, 16, 90)), meslek: str(m && m.meslek, 24), huy: str(m && m.huy, 64),
      aliskanlik: str(m && m.aliskanlik, 64), soz: str(m && m.soz, 64),
      fiyat: +clamp(m && m.fiyat, 0, 1).toFixed(2), kalite: +clamp(m && m.kalite, 0, 1).toFixed(2), sabir: +clamp(m && m.sabir, 0, 1).toFixed(2),
      durum: i < 5 ? 'aktif' : 'yolda', memnun: 60, seri: 0, neden: 'iyi', tGel: i < 5 ? g.t : null, tGit: null }));
    if (!arr.length) return { error: 'Müdavim listesi boş geldi' };
    yz(g).mud[shopId] = { t: g.t, list: arr };
    return { list: arr };
  }

  /* hafta kapanışında: fiyat, kalite, kalabalık ve tedarik müdavimlerin memnuniyetini değiştirir (rastgelelik yok) */
  function mudHafta(g) {
    const Y = g.yz;
    Object.keys(Y.mud).forEach(k => {
      const id = Number(k), s = g.shops.find(x => x.id === id && x.firm === 'p'), rec = Y.mud[k];
      if (!s) { delete Y.mud[k]; return; }
      const L = s.lw, sec = SEC(g, s.sector); if (!L || !sec || s.frozen) return;
      const r = s.price / sec.ref, q = QUTIL[s.quality] || 0, kalabalik = L.desired > L.sold * 1.08 + 1, tedariksiz = (L.sup || 1) > 1.2;
      let geldi = false;
      rec.list.forEach(m => {
        if (m.durum === 'gitti') return;
        if (m.durum === 'yolda') { if (!geldi && L.util >= 0.65 && L.profit > 0) { m.durum = 'aktif'; m.tGel = g.t; m.memnun = 62; geldi = true; olay(g, 'geldi', m.ad + ' artık ' + sec.short + ' müdavimin.', id); } return; }
        const fF = -140 * m.fiyat * Math.max(0, r - 1) + 50 * m.fiyat * Math.max(0, 1 - r), kF = 90 * m.kalite * q, bF = kalabalik ? -32 * (1 - m.sabir) : 0, tF = tedariksiz ? -14 * m.kalite : 0;
        const hedef = clamp(62 + fF + kF + bF + tF, 0, 100);
        m.memnun = Math.round(m.memnun + (hedef - m.memnun) * 0.5);
        const neg = [['fiyat', fF], ['kalite', kF], ['kalabalik', bF], ['tedarik', tF]].sort((a, b) => a[1] - b[1])[0];
        m.neden = m.memnun >= 60 ? (kF > 10 ? 'kalite+' : fF > 5 ? 'ucuz' : 'iyi') : neg[1] < -5 ? neg[0] : 'iyi';
        if (m.memnun < 30) {
          m.seri = Math.min(0, m.seri) - 1;
          if (m.durum !== 'kirgin') { m.durum = 'kirgin'; olay(g, 'kirgin', m.ad + ' kırgın: ' + NEDEN[m.neden] + '.', id); }
          if (m.seri <= -2) { m.durum = 'gitti'; m.tGit = g.t; olay(g, 'gitti', m.ad + ' artık ' + sec.short + ' dükkânına gelmiyor: ' + NEDEN[m.neden] + '.', id); }
        } else if (m.memnun >= 78) {
          m.seri = Math.max(0, m.seri) + 1;
          if (m.seri >= 3 && m.durum !== 'sadik') { m.durum = 'sadik'; olay(g, 'sadik', m.ad + ' sadık müdavimin oldu.', id); }
        } else { m.seri = 0; if (m.durum === 'kirgin' || (m.durum === 'sadik' && m.memnun < 60)) m.durum = 'aktif'; }
      });
    });
  }

  /* ---------- köşe ---------- */
  function koseBekliyor(g) { const Y = g.yz; return !!(Y && Y.koseIste && (Y.hayal || shopsOf(g, 'p').length)); }

  function koseVeri(g) {
    const Y = yz(g), p = player(g), mine = shopsOf(g, 'p');
    const mud = [];
    mine.forEach(s => { const r = Y.mud[s.id]; if (r) r.list.filter(m => m.durum !== 'yolda').forEach(m => mud.push(m.ad + ' (' + SEC(g, s.sector).short + ', ' + ({ aktif: 'gelmeye devam ediyor', sadik: 'sadık', kirgin: 'kırgın', gitti: 'artık gelmiyor' }[m.durum]) + (m.durum === 'kirgin' || m.durum === 'gitti' ? ': ' + NEDEN[m.neden] : '') + ')')); });
    return {
      tarih: LM.dateLabel(g.t), oyuncu: p.name, kasa: Math.round(p.cash), sozlesmeliIs: p.job ? true : false,
      hayal: Y.hayal ? (() => { const bs = Y.hayal.basamaklar, i = bs.findIndex(b => !b.tamam); return { ad: Y.hayal.ad, gecilenBasamaklar: bs.filter(b => b.tamam).map(b => b.ad), suankiBasamak: i >= 0 ? bs[i].ad : null, gerceklesti: !!Y.hayal.gerceklesti }; })() : null,
      dukkanlar: mine.slice(0, 6).map(s => { const sec = SEC(g, s.sector), L = s.lw || {}; return { is: sec.name, semt: C.DIST[s.district].name, gecenHaftaMusteri: Math.round((L.sold || 0) + (L.tenderUnits || 0)), gecenHaftaKar: Math.round(L.profit || 0), fiyat: s.price, piyasaFiyati: sec.ref, kalite: ['', 'ekonomik', 'standart', 'lüks'][s.quality] || 'standart', doluluk: Math.round((L.util || 0) * 100) + '%' }; }),
      mudavimler: mud.slice(0, 10),
      sonOlaylar: Y.olay.filter(o => o.id > Y.koseOlay).slice(-10).map(o => o.metin),
      sehirden: (g.paper && g.paper.head ? [g.paper.head] : []).concat(g.news.filter(n => n.kind === 'city' || n.kind === 'event').slice(0, 4).map(n => n.text))
    };
  }

  function koseKaydet(g, raw) {
    const Y = yz(g); raw = raw && typeof raw === 'object' ? raw : {};
    const metin = str(raw.metin, 1000); if (!metin) return { error: 'Köşe boş geldi' };
    const mk = raw.mektup && typeof raw.mektup === 'object' && str(raw.mektup.metin, 260) ? { kimden: str(raw.mektup.kimden, 40) || 'Bir okur', metin: str(raw.mektup.metin, 260) } : null;
    const k = { t: g.t, baslik: str(raw.baslik, 70) || 'Esnaf köşesi', metin, mektup: mk };
    Y.kose.push(k); if (Y.kose.length > 8) Y.kose.shift();
    Y.koseT = g.t; Y.koseIste = false; Y.koseOlay = Y.oid;
    return { kose: k };
  }

  /* ---------- hafta kapanışı (motor/hafta.js çağırır) ---------- */
  function yzHafta(g) {
    if (!g.yz) return;
    mudHafta(g);
    yzKontrol(g);
    const Y = g.yz;
    if ((Y.hayal || shopsOf(g, 'p').length) && g.t - Y.koseT >= 4) Y.koseIste = true;
  }

  Object.assign(LM, { OLCEK, KADEME, yzHafta, yzKontrol });
  const api = root.LimanMotor;
  if (api) {
    const rec0 = api.reconcile;
    Object.assign(api, {
      yzOlcek: OLCEK, yzKademe: KADEME, yzNeden: NEDEN, yzDurum: yz, kanonOf, kartBul, kartKur, kartBagla, kartTahmin, hayalKur, yzKontrol, mudKur, koseBekliyor, koseVeri, koseKaydet,
      reconcile: g => { rec0(g); if (g && g.yz) yzReconcile(g); return g; }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
