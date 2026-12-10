/* ============================================================
   LİMAN 1995 · GLOBAL SAAT
   Herkes için aynı saat: veri/ayarlar.js içindeki sezon başlangıcından
   bu yana geçen gerçek süre oyun saatine çevrilir.
   Test için adres çubuğuna ?test=60 eklersen ayrı bir test dünyası
   60 kat hızlı akar (sadece senin tarayıcında, gerçek saati bozmaz).
   ============================================================ */
(function (root) {
  'use strict';
  const M = root.LimanMotor;
  const DAY = 86400000;

  function testSpeed() {
    try { const q = new URLSearchParams(root.location ? root.location.search : ''); const v = q.get('test'); if (v === null) return root.LIMAN_ONIZLEME && root.LIMAN_ONIZLEME.hiz > 0 ? Math.min(5000, root.LIMAN_ONIZLEME.hiz) : 0; const n = Number(v); return n >= 1 ? Math.min(5000, n) : 60; } catch (e) { return 0; }
  }
  function store(k, v) { try { if (v === undefined) return root.localStorage.getItem(k); root.localStorage.setItem(k, v); } catch (e) { return null; } return null; }

  function params() {
    const C = M.config(), A = C.A;
    const speed = testSpeed();
    let start = Date.parse(A.sezonBaslangic);
    if (!isFinite(start)) start = Date.UTC(2026, 11, 8, 6, 0, 0);
    const seasonMs = Math.max(1, Number(A.sezonGun) || 91) * DAY;
    if (speed) {
      let ts = Number(store('liman.v2.test.baslangic'));
      if (!ts || !isFinite(ts)) { ts = Date.now(); store('liman.v2.test.baslangic', String(ts)); }
      return { start: ts, seasonMs: seasonMs / speed, msPerHour: seasonMs / speed / C.HOURS, HOURS: C.HOURS, test: speed };
    }
    return { start, seasonMs, msPerHour: seasonMs / C.HOURS, HOURS: C.HOURS, test: 0 };
  }

  function now(at) {
    const P = params(), t = at == null ? Date.now() : at;
    if (t < P.start) return { before: true, msToStart: P.start - t, season: 1, H: 0, seasonStart: P.start, seasonEnd: P.start + P.seasonMs, msPerHour: P.msPerHour, test: P.test, HOURS: P.HOURS };
    const k = Math.floor((t - P.start) / P.seasonMs);
    const seasonStart = P.start + k * P.seasonMs;
    const H = (t - seasonStart) / P.msPerHour;
    return { before: false, season: k + 1, H: Math.min(P.HOURS, H), seasonStart, seasonEnd: seasonStart + P.seasonMs, msPerHour: P.msPerHour, test: P.test, HOURS: P.HOURS };
  }
  function realTimeOf(season, H) { const P = params(); return P.start + (season - 1) * P.seasonMs + H * P.msPerHour; }
  function msUntilHour(season, H) { return realTimeOf(season, H) - Date.now(); }

  function duration(ms) {
    ms = Math.max(0, ms);
    const m = Math.round(ms / 60000);
    if (m < 1) return 'bir dakikadan az';
    if (m < 60) return m + ' dk';
    const h = Math.floor(m / 60), mm = m % 60;
    if (h < 24) return h + ' sa' + (mm ? ' ' + mm + ' dk' : '');
    const d = Math.floor(h / 24), hh = h % 24;
    return d + ' gün' + (hh ? ' ' + hh + ' sa' : '');
  }
  function realDate(ms) {
    try { return new Date(ms).toLocaleString('tr-TR', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return new Date(ms).toISOString(); }
  }

  root.LimanSaat = { params, now, realTimeOf, msUntilHour, duration, realDate, testSpeed };
})(typeof window !== 'undefined' ? window : globalThis);
