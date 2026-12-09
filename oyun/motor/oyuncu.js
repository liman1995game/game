/* Motor · oyuncu hamleleri (motor/oyuncu.js)
   Arayüzün çağırdığı hamleler (string dönerse hata mesajıdır), pazar payı, AI icadı.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, LONG_WEEKS, SEC, SHORT_WEEKS, addNews, addShop, addXP, alert, clamp, closeShopInternal, demandOf, firm, fitTill, fracYear, loanLimit, logoId, player, str, yearOf } = LM;
  Object.assign(LM, { canOpen, openShop, playerShop, closeShop, setPrice, setStaff, setQuality, signContract, acceptTender, startAuction, setAds, setManager, borrow, repay, cheat, setLogo, marketShares, invent });

  /* ---------- oyuncu aksiyonları ---------- */
  function canOpen(g, did, sid) {
    const sec = SEC(g, sid), p = player(g);
    if (g.over) return 'Sezon bitti';
    if (!sec || !C.DIST[did]) return 'Bilinmeyen dükkân';
    if (g.t < sec.unlock) return yearOf(sec.unlock) + '\'de açılır';
    if (p.cash < sec.setup) return 'Kasa yetmiyor';
    return '';
  }

  function openShop(g, did, sid) {
    const why = canOpen(g, did, sid); if (why) return why;
    const sec = SEC(g, sid), p = player(g);
    p.cash -= sec.setup; fitTill(g);
    const s = addShop(g, p, did, sid, 2);
    if (!g.market[did + ':' + sid]) g.market[did + ':' + sid] = { D: demandOf(g, C.DIST[did], sec, g.t), served: 0, hD: 0, hServed: 0, lw: null };
    addNews(g, p.name + ' ' + C.DIST[did].loc + ' ' + sec.short + ' açtı.', 'you');
    if (sec.unlock > 0 && g.t - sec.unlock <= 26) g.flags.wave = true;
    const c = p.contracts[sid];
    if (!c || c.ends <= g.t) alert(g, sec.name + ' için tedarik sözleşmen yok: malzemeyi %45 pahalı alıyorsun. Sözleşmeler sekmesinden imzala.', 'warn');
    g.jobs = [];
    return s;
  }

  function playerShop(g, id) { const s = g.shops.find(x => x.id === id); return s && s.firm === 'p' ? s : null; }

  function closeShop(g, id) { const s = playerShop(g, id); if (!s || s.frozen) return; addNews(g, player(g).name + ' ' + C.DIST[s.district].name + ' ' + SEC(g, s.sector).short + ' şubesini kapattı.', 'you'); closeShopInternal(g, s, false); }

  function setPrice(g, id, price) { const s = playerShop(g, id); if (!s || s.frozen) return; const sec = SEC(g, s.sector); s.price = +clamp(price, sec.ref * 0.6, sec.ref * 1.8).toFixed(2); }

  function setStaff(g, id, n) { const s = playerShop(g, id); if (!s || s.frozen) return; s.staff = Math.round(clamp(n, 1, 6)); }

  function setQuality(g, id, q) { const s = playerShop(g, id); if (!s || s.frozen) return; s.quality = Math.round(clamp(q, 1, 3)); }

  function signContract(g, sid, type) {
    const p = player(g), sec = SEC(g, sid); if (!sec) return;
    const fresh = !p.contracts[sid] || p.contracts[sid].ends <= g.t;
    p.contracts[sid] = { type, ends: g.t + (type === 'long' ? LONG_WEEKS : SHORT_WEEKS) };
    g.alerts = g.alerts.filter(a => a.text.indexOf(sec.name + ' için tedarik sözleşmen yok') !== 0 && a.text.indexOf(sec.name + ' tedarik sözleşmen') !== 0);
    addNews(g, sec.name + ' için ' + (type === 'long' ? '2 yıllık' : '6 aylık') + ' tedarik sözleşmesi imzalandı.', 'you');
    if (fresh) addXP(g, 'pazarlik', C.dev.pts.sozlesme, 'Tedarik sözleşmesi imzaladın');
  }

  function acceptTender(g, id) {
    const td = g.tenders.find(x => x.id === id); if (!td) return 'Yok';
    if (td.state !== 'open' && td.state !== 'renewal') return 'Kapalı';
    if (!g.shops.some(s => s.firm === 'p' && s.district === td.district && s.sector === td.sector)) return 'Önce bu semtte ' + SEC(g, td.sector).short + ' aç';
    td.state = 'active'; td.owner = 'p'; td.ends = g.t + td.weeks;
    g.alerts = g.alerts.filter(a => a.text.indexOf('"' + td.name + '"') < 0);
    addNews(g, player(g).name + ', "' + td.name + '" sözleşmesini aldı.', 'you');
    addXP(g, 'pazarlik', C.dev.pts.ihale, 'İhale aldın');
    return '';
  }

  function startAuction(g, id) {
    const s = playerShop(g, id); if (!s || s.auction) return;
    s.auction = { ends: g.t + 4, bids: [], high: 0, highFirm: null, ext: 0, vals: {} }; s.frozen = true;
    addNews(g, player(g).name + ', ' + C.DIST[s.district].name + ' ' + SEC(g, s.sector).short + ' şubesini açık ihaleye çıkardı.', 'you');
  }

  function setAds(g, v) { player(g).ads = clamp(v, 0, 5000); }

  function setManager(g, on) { player(g).manager = !!on; }

  function borrow(g, amt) { const p = player(g); const room = loanLimit(g, p) - p.debt; const a = Math.max(0, Math.min(amt, room)); p.debt += a; p.cash += a; return a; }

  function repay(g, amt) { const p = player(g); const a = Math.max(0, Math.min(amt, p.debt, p.cash)); p.debt -= a; p.cash -= a; fitTill(g); return a; }

  function cheat(g) { g.flags.cheat = true; addNews(g, 'Biri yine hile kodu denedi. Bu şehirde hile yok.', 'you'); }

  function setLogo(g, id) { player(g).logo = logoId(id); }

  function marketShares(g, did, sid) {
    const mk = g.market[did + ':' + sid] || { D: 0 };
    const lw = mk.lw;
    const list = g.shops.filter(s => s.district === did && s.sector === sid).map(s => ({ s, f: firm(g, s.firm), sold: s.lw && lw ? s.lw.sold : 0, price: s.price }));
    const tot = list.reduce((a, x) => a + x.sold, 0);
    list.sort((a, b) => b.sold - a.sold);
    const D = lw ? lw.D : mk.D || 0;
    return { D, served: tot, lost: Math.max(0, D - tot), list, fresh: !lw };
  }

  const POTENTIAL = 5880;

  function invent(g, raw, idea) {
    if (g.inventQuota <= 0) return { error: 'Bu sezonluk icat hakkın bitti' };
    raw = raw || {};
    const id = 'inv' + (Object.keys(g.sectors).length + 1);
    const ref = clamp(raw.ref, 2, 30);
    const sec = { id, name: str(raw.name, 24) || 'Yeni İş', short: str(raw.short, 10) || 'Yeni', ref: +ref.toFixed(2),
      unit: +(ref * clamp(raw.unitCostRatio, 0.25, 0.75)).toFixed(2), cap: Math.round(clamp(raw.capPerStaff, 150, 700)),
      setup: Math.round(clamp(raw.setup, 4000, 150000) / 1000) * 1000, base: Math.round(clamp(raw.baseDemand, 600, 2600)), rentF: 1,
      unlock: g.t, unlockNews: '', pref: {}, era: [], open: [9, 22], peaks: [12, 18], weekend: 1.2, thoughts: [], insights: [], tenders: {}, suffixes: [],
      invented: true, pitch: str(raw.pitch, 100), idea: str(idea, 80), note: '' };
    C.districts.forEach(d => { sec.pref[d.id] = +clamp(raw.prefs && raw.prefs[d.id], 0.4, 1.6).toFixed(2); });
    const y0 = fracYear(g.t), yEnd = C.startYear + C.years;
    let era = Array.isArray(raw.era) ? raw.era.filter(p => Array.isArray(p) && p.length >= 2).map(p => [clamp(p[0], C.startYear, yEnd), +clamp(p[1], 0.1, 1.8).toFixed(2)]) : [];
    era.sort((a, b) => a[0] - b[0]); era = era.filter(p => p[0] >= Math.floor(y0));
    if (!era.length) era = [[Math.floor(y0), 0.8], [yEnd, 1]];
    if (era[0][0] > y0) era.unshift([Math.floor(y0), era[0][1]]);
    if (era.length < 2) era.push([yEnd, era[0][1]]);
    sec.era = era.slice(0, 8);
    sec.thoughts = (Array.isArray(raw.thoughts) ? raw.thoughts : []).map(x => str(x, 40)).filter(Boolean).slice(0, 3);
    if (!sec.thoughts.length) sec.thoughts = ['Bu da neymiş?', 'İlginç bir dükkân', 'Bir de bunu deneyelim'];
    sec.suffixes = [sec.short];
    const pot = sec.base * (sec.ref - sec.unit);
    if (pot > POTENTIAL * 1.25) { const k = POTENTIAL * 1.25 / pot; sec.base = Math.round(sec.base * k); sec.note = 'Kural motoru talebi %' + Math.round((1 - k) * 100) + ' kıstı (fazla kârlıydı).'; }
    else if (pot < POTENTIAL * 0.6) { const k = POTENTIAL * 0.6 / pot; sec.base = Math.round(sec.base * k); sec.note = 'Kural motoru talebi %' + Math.round((k - 1) * 100) + ' artırdı (oynanabilir olsun).'; }
    sec.setup = Math.max(sec.setup, Math.round(sec.base * (sec.ref - sec.unit) * 9 / 1000) * 1000);
    g.sectors[id] = sec; g.inventQuota--;
    C.districts.forEach(d => { g.market[d.id + ':' + id] = { D: demandOf(g, d, sec, g.t), served: 0, hD: 0, hServed: 0, lw: null }; });
    addNews(g, player(g).name + ' yeni bir iş icat etti: ' + sec.name + '. Şehir meraklı.', 'you');
    return { sector: sec };
  }

  Object.assign(LM, { POTENTIAL });
})(typeof window !== 'undefined' ? window : globalThis);
