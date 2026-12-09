/* ============================================================
   LİMAN 1995 · 3D ŞEHİR · ULTRA DETAY DENEMESİ (Çarşı)
   Çarşı'ya yakınlaşınca açılan ayrıntı katmanı; şehrin geri kalanı aynı kalır.
   - Dokular tuvale çizilir, dış dosya yok: Arnavut kaldırımı, kule meydanında halka taş,
     kaldırım, asfalt ve rögar, sıva, kiremit, kule taşı, pencereler (tül perde, sardunya,
     klima, çanak anten, kafes kuşu, kedi, "Kiralık" kâğıdı), gece yanan pencereler ve
     televizyon ışığı, bayrak, gazete bayii, afişler, tavla, örtü.
   - Meydan: çay bahçesi (renkli ampuller, semaver, çaycı, tavla), gazete bayii, telefon
     kulübesi, afiş direği, çeşme, simitçi, balonlu satıcı, ayakkabı boyacısı, güvercinler,
     bankta kedi, bisiklet, çiçeklikler, fenerler.
   - İnsanlar parçalıdır: baş, saç ya da kasket ya da başörtüsü, göz, kaş, bıyık, gövde,
     yelek ya da önlük, kollar, eller, bacaklar, etek, ayakkabı. Yürür, koşar, oturur,
     çay içer, gazete okur, telefonla konuşur. Kameraya yakın yayalar da böyle çizilir.
   Bu dosya yoksa ya da hata verirse 3D şehir eskisi gibi çalışır (sehir3d.js DET).
   ============================================================ */
(function (root) {
  'use strict';
  let X = null, T = null;
  const CX = 0, CZ = 0, MIN_DIST = 24;
  const REPEAT = 1000;   /* THREE.RepeatWrapping */
  let built = false, group = null, visible = false, ANISO = 4;
  let MATD = {}, people = [], PM = {}, NMAX = 0, PLAZA = 0, lodMap = [], pig = [], PIG = {}, cat = null, flag = null, bulbs = null, balloons = [], balIM = null, tvMesh = null, litMesh = null, lanternGlow = null;
  let M4, M5, Q, E, V, V2, S3, ZERO, CUR = {}, clockT = 0;

  /* ---------- küçük yardımcılar ---------- */
  function hs(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = (typeof seed === 'number' ? seed : hs(seed)) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function tex(c, repeat) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = ANISO; if (repeat) { t.wrapS = REPEAT; t.wrapT = REPEAT; } return t; }
  function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(v * k), 0, 255); return 'rgb(' + f(n >> 16 & 255) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; }
  function speckle(x, S, n, r, cols, a0, a1, s0, s1) { for (let i = 0; i < n; i++) { x.fillStyle = rgba(pick(r, cols), a0 + r() * (a1 - a0)); const s = s0 + r() * (s1 - s0); x.fillRect(r() * S, r() * S, s, s); } }
  function blob(x, cx, cy, pts, fill) { x.beginPath(); pts.forEach((p, i) => { const px = cx + p[0], py = cy + p[1]; if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } }
  function stonePts(r, rw, rh, rot, n) { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, j = 0.82 + r() * 0.3, px = Math.cos(a) * rw * j, py = Math.sin(a) * rh * j; pts.push([px * Math.cos(rot) - py * Math.sin(rot), px * Math.sin(rot) + py * Math.cos(rot)]); } return pts; }
  function stone(x, cx, cy, pts, col, rw) {
    blob(x, cx, cy, pts, col);
    const g = x.createRadialGradient(cx - rw * 0.35, cy - rw * 0.35, rw * 0.1, cx, cy, rw * 1.25);
    g.addColorStop(0, 'rgba(255,255,255,.30)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.32)');
    blob(x, cx, cy, pts, g); x.strokeStyle = 'rgba(30,25,20,.45)'; x.lineWidth = 1.6; x.stroke();
  }
  function txt(x, s, px, py, font, col, align) { x.font = font; x.fillStyle = col; x.textAlign = align || 'center'; x.textBaseline = 'middle'; x.fillText(s, px, py); }

  /* ---------- dokular ---------- */
  function texCobble() {   /* Arnavut kaldırımı, tekrar eder (6 birim) */
    const S = 1024, [c, x] = cvs(S, S), r = rng('arnavut');
    x.fillStyle = '#6a6256'; x.fillRect(0, 0, S, S);
    speckle(x, S, 14000, r, ['#2e2a25', '#9a8f7c', '#4f5a3f'], 0.08, 0.25, 1, 3);
    const cell = 40, n = S / cell, pal = ['#9a948a', '#8c867c', '#a7a092', '#7f7b75', '#b3a998', '#928a7e', '#727070', '#a19484', '#8e8f93'];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const cx = (i + 0.5 + (r() - 0.5) * 0.3) * cell + (j % 2) * cell * 0.5, cy = (j + 0.5 + (r() - 0.5) * 0.25) * cell;
      const rw = cell * (0.40 + r() * 0.07), rh = cell * (0.37 + r() * 0.07), pts = stonePts(r, rw, rh, (r() - 0.5) * 0.8, 10), col = pick(r, pal);
      for (let ox = -S; ox <= S; ox += S) for (let oy = -S; oy <= S; oy += S) { const X0 = cx + ox, Y0 = cy + oy; if (X0 > -cell && X0 < S + cell && Y0 > -cell && Y0 < S + cell) stone(x, X0, Y0, pts, col, rw); }
    }
    for (let i = 0; i < 16; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 60 + r() * 90), px = r() * S, py = r() * S; g.addColorStop(0, 'rgba(40,36,30,.16)'); g.addColorStop(1, 'rgba(40,36,30,0)'); x.save(); x.translate(px, py); x.fillStyle = g; x.fillRect(-160, -160, 320, 320); x.restore(); }
    return c;
  }
  function texRings() {   /* saat kulesi meydanı: kuleye halka halka dizilmiş küp taş (26 birim) */
    const S = 1024, [c, x] = cvs(S, S), r = rng('halka'), C = S / 2;
    x.fillStyle = '#756d62'; x.fillRect(0, 0, S, S);
    const pal = ['#bdb6aa', '#ada59a', '#c7bfb1', '#a19a90', '#b7a997', '#cbbba6', '#b2aca4'];
    for (let R = 168, ring = 0; R < 760; R += 17, ring++) {
      const n = Math.round(2 * Math.PI * R / 17), band = ring === 7 || ring === 8 || ring === 20;
      for (let i = 0; i < n; i++) {
        const a = (i + (ring % 2) * 0.5) / n * Math.PI * 2, px = C + Math.cos(a) * R, py = C + Math.sin(a) * R;
        if (px < -12 || px > S + 12 || py < -12 || py > S + 12) continue;
        const pts = [[-7, -7], [7, -7], [7, 7], [-7, 7]].map(([u, v]) => [u * Math.cos(a) - v * Math.sin(a) + (r() - 0.5) * 2, u * Math.sin(a) + v * Math.cos(a) + (r() - 0.5) * 2]);
        stone(x, px, py, pts, band ? pick(r, ['#5d6870', '#56616a', '#6a737a', '#4f5a62']) : pick(r, pal), 8);
      }
    }
    /* granit bordür ve köşelerde rüzgârgülü */
    x.lineWidth = 22; x.strokeStyle = '#d9d2c4'; x.strokeRect(11, 11, S - 22, S - 22);
    x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,.35)'; x.strokeRect(22, 22, S - 44, S - 44); x.strokeRect(1, 1, S - 2, S - 2);
    for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(60,55,50,.25)'; x.beginPath(); x.moveTo(0, 11 + i * 26); x.lineTo(22, 11 + i * 26); x.moveTo(S - 22, 11 + i * 26); x.lineTo(S, 11 + i * 26); x.moveTo(11 + i * 26, 0); x.lineTo(11 + i * 26, 22); x.moveTo(11 + i * 26, S - 22); x.lineTo(11 + i * 26, S); x.stroke(); }
    return c;
  }
  function texWalk() {   /* kaldırım taşı, tekrar eder (3 birim) */
    const S = 512, [c, x] = cvs(S, S), r = rng('kaldirim');
    x.fillStyle = '#8b8476'; x.fillRect(0, 0, S, S);
    const n = 4, w = S / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = 0.92 + r() * 0.14, base = r() < 0.06 ? '#b9b1a1' : '#d2c9b7';
      x.fillStyle = shade(base, k); x.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
      const g = x.createLinearGradient(i * w, j * w, i * w + w, j * w + w); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.10)'); x.fillStyle = g; x.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
    }
    speckle(x, S, 9000, r, ['#5e5749', '#ffffff', '#a39a88'], 0.05, 0.2, 1, 2);
    for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(40,36,32,.55)'; x.beginPath(); x.arc(r() * S, r() * S, 1.5 + r() * 2.5, 0, 7); x.fill(); }
    for (let i = 0; i < 5; i++) { let px = r() * S, py = r() * S; x.strokeStyle = 'rgba(60,55,48,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (r() - 0.5) * 30; py += (r() - 0.3) * 22; x.lineTo(px, py); } x.stroke(); }
    return c;
  }
  function texAsphalt() {   /* asfalt, tekrar eder (12 birim) */
    const S = 1024, [c, x] = cvs(S, S), r = rng('asfalt');
    x.fillStyle = '#59626c'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) { x.save(); x.translate(r() * S, r() * S); x.rotate(r() * 3); x.fillStyle = r() < 0.5 ? 'rgba(30,34,40,.16)' : 'rgba(150,155,160,.08)'; x.fillRect(-40 - r() * 80, -20 - r() * 40, 80 + r() * 160, 40 + r() * 80); x.restore(); }
    speckle(x, S, 70000, r, ['#2c3138', '#8d949b', '#6c737a', '#b0b4b8'], 0.12, 0.45, 1, 2.4);
    for (let i = 0; i < 14; i++) { let px = r() * S, py = r() * S; x.strokeStyle = 'rgba(28,30,34,.7)'; x.lineWidth = 1 + r() * 1.5; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 9; k++) { px += (r() - 0.5) * 50; py += (r() - 0.5) * 50; x.lineTo(px, py); } x.stroke(); }
    for (let i = 0; i < 6; i++) { const px = r() * S, py = r() * S, g = x.createRadialGradient(px, py, 2, px, py, 25 + r() * 30); g.addColorStop(0, 'rgba(20,22,26,.4)'); g.addColorStop(1, 'rgba(20,22,26,0)'); x.fillStyle = g; x.fillRect(px - 60, py - 60, 120, 120); }
    return c;
  }
  function texPlaster() {   /* sıva: açık renk, binanın rengiyle çarpılır (4 birim) */
    const S = 512, [c, x] = cvs(S, S), r = rng('siva');
    x.fillStyle = '#f2eee8'; x.fillRect(0, 0, S, S);
    speckle(x, S, 16000, r, ['#d8d1c6', '#ffffff', '#c9c0b3'], 0.15, 0.5, 1, 2.2);
    for (let i = 0; i < 30; i++) { const px = r() * S, py = r() * S, g = x.createRadialGradient(px, py, 2, px, py, 30 + r() * 70); g.addColorStop(0, 'rgba(120,110,95,.07)'); g.addColorStop(1, 'rgba(120,110,95,0)'); x.fillStyle = g; x.fillRect(px - 100, py - 100, 200, 200); }
    for (let i = 0; i < 26; i++) { const px = r() * S, w = 2 + r() * 6, L = 60 + r() * 260, g = x.createLinearGradient(0, 0, 0, L); g.addColorStop(0, 'rgba(85,80,72,.16)'); g.addColorStop(1, 'rgba(85,80,72,0)'); x.fillStyle = g; x.fillRect(px, 0, w, L); x.fillRect(px, S - 20, w, 20); }
    for (let i = 0; i < 2; i++) { const px = r() * S, py = r() * S; blob(x, px, py, stonePts(r, 4 + r() * 6, 3 + r() * 4, r(), 7), 'rgba(190,140,110,.28)'); }
    return c;
  }
  function texRoof() {   /* kiremit, tekrar eder (2,4 birim) */
    const S = 512, [c, x] = cvs(S, S), r = rng('kiremit');
    x.fillStyle = '#8f3f28'; x.fillRect(0, 0, S, S);
    const rows = 16, rh = S / rows, tw = 32, pal = ['#b9583a', '#c4633f', '#a94f35', '#cf7048', '#b35a3e', '#bf5d3a', '#9e4a31'];
    for (let j = 0; j < rows; j++) for (let i = -1; i < S / tw + 1; i++) {
      const px = i * tw + (j % 2) * tw / 2, py = j * rh, col = r() < 0.05 ? '#7d6b5e' : pick(r, pal);
      const g = x.createLinearGradient(px, 0, px + tw, 0); g.addColorStop(0, shade(col, 0.78)); g.addColorStop(0.45, shade(col, 1.12)); g.addColorStop(1, shade(col, 0.72));
      x.fillStyle = g; x.beginPath(); x.moveTo(px + 1, py + rh); x.lineTo(px + 1, py + 6); x.quadraticCurveTo(px + tw / 2, py - 2, px + tw - 1, py + 6); x.lineTo(px + tw - 1, py + rh); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(60,20,10,.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px + tw / 2, py + 6); x.lineTo(px + tw / 2, py + rh); x.stroke();
      const sh = x.createLinearGradient(0, py + rh - 7, 0, py + rh); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(40,10,0,.45)'); x.fillStyle = sh; x.fillRect(px, py + rh - 7, tw, 7);
    }
    speckle(x, S, 900, r, ['#6d7a3c', '#e4d9b0', '#3f3a2a'], 0.15, 0.45, 1.5, 4);
    return c;
  }
  function texFlat() {   /* düz çatı: beton ve zift yamaları (6 birim) */
    const S = 512, [c, x] = cvs(S, S), r = rng('damcati');
    x.fillStyle = '#c2b9a8'; x.fillRect(0, 0, S, S);
    speckle(x, S, 12000, r, ['#8f877a', '#e2dbcd', '#a39a8a'], 0.1, 0.35, 1, 2.5);
    for (let i = 0; i < 4; i++) { x.strokeStyle = 'rgba(70,64,56,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, i * 128 + 64); x.lineTo(S, i * 128 + 64); x.stroke(); }
    for (let i = 0; i < 3; i++) { const px = r() * S, py = r() * S; blob(x, px, py, stonePts(r, 20 + r() * 40, 14 + r() * 24, r() * 3, 9), 'rgba(60,56,50,.22)'); }
    for (let i = 0; i < 5; i++) { const px = r() * S, py = r() * S, g = x.createRadialGradient(px, py, 4, px, py, 40 + r() * 50); g.addColorStop(0, 'rgba(90,84,74,.0)'); g.addColorStop(0.8, 'rgba(90,84,74,.22)'); g.addColorStop(1, 'rgba(90,84,74,0)'); x.fillStyle = g; x.fillRect(px - 100, py - 100, 200, 200); }
    return c;
  }
  function texTower() {   /* saat kulesi kesme taşı (5,6 birim genişlik) */
    const S = 512, [c, x] = cvs(S, S * 2), r = rng('kule');
    x.fillStyle = '#9c8566'; x.fillRect(0, 0, S, S * 2);
    const rh = 64;
    for (let y = 0, row = 0; y < S * 2; y += rh, row++) {
      let px = row % 2 ? -60 : 0;
      while (px < S) {
        const w = 110 + Math.floor(r() * 70), col = pick(r, ['#dcc39b', '#d4b98f', '#e2cba6', '#ccb187', '#d9bf96', '#c8ab83']);
        x.fillStyle = col; x.fillRect(px + 3, y + 3, w - 6, rh - 6);
        const g = x.createLinearGradient(0, y, 0, y + rh); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(px + 3, y + 3, w - 6, rh - 6);
        for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(90,70,45,' + (0.08 + r() * 0.15) + ')'; x.fillRect(px + 3 + r() * (w - 8), y + 3 + r() * (rh - 8), 2 + r() * 3, 1 + r() * 2); }
        px += w;
      }
    }
    for (let i = 0; i < 12; i++) { const px = r() * S, g = x.createLinearGradient(0, 0, 0, 300 + r() * 500); g.addColorStop(0, 'rgba(70,60,45,.22)'); g.addColorStop(1, 'rgba(70,60,45,0)'); x.fillStyle = g; x.fillRect(px, r() * S, 3 + r() * 7, 700); }
    return c;
  }
  /* pencere atlası: 4×4 hücre (384×256). 0-9 gündüz, 10-15 gece yanan (14: televizyon, 15: mutfak) */
  const WCOLS = 4, WCW = 384, WCH = 256;
  function texWindows() {
    const [c, x] = cvs(WCOLS * WCW, 4 * WCH), r = rng('pencere');
    for (let k = 0; k < 16; k++) drawWindow(x, (k % WCOLS) * WCW, Math.floor(k / WCOLS) * WCH, k, r);
    return c;
  }
  function drawWindow(x, ox, oy, k, r) {
    const lit = k >= 10, cx = ox + WCW / 2, ww = 226, wh = 186, wx = cx - ww / 2, wy = oy + 22;
    const shut = pick(r, ['#5f7f5a', '#4f6f4e', '#7a5a3c', '#3f6a8a', '#6b4a35']), frameCol = pick(r, ['#f4efe4', '#e9e2d2', '#ffffff', '#c8b08c']);
    const closed = k === 6;
    /* panjurlar (açık) */
    if (!closed) [wx - 70, wx + ww + 2].forEach(sx => {
      x.fillStyle = shut; x.fillRect(sx, wy, 68, wh); x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 2; x.strokeRect(sx + 1, wy + 1, 66, wh - 2);
      for (let y = wy + 8; y < wy + wh - 6; y += 9) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(sx + 6, y, 56, 3); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(sx + 6, y + 3, 56, 2); }
    });
    /* kasa */
    x.fillStyle = frameCol; x.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
    x.strokeStyle = 'rgba(29,43,54,.85)'; x.lineWidth = 3; x.strokeRect(wx - 6, wy - 6, ww + 12, wh + 12);
    /* cam: gündüz gök yansıması, gece içerisi */
    const gx = wx + 8, gy = wy + 8, gw = ww - 16, gh = wh - 16;
    if (lit) {
      const tv = k === 14, kitchen = k === 15;
      const g = x.createRadialGradient(gx + gw / 2, gy + gh * 0.3, 10, gx + gw / 2, gy + gh / 2, gw * 0.75);
      g.addColorStop(0, tv ? '#cfe2ff' : kitchen ? '#f4ffe6' : '#ffe6a6'); g.addColorStop(0.6, tv ? '#5b84c9' : kitchen ? '#cfe3b5' : '#f2b25e'); g.addColorStop(1, tv ? '#24365f' : kitchen ? '#94ad7f' : '#b9692c');
      x.fillStyle = g; x.fillRect(gx, gy, gw, gh);
      /* tavan lambası, mobilya ve insan siluetleri */
      if (!tv) { x.fillStyle = 'rgba(255,255,230,.9)'; x.beginPath(); x.arc(gx + gw / 2, gy + 16, 10, 0, 7); x.fill(); x.fillStyle = 'rgba(60,30,10,.55)'; x.fillRect(gx + gw / 2 - 1, gy, 2, 8); }
      x.fillStyle = tv ? 'rgba(10,15,35,.7)' : 'rgba(80,40,15,.45)'; x.fillRect(gx + 10, gy + gh - 40, 70, 40); x.fillRect(gx + gw - 60, gy + gh - 56, 46, 56);
      if (r() < 0.8 || k === 11) { const px = gx + 60 + r() * (gw - 120); x.fillStyle = tv ? 'rgba(10,15,30,.8)' : 'rgba(70,35,12,.6)'; x.beginPath(); x.arc(px, gy + gh - 86, 14, 0, 7); x.fill(); x.fillRect(px - 18, gy + gh - 72, 36, 72); }
      if (tv) { x.fillStyle = '#e8f2ff'; x.fillRect(gx + gw - 54, gy + gh - 84, 34, 26); x.fillStyle = 'rgba(160,200,255,.35)'; x.fillRect(gx, gy, gw, gh); }
    } else {
      const g = x.createLinearGradient(gx, gy, gx, gy + gh); g.addColorStop(0, '#bfe0f0'); g.addColorStop(0.5, '#6f9fb8'); g.addColorStop(1, '#3b5566');
      x.fillStyle = g; x.fillRect(gx, gy, gw, gh);
      x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(gx + 20, gy); x.lineTo(gx + 60, gy); x.lineTo(gx + 10, gy + gh); x.lineTo(gx - 30 + 20, gy + gh); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(gx + 90, gy); x.lineTo(gx + 105, gy); x.lineTo(gx + 55, gy + gh); x.lineTo(gx + 40, gy + gh); x.closePath(); x.fill();
    }
    /* tül perde ve yan perdeler */
    if (k !== 6) {
      x.fillStyle = lit ? 'rgba(255,250,235,.28)' : 'rgba(255,255,255,.55)'; x.fillRect(gx, gy, gw, gh * (k === 3 ? 0.55 : 0.9));
      for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) if ((i + j) % 2 === 0) { x.fillStyle = 'rgba(255,255,255,' + (lit ? 0.12 : 0.25) + ')'; x.fillRect(gx + i * 7.6, gy + j * 11, 3, 3); }
      const dc = pick(r, ['#9b2f3a', '#3f6b4a', '#c9a24a', '#2f4f7f', '#8a5a9a', '#b5653b']);
      [gx, gx + gw - 34].forEach((px, i) => { const g = x.createLinearGradient(px, 0, px + 34, 0); for (let s = 0; s <= 4; s++) g.addColorStop(s / 4, shade(dc, s % 2 ? 0.75 : 1.08)); x.fillStyle = g; x.fillRect(px, gy, 34, gh); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px + (i ? 0 : 30), gy, 4, gh); });
    }
    /* doğrama */
    x.fillStyle = frameCol; x.fillRect(gx + gw / 2 - 4, gy, 8, gh); x.fillRect(gx, gy + gh * 0.36, gw, 7);
    x.strokeStyle = 'rgba(29,43,54,.7)'; x.lineWidth = 1.5; x.strokeRect(gx, gy, gw, gh); x.strokeRect(gx + gw / 2 - 4, gy, 8, gh);
    /* kapalı ahşap panjur ya da yarım stor */
    if (closed) { x.fillStyle = shut; x.fillRect(wx - 4, wy - 4, ww + 8, wh + 8); for (let y = wy; y < wy + wh; y += 9) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(wx, y, ww, 3); } x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 2; x.strokeRect(wx - 4, wy - 4, ww + 8, wh + 8); x.fillRect(cx - 1, wy, 2, wh); }
    if (k === 7) { x.fillStyle = '#d9d4c7'; x.fillRect(gx, gy, gw, gh * 0.48); for (let y = gy; y < gy + gh * 0.48; y += 7) { x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(gx, y, gw, 2); } }
    /* mermer denizlik */
    x.fillStyle = '#e8e4dc'; x.fillRect(wx - 16, wy + wh + 4, ww + 32, 14); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(wx - 16, wy + wh + 18, ww + 32, 5);
    /* saksılarda sardunya */
    if (k === 0 || k === 2 || k === 5 || k === 10 || k === 12) for (let p = 0; p < (k === 2 ? 4 : 3); p++) {
      const px = wx + 12 + p * (ww - 24) / (k === 2 ? 3 : 2) - 14, py = wy + wh - 26;
      x.fillStyle = '#b5532f'; x.beginPath(); x.moveTo(px, py + 8); x.lineTo(px + 30, py + 8); x.lineTo(px + 25, py + 30); x.lineTo(px + 5, py + 30); x.closePath(); x.fill(); x.fillStyle = '#8f3d22'; x.fillRect(px - 2, py + 6, 34, 5);
      for (let l = 0; l < 7; l++) { x.fillStyle = l % 2 ? '#3f7a3c' : '#4f8f46'; x.beginPath(); x.arc(px + 4 + r() * 22, py + r() * 10, 6 + r() * 3, 0, 7); x.fill(); }
      for (let f = 0; f < 6; f++) { x.fillStyle = pick(r, ['#e0283a', '#f2425a', '#ff6f8a', '#d91f30']); x.beginPath(); x.arc(px + 4 + r() * 22, py - 8 + r() * 12, 3.5 + r() * 2, 0, 7); x.fill(); }
    }
    /* klima */
    if (k === 4 || k === 13) { const px = wx + ww + 6, py = wy + wh - 70; x.fillStyle = '#eef1f2'; x.fillRect(px, py, 64, 52); x.strokeStyle = 'rgba(29,43,54,.6)'; x.lineWidth = 2; x.strokeRect(px, py, 64, 52); for (let y = py + 8; y < py + 46; y += 6) { x.fillStyle = '#9aa5ad'; x.fillRect(px + 6, y, 52, 2); } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(px + 4, py + 52, 60, 6); }
    /* çanak anten */
    if (k === 5) { const px = wx - 54, py = wy + 40; x.fillStyle = '#7a8288'; x.fillRect(px + 22, py + 30, 26, 5); x.fillStyle = '#dfe3e5'; x.beginPath(); x.ellipse(px + 18, py + 22, 24, 30, -0.3, 0, 7); x.fill(); x.strokeStyle = 'rgba(29,43,54,.7)'; x.lineWidth = 2; x.stroke(); x.strokeStyle = '#5c656b'; x.beginPath(); x.moveTo(px + 18, py + 22); x.lineTo(px + 46, py + 8); x.stroke(); x.fillStyle = '#5c656b'; x.fillRect(px + 44, py + 4, 8, 8); }
    /* kafeste kanarya */
    if (k === 1) { const px = wx + ww - 70, py = wy + 18; x.strokeStyle = '#c9a23f'; x.lineWidth = 2; x.beginPath(); x.arc(px + 22, py + 10, 22, Math.PI, 0); x.stroke(); for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(px + i * 7.3, py + 10); x.lineTo(px + i * 7.3, py + 52); x.stroke(); } x.fillRect(px - 2, py + 50, 48, 4); x.fillStyle = '#ffd23f'; x.beginPath(); x.ellipse(px + 22, py + 34, 8, 6, 0, 0, 7); x.fill(); x.beginPath(); x.arc(px + 29, py + 29, 4, 0, 7); x.fill(); }
    /* denizlikte kedi */
    if (k === 8) { const px = wx + 40, py = wy + wh - 40, col = '#e08a3a'; x.fillStyle = col; x.beginPath(); x.ellipse(px, py + 18, 20, 24, 0, 0, 7); x.fill(); x.beginPath(); x.arc(px, py - 10, 13, 0, 7); x.fill(); x.beginPath(); x.moveTo(px - 12, py - 16); x.lineTo(px - 9, py - 30); x.lineTo(px - 2, py - 20); x.fill(); x.beginPath(); x.moveTo(px + 12, py - 16); x.lineTo(px + 9, py - 30); x.lineTo(px + 2, py - 20); x.fill(); x.strokeStyle = col; x.lineWidth = 6; x.beginPath(); x.moveTo(px + 16, py + 34); x.quadraticCurveTo(px + 44, py + 40, px + 40, py + 10); x.stroke(); x.fillStyle = '#1d2b36'; x.fillRect(px - 6, py - 12, 3, 3); x.fillRect(px + 4, py - 12, 3, 3); }
    /* camda "Kiralık" kâğıdı */
    if (k === 9) { x.fillStyle = '#fffdf5'; x.fillRect(gx + 22, gy + 30, 78, 52); x.strokeStyle = 'rgba(0,0,0,.25)'; x.strokeRect(gx + 22, gy + 30, 78, 52); txt(x, 'KİRALIK', gx + 61, gy + 48, 'bold 17px Rubik, sans-serif', '#d0281e'); txt(x, 'Tel: 31 45 67', gx + 61, gy + 68, '600 11px Rubik, sans-serif', '#1d2b36'); }
  }
  /* küçük dokular atlası (2048×2048) */
  const AW = 2048, AH = 2048;
  const AREG = {
    kioskL: [0, 0, 512, 512], kioskR: [512, 0, 512, 512], posters: [1024, 0, 1024, 512],
    kioskSign: [0, 512, 512, 128], caySign: [0, 640, 512, 128], phoneSign: [512, 512, 256, 128], manhole: [768, 512, 256, 256],
    tavla: [1024, 512, 256, 256], cloth: [1280, 512, 128, 128], paper: [1408, 512, 256, 192], plaque: [512, 640, 256, 128],
    flag: [0, 768, 600, 400], door: [1664, 512, 192, 256], grate: [1024, 768, 256, 128], fountain: [1280, 768, 256, 256]
  };
  const uvOf = k => { const [px, py, pw, ph] = AREG[k]; return [px / AW, 1 - (py + ph) / AH, (px + pw) / AW, 1 - py / AH]; };
  function texAtlas() {
    const [c, x] = cvs(AW, AH), r = rng('atlas');
    x.fillStyle = '#808080'; x.fillRect(0, 0, AW, AH);
    /* gazete bayii rafları: dergiler ve Liman Postası */
    ['kioskL', 'kioskR'].forEach((key, side) => {
      const [px, py, pw, ph] = AREG[key];
      x.fillStyle = '#efe6cf'; x.fillRect(px, py, pw, ph);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
        const mx = px + 14 + i * 124, my = py + 14 + row * 132, col = pick(r, ['#d8402f', '#2f6fa3', '#f2b632', '#4caf7a', '#9b5fc0', '#e88bb0', '#1d2b36', '#ff8a3d', '#ffffff']);
        x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(mx + 4, my + 5, 110, 120);
        x.fillStyle = col; x.fillRect(mx, my, 110, 120);
        x.fillStyle = col === '#ffffff' ? '#d8402f' : '#ffffff'; x.fillRect(mx + 6, my + 6, 98, 20);
        txt(x, pick(r, ['HAFTA', 'MAÇ', 'TV', 'YILDIZ', 'MOTOR', 'MODA', 'ÇİZGİ', 'BİLGİ', 'SPOR']), mx + 55, my + 16, 'bold 15px Bungee, Rubik, sans-serif', col === '#ffffff' ? '#ffffff' : col);
        x.fillStyle = shade(pick(r, ['#f1c9a5', '#87b4d8', '#e9d18a', '#b8d39a']), 1); x.beginPath(); x.ellipse(mx + 55, my + 70, 30, 34, 0, 0, 7); x.fill();
        for (let l = 0; l < 3; l++) { x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(mx + 8, my + 92 + l * 8, 60 + r() * 34, 4); }
      }
      /* altta gazete yığını */
      for (let s = 0; s < 2; s++) {
        const nx = px + 14 + s * 250, ny = py + 410;
        for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#f6f3ea' : '#ebe6d8'; x.fillRect(nx, ny + 60 - k * 4, 230, 34); }
        x.fillStyle = '#fbfaf5'; x.fillRect(nx, ny, 230, 66); txt(x, s ? 'GÜNAYDIN' : 'LİMAN POSTASI', nx + 115, ny + 16, 'bold 20px Bungee, sans-serif', s ? '#2f6fa3' : '#d0281e');
        for (let l = 0; l < 4; l++) { x.fillStyle = '#9aa0a6'; x.fillRect(nx + 10, ny + 32 + l * 7, 130, 3); } x.fillStyle = '#c9d0d6'; x.fillRect(nx + 150, ny + 30, 70, 30);
      }
      if (side) { x.fillStyle = '#1d2b36'; x.fillRect(px + 40, py + 400, 2, 4); }
    });
    /* afiş direği: dört afiş */
    (function () {
      const [px, py, pw, ph] = AREG.posters;
      x.fillStyle = '#e7e0cf'; x.fillRect(px, py, pw, ph);
      const P = [
        { bg: '#1d2b36', c1: '#ffc83d', t1: 'KONSER', t2: 'MARTI SESİ', t3: 'Cumartesi 21.00', t4: 'Liman Açıkhava' },
        { bg: '#d0281e', c1: '#ffffff', t1: 'YAZLIK SİNEMA', t2: 'FENER IŞIĞI', t3: 'Her akşam 21.30', t4: 'Sahil bahçesi' },
        { bg: '#ffc83d', c1: '#1d2b36', t1: 'SİRK GELDİ!', t2: 'PALYAÇO NURİ', t3: 'Kampüs çayırı', t4: '3 gün, 3 seans' },
        { bg: '#2f6fa3', c1: '#ffffff', t1: 'GÜREŞ', t2: 'PEHLİVANLAR', t3: 'Pazar 14.00', t4: 'Liman Stadyumu' }
      ];
      P.forEach((p, i) => {
        const x0 = px + i * 256 + 14, y0 = py + 30, w = 228, h = 450;
        x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(x0 + 5, y0 + 6, w, h); x.fillStyle = p.bg; x.fillRect(x0, y0, w, h);
        txt(x, p.t1, x0 + w / 2, y0 + 44, 'bold 26px Bungee, sans-serif', p.c1);
        x.fillStyle = p.c1; x.globalAlpha = 0.9;
        if (i === 0) { x.beginPath(); x.arc(x0 + w / 2, y0 + 170, 60, 0, 7); x.fill(); x.fillStyle = p.bg; x.beginPath(); x.arc(x0 + w / 2, y0 + 170, 22, 0, 7); x.fill(); x.fillStyle = p.c1; x.fillRect(x0 + w / 2 - 6, y0 + 60, 12, 80); }
        if (i === 1) { for (let k = 0; k < 4; k++) { x.fillRect(x0 + 24, y0 + 100 + k * 40, w - 48, 30); } x.fillStyle = p.bg; for (let k = 0; k < 4; k++) x.fillRect(x0 + 34, y0 + 106 + k * 40, w - 68, 18); }
        if (i === 2) { x.beginPath(); x.moveTo(x0 + w / 2, y0 + 80); x.lineTo(x0 + w - 24, y0 + 250); x.lineTo(x0 + 24, y0 + 250); x.closePath(); x.fill(); x.fillStyle = '#d0281e'; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(x0 + w / 2, y0 + 80); x.lineTo(x0 + 24 + k * 36 + 18, y0 + 250); x.lineTo(x0 + 24 + k * 36, y0 + 250); x.closePath(); x.fill(); } }
        if (i === 3) { x.beginPath(); x.arc(x0 + 80, y0 + 120, 22, 0, 7); x.arc(x0 + 150, y0 + 120, 22, 0, 7); x.fill(); x.fillRect(x0 + 52, y0 + 145, 56, 100); x.fillRect(x0 + 122, y0 + 145, 56, 100); }
        x.globalAlpha = 1;
        txt(x, p.t2, x0 + w / 2, y0 + 300, 'bold 24px Bungee, sans-serif', p.c1);
        txt(x, p.t3, x0 + w / 2, y0 + 350, '600 20px Rubik, sans-serif', p.c1);
        txt(x, p.t4, x0 + w / 2, y0 + 380, '500 17px Rubik, sans-serif', p.c1);
        x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(x0 + 8, y0 - 6, 40, 14); x.fillRect(x0 + w - 48, y0 + h - 8, 40, 14);
      });
    })();
    /* tabelalar */
    const sign = (key, bg, fg, t, font) => { const [px, py, pw, ph] = AREG[key]; x.fillStyle = bg; x.fillRect(px, py, pw, ph); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(px + 8, py + 8, pw - 16, ph - 16); txt(x, t, px + pw / 2, py + ph / 2 + 2, font, fg); };
    sign('kioskSign', '#d0281e', '#ffffff', 'GAZETE · DERGİ', 'bold 46px Bungee, sans-serif');
    sign('caySign', '#2f5d3a', '#ffe9b0', 'ÇAY OCAĞI', 'bold 52px Bungee, sans-serif');
    sign('phoneSign', '#ffc83d', '#1d2b36', 'TELEFON', 'bold 36px Bungee, sans-serif');
    sign('plaque', '#3b3f44', '#e9d9a8', 'SAAT KULESİ 1901', 'bold 22px Bungee, sans-serif');
    /* rögar kapağı */
    (function () { const [px, py, pw] = AREG.manhole, c0 = px + pw / 2, c1 = py + pw / 2; x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(px, py, pw, pw); x.fillStyle = '#3b4148'; x.beginPath(); x.arc(c0, c1, 120, 0, 7); x.fill(); x.strokeStyle = '#2a2e33'; x.lineWidth = 8; x.stroke(); for (let i = -5; i <= 5; i++) { x.fillStyle = 'rgba(160,165,170,.4)'; x.fillRect(c0 - 95, c1 + i * 17 - 3, 190, 6); } txt(x, 'BELEDİYE', c0, c1 - 50, 'bold 22px Rubik, sans-serif', '#9aa1a8'); x.strokeStyle = 'rgba(200,200,200,.25)'; x.lineWidth = 3; x.beginPath(); x.arc(c0, c1, 104, 0, 7); x.stroke(); })();
    /* ızgara */
    (function () { const [px, py, pw, ph] = AREG.grate; x.fillStyle = '#2c3035'; x.fillRect(px, py, pw, ph); for (let i = 0; i < 14; i++) { x.fillStyle = '#6c737a'; x.fillRect(px + 10 + i * 17, py + 10, 8, ph - 20); } })();
    /* tavla */
    (function () {
      const [px, py, pw] = AREG.tavla; x.fillStyle = '#6b4226'; x.fillRect(px, py, pw, pw); x.fillStyle = '#e2c79a'; x.fillRect(px + 12, py + 12, pw - 24, pw - 24); x.fillStyle = '#6b4226'; x.fillRect(px + pw / 2 - 5, py, 10, pw);
      for (let side = 0; side < 2; side++) for (let i = 0; i < 12; i++) { const bx = px + 16 + i * 19 + (i >= 6 ? 10 : 0), top = side === 0; x.fillStyle = i % 2 ? '#9b2f2a' : '#f4ead6'; x.beginPath(); if (top) { x.moveTo(bx, py + 14); x.lineTo(bx + 17, py + 14); x.lineTo(bx + 8.5, py + 108); } else { x.moveTo(bx, py + pw - 14); x.lineTo(bx + 17, py + pw - 14); x.lineTo(bx + 8.5, py + pw - 108); } x.closePath(); x.fill(); }
      for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#1d1d1d' : '#f8f4ea'; x.beginPath(); x.arc(px + 30 + (i % 3) * 19, py + 30 + Math.floor(i / 3) * 19 + (i % 2 ? 140 : 0), 8, 0, 7); x.fill(); }
      x.fillStyle = '#ffffff'; x.fillRect(px + 170, py + 120, 14, 14); x.fillRect(px + 190, py + 126, 14, 14); x.fillStyle = '#1d1d1d'; x.fillRect(px + 176, py + 126, 3, 3); x.fillRect(px + 195, py + 131, 3, 3);
    })();
    /* örtü: kırmızı-beyaz kareli */
    (function () { const [px, py, pw] = AREG.cloth; x.fillStyle = '#ffffff'; x.fillRect(px, py, pw, pw); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(208,40,30,.55)'; x.fillRect(px + i * 16, py, 8, pw); x.fillRect(px, py + i * 16, pw, 8); } })();
    /* gazete sayfası */
    (function () { const [px, py, pw, ph] = AREG.paper; x.fillStyle = '#f6f2e6'; x.fillRect(px, py, pw, ph); txt(x, 'LİMAN POSTASI', px + pw / 2, py + 20, 'bold 22px Bungee, sans-serif', '#d0281e'); x.fillStyle = '#1d2b36'; x.fillRect(px + 10, py + 36, pw - 20, 3); txt(x, 'ŞEHİR ALTINLA YARIŞIYOR', px + pw / 2, py + 54, 'bold 15px Rubik, sans-serif', '#1d2b36'); x.fillStyle = '#b8c2c9'; x.fillRect(px + 12, py + 70, 96, 70); for (let l = 0; l < 12; l++) { x.fillStyle = '#9aa0a6'; x.fillRect(px + (l < 8 ? 120 : 12), py + 72 + (l % 8) * 9 + (l < 8 ? 0 : 76), l < 8 ? 120 : 228, 3); } })();
    /* kule kapısı */
    (function () { const [px, py, pw, ph] = AREG.door; x.fillStyle = '#5a3d27'; x.fillRect(px, py, pw, ph); x.fillStyle = '#4a311f'; x.beginPath(); x.arc(px + pw / 2, py + 70, pw / 2 - 10, Math.PI, 0); x.lineTo(px + pw - 10, py + ph); x.lineTo(px + 10, py + ph); x.closePath(); x.fill(); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(px + 22 + i * 40, py + 40, 6, ph - 50); } x.fillStyle = '#c9a23f'; x.beginPath(); x.arc(px + pw - 40, py + 150, 7, 0, 7); x.fill(); })();
    /* çeşme yüzü: mermer, kemer, kitabe */
    (function () { const [px, py, pw] = AREG.fountain; x.fillStyle = '#ece8df'; x.fillRect(px, py, pw, pw); for (let i = 0; i < 300; i++) { x.strokeStyle = 'rgba(150,145,140,' + (0.05 + r() * 0.12) + ')'; x.beginPath(); const a = px + r() * pw, b = py + r() * pw; x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 40, b + (r() - 0.5) * 20); x.stroke(); } x.fillStyle = '#cfc8bb'; x.beginPath(); x.arc(px + pw / 2, py + 120, 70, Math.PI, 0); x.lineTo(px + pw / 2 + 70, py + 220); x.lineTo(px + pw / 2 - 70, py + 220); x.closePath(); x.fill(); x.strokeStyle = '#9c9488'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#e8e2d2'; x.fillRect(px + 40, py + 18, pw - 80, 34); txt(x, 'HAYRAT 1899', px + pw / 2, py + 36, 'bold 18px Rubik, sans-serif', '#6b6256'); })();
    /* bayrak: Türk bayrağı ölçüleri (G = yükseklik) */
    (function () {
      const [px, py, pw, ph] = AREG.flag, G = ph;
      x.fillStyle = '#e30a17'; x.fillRect(px, py, pw, ph);
      const cxo = px + G / 2, cy = py + G / 2;
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cxo, cy, G / 4, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#e30a17'; x.beginPath(); x.arc(cxo + G / 16, cy, G / 5, 0, Math.PI * 2); x.fill();
      const sx = cxo + G / 16 + G / 3, R = G / 8, r2 = R * 0.382;
      x.fillStyle = '#ffffff'; x.beginPath();
      for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, rr = i % 2 ? r2 : R; x.lineTo(sx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      x.closePath(); x.fill();
    })();
    return c;
  }

  /* ---------- geometri ---------- */
  /* atlas ya da tekrar eden doku için düz dörtgen (yerel frame'de, +z'ye bakar) */
  function tq(L, w, h, x, y, z, f, ry, uv, rx) {
    let g = new T.PlaneGeometry(w, h); const a = g.attributes.uv;
    for (let i = 0; i < a.count; i++) a.setXY(i, lerp(uv[0], uv[2], a.getX(i)), lerp(uv[1], uv[3], a.getY(i)));
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); if (f) g.applyMatrix4(f.m);
    L.push(X.strip(g, { uv: 1 }));
  }
  /* zemin: dünya koordinatından uv (tile birim) */
  function ground(L, x0, x1, z0, z1, y, tile) {
    let g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const p = g.attributes.position, a = g.attributes.uv;
    for (let i = 0; i < p.count; i++) a.setXY(i, p.getX(i) / tile, -p.getZ(i) / tile);
    L.push(X.strip(g, { uv: 1 }));
  }
  /* duvar: frame'in yerel düzleminde, uv dünya biriminden; renk köşe rengi olarak */
  function wall(L, w, h, cxl, cy, z, f, tile, col) {
    let g = new T.PlaneGeometry(w, h); const p = g.attributes.position, a = g.attributes.uv;
    for (let i = 0; i < p.count; i++) a.setXY(i, (p.getX(i) + cxl + 100) / tile, (p.getY(i) + cy) / tile);
    g.translate(cxl, cy, z); g.applyMatrix4(f.m); g = X.strip(g, { uv: 1 });
    const n = g.attributes.position.count, c = new Float32Array(n * 3), cc = new T.Color(col);
    for (let i = 0; i < n; i++) { c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); L.push(g);
  }
  /* kiremit kaplı kırma çatı (sehir3d.js hip ile aynı biçim, biraz büyük) */
  function roofHip(L, w, d, h, x, y, z, f) {
    let g = new T.ConeGeometry(1, h, 4, 1); g.rotateY(Math.PI / 4); g.scale(w / 1.4142, 1, d / 1.4142); g.translate(0, h / 2, 0);
    const a = g.attributes.uv, per = 2 * (w + d), sl = Math.hypot(h, Math.min(w, d) / 2);
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * per / 2.4, a.getY(i) * sl / 2.4);
    g = X.flatN(g); g.translate(x, y, z); if (f) g.applyMatrix4(f.m);
    L.push(X.strip(g, { uv: 1 }));
  }
  function meshOf(L, mat, cast, recv) { const m = X.merged(L, mat, cast, recv); if (m) group.add(m); return m; }

  /* ---------- kurulum ---------- */
  function init(ctx) {
    X = ctx; T = ctx.T;
    M4 = new T.Matrix4(); M5 = new T.Matrix4(); Q = new T.Quaternion(); E = new T.Euler(0, 0, 0, 'YXZ'); V = new T.Vector3(); V2 = new T.Vector3(); S3 = new T.Vector3(1, 1, 1); ZERO = new T.Matrix4().makeScale(0, 0, 0);
    try { ANISO = Math.min(8, X.renderer.capabilities.getMaxAnisotropy()); } catch (e) { ANISO = 4; }
  }
  function prebuild() { if (!built) build(); }
  function build() {
    built = true;
    const t0 = performance.now();
    group = new T.Group(); group.visible = false; X.scene.add(group);
    const lt = X.lowTier;
    MATD.cobble = new T.MeshStandardMaterial({ map: tex(texCobble(), true), roughness: 0.92 });
    MATD.rings = new T.MeshStandardMaterial({ map: tex(texRings(), false), roughness: 0.9 });
    MATD.walk = new T.MeshStandardMaterial({ map: tex(texWalk(), true), roughness: 0.95 });
    MATD.asph = new T.MeshStandardMaterial({ map: tex(texAsphalt(), true), roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    MATD.plaster = new T.MeshStandardMaterial({ map: tex(texPlaster(), true), vertexColors: true, roughness: 0.94 });
    MATD.roof = new T.MeshStandardMaterial({ map: tex(texRoof(), true), roughness: 0.8 });
    MATD.tower = new T.MeshStandardMaterial({ map: tex(texTower(), true), roughness: 0.88 });
    const wt = tex(texWindows(), false);
    MATD.win = new T.MeshStandardMaterial({ map: wt, roughness: 0.45, alphaTest: 0.5 });
    MATD.lit = new T.MeshBasicMaterial({ map: wt, alphaTest: 0.5, toneMapped: false });
    MATD.tv = new T.MeshBasicMaterial({ map: wt, alphaTest: 0.5, toneMapped: false });
    const at = tex(texAtlas(), false);
    MATD.atlas = new T.MeshStandardMaterial({ map: at, roughness: 0.7, alphaTest: 0.5 });
    MATD.flat = new T.MeshStandardMaterial({ map: tex(texFlat(), true), roughness: 0.95 });
    MATD.flag = new T.MeshStandardMaterial({ map: at, roughness: 0.75, side: T.DoubleSide });

    /* zemin */
    const G1 = [], G2 = [], G3 = [], G4 = [];
    ground(G1, -42, 42, -42, 42, 0.392, 6);
    ground(G2, -13, 13, -13, 13, 0.506, 26);
    [[-45, 45, 42, 45], [-45, 45, -45, -42], [42, 45, -42, 42], [-45, -42, -42, 42]].forEach(([a, b, c, d]) => ground(G3, a, b, c, d, 0.346, 3));
    ground(G4, -58.65, 58.65, -58.65, 58.65, 0.004, 12);
    meshOf(G1, MATD.cobble, false, true); meshOf(G2, MATD.rings, false, true); meshOf(G3, MATD.walk, false, true); meshOf(G4, MATD.asph, false, true);
    /* halka taşın uv'si 0..1 olsun: ground tile = 26 ve kaydırma */
    const ringsMesh = group.children[group.children.length - 3];
    if (ringsMesh) { const a = ringsMesh.geometry.attributes.uv, p = ringsMesh.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setXY(i, (p.getX(i) + 13) / 26, (13 - p.getZ(i)) / 26); a.needsUpdate = true; }

    /* cepheler: sıva, pencereler, gece ışıkları, kiremit */
    const PL = [], WN = [], LT = [], TV = [], RF = [], FL = [], r = rng('cephe');
    const wuv = k => { const cx = k % WCOLS, cy = Math.floor(k / WCOLS); return [cx * WCW / (WCOLS * WCW), 1 - (cy + 1) * WCH / (4 * WCH), (cx + 1) * WCW / (WCOLS * WCW), 1 - cy * WCH / (4 * WCH)]; };
    const winAt = (f, x, yc, z) => {
      const k = Math.floor(r() * 10);
      tq(WN, 3.9, 2.6, x, yc + 0.1, z, f, 0, wuv(k));
      const lv = r();
      if (lv < 0.46) { const lk = lv < 0.05 ? 14 : lv < 0.09 ? 15 : 10 + Math.floor(r() * 4); tq(lk === 14 ? TV : LT, 3.9, 2.6, x, yc + 0.1, z + 0.03, f, 0, wuv(lk)); }
    };
    (X.SL.carsi || []).forEach(s => {
      const w = 16, d = 14, FH = 3.4, fb = X.frame(s.f.x, s.f.z, s.f.ry + Math.PI), up = s.upper || Math.round((s.H - s.GF) / FH);
      wall(PL, w, s.H - s.GF - 0.2, 0, s.GF + 0.1 + (s.H - s.GF - 0.2) / 2, 0.07, s.f, 4, s.col);
      wall(PL, w, s.H - 0.6, 0, 0.4 + (s.H - 0.6) / 2, d + 0.07, fb, 4, s.col);
      [[0, s.f], [d, fb]].forEach(([z0, f]) => { for (let fl = 0; fl < up; fl++) [-5, 0, 5].forEach(x => winAt(f, x, s.GF + fl * FH + 0.85 + 0.95, z0 + 0.42)); });
      [-4.5, 4.5].forEach(x => winAt(fb, x, 0.85 + 0.95, d + 0.42));
      if (s.roof === 'tile') roofHip(RF, w + 1.32, d + 1.32, 3.66, 0, s.H - 0.02, -d / 2, s.f);
      else { const cs = [[-w / 2 + 0.4, -d + 0.4], [w / 2 - 0.4, -0.4]].map(([lx, lz]) => s.f.w(lx, 0, lz)); ground(FL, Math.min(cs[0].x, cs[1].x), Math.max(cs[0].x, cs[1].x), Math.min(cs[0].z, cs[1].z), Math.max(cs[0].z, cs[1].z), s.H + 0.062, 6); }
    });
    (X.CORN.carsi || []).forEach(c => {
      const faces = [c.fA, c.fB, X.frame(c.x, c.z - 6.5 * c.sz, c.sz > 0 ? Math.PI : 0), X.frame(c.x - 6.5 * c.sx, c.z, c.sx > 0 ? -Math.PI / 2 : Math.PI / 2)];
      faces.forEach((f, i) => {
        wall(PL, 13, c.H - 0.6, 0, 0.4 + (c.H - 0.6) / 2, 0.07, f, 4, c.col);
        if (i < 2) { for (let fl = 0; fl < c.fl; fl++) [-3.5, 3.5].forEach(x => winAt(f, x, c.GF + fl * c.FH + 0.85 + 0.95, 0.42)); [-3.5, 3.5].forEach(x => winAt(f, x, 0.85 + 0.95, 0.42)); }
      });
      if (c.roof === 'tile') roofHip(RF, 14.32, 14.32, 3.66, c.x, c.H - 0.02, c.z, null);
    });
    meshOf(PL, MATD.plaster, false, true); meshOf(WN, MATD.win, false, false); meshOf(RF, MATD.roof, true, true); meshOf(FL, MATD.flat, false, true);
    litMesh = meshOf(LT, MATD.lit, false, false); tvMesh = meshOf(TV, MATD.tv, false, false);

    /* saat kulesi: taş kaplama, kapı, kitabe */
    const TW = [], AT = [];
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, f = X.frame(Math.sin(a) * 2.83, Math.cos(a) * 2.83, a);
      let g = new T.PlaneGeometry(5.64, 20); const p = g.attributes.position, uv = g.attributes.uv;
      for (let k = 0; k < p.count; k++) uv.setXY(k, (p.getX(k) + 2.82) / 5.64, (p.getY(k) + 10) / 11.2);
      g.translate(0, 12.6, 0); g.applyMatrix4(f.m); TW.push(X.strip(g, { uv: 1 }));
      const fb = X.frame(Math.sin(a) * 4.13, Math.cos(a) * 4.13, a); g = new T.PlaneGeometry(8.24, 2.2); const p2 = g.attributes.position, uv2 = g.attributes.uv;
      for (let k = 0; k < p2.count; k++) uv2.setXY(k, (p2.getX(k) + 4.12) / 5.64, (p2.getY(k) + 1.1) / 11.2 * 0.5);
      g.translate(0, 1.5, 0); g.applyMatrix4(fb.m); TW.push(X.strip(g, { uv: 1 }));
      if (i === 0) { tq(AT, 1.5, 1.95, 0, 0.4 + 0.98, 0.05, fb, 0, uvOf('door')); tq(AT, 3.0, 0.75, 0, 3.7, 0.05, f, 0, uvOf('plaque')); }
    }
    meshOf(TW, MATD.tower, true, true);

    /* meydan eşyası: köşe rengi + mürekkep */
    const B = [], O = [], PO = [];
    const box = (...a) => X.box(B, ...a), cyl = (...a) => X.cyl(B, ...a), ball = (...a) => X.ball(B, ...a);
    const F = (x, z, ry) => X.frame(x, z, ry || 0);
    /* kulenin çevresinde dört fener ve ışık havuzu */
    const LAN = [];
    [[11.8, 11.8], [-11.8, 11.8], [11.8, -11.8], [-11.8, -11.8]].forEach(([x, z]) => {
      X.cyl(B, 0.32, 0.4, 0.5, x, 0.5, z, '#2f4a3a', null, 8, O); X.cyl(B, 0.11, 0.14, 4.2, x, 1.0, z, '#2f4a3a', null, 8);
      X.box(B, 0.9, 0.12, 0.9, x, 5.15, z, '#2f4a3a'); X.cone(B, 0.62, 0.55, x, 6.25, z, '#2f4a3a', null, 4, Math.PI / 4); X.ball(B, 0.12, x, 6.9, z, '#c9a23f');
      LAN.push(X.paint(X.place(new T.BoxGeometry(0.62, 0.95, 0.62), x, 5.75, z), '#ffffff'));
      let g = new T.PlaneGeometry(9, 9); g.rotateX(-Math.PI / 2); g.translate(x, 0.53, z); PO.push(X.strip(g, { uv: 1 }));
    });
    lanternGlow = X.merged(LAN, X.MAT.lampRoom, false, false); if (lanternGlow) group.add(lanternGlow);
    const pools = X.merged(PO, X.MAT.pool, false, false); if (pools) { pools.renderOrder = 2; group.add(pools); }
    /* ayrıntılı banklar (eski bankların üstüne) */
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + Math.PI / 4, f = F(Math.sin(a) * 9, Math.cos(a) * 9, a);
      for (let s = 0; s < 3; s++) box(3.6, 0.09, 0.26, 0, 1.06, -0.32 + s * 0.3, '#a8703f', f);
      for (let s = 0; s < 2; s++) box(3.6, 0.22, 0.07, 0, 1.45 + s * 0.32, -0.62, '#a8703f', f, 0, null, -0.18);
      [-1.55, 1.55].forEach(x => { box(0.12, 0.7, 0.9, x, 0.46, -0.05, '#2b3238', f); box(0.12, 0.85, 0.12, x, 1.06, -0.66, '#2b3238', f); box(0.1, 0.08, 0.75, x, 1.45, -0.15, '#2b3238', f); });
    }
    /* çiçeklikler */
    [[0, 14.6, 8, 1.6], [0, -14.6, 8, 1.6], [14.6, 0, 1.6, 8], [-14.6, 0, 1.6, 8]].forEach(([x, z, w, d], k) => {
      X.box(B, w + 0.3, 0.55, d + 0.3, x, 0.38, z, '#cfc6b4', null, 0, O); box(w, 0.08, d, x, 0.93, z, '#5a3f2a');
      const rr = rng('cicek' + k);
      for (let i = 0; i < 46; i++) { const px = x + (rr() - 0.5) * (w - 0.3), pz = z + (rr() - 0.5) * (d - 0.3); ball(0.16 + rr() * 0.08, px, 1.1 + rr() * 0.15, pz, rr() < 0.5 ? '#3f7a3c' : '#4f8f46'); if (rr() < 0.75) ball(0.09, px + (rr() - 0.5) * 0.2, 1.32 + rr() * 0.1, pz + (rr() - 0.5) * 0.2, pick(rr, ['#e0283a', '#ffd23f', '#ffffff', '#9b5fc0', '#ff8a3d', '#ff6f8a'])); }
    });
    /* çöp kutuları */
    [[12.4, 6.2], [-12.4, -6.2], [6.2, -12.4], [-6.2, 12.4]].forEach(([x, z]) => { X.cyl(B, 0.36, 0.3, 1.0, x, 0.5, z, '#3f6b4a', null, 10, O); cyl(0.4, 0.4, 0.1, x, 1.5, z, '#2f5038', null, 10); });
    /* bayrak direği */
    X.cyl(B, 0.5, 0.6, 0.5, 10.5, 0.5, -10.5, '#cfc6b4', null, 10, O); cyl(0.07, 0.1, 13, 10.5, 1.0, -10.5, '#e9eef0', null, 8); ball(0.16, 10.5, 14.1, -10.5, '#c9a23f');
    /* çay bahçesi: masalar, sandalyeler, direkler ve ampul dizileri, ocak, semaver */
    const TABLES = [[18.5, -5], [18.5, 0], [18.5, 5], [23, -5], [23, 0], [23, 5]];
    const CLOTH = [];
    TABLES.forEach(([x, z], i) => {
      cyl(0.08, 0.1, 0.92, x, 0.39, z, '#3a3f45', null, 8); cyl(0.42, 0.42, 0.06, x, 0.39, z, '#3a3f45', null, 10);
      cyl(0.62, 0.62, 0.06, x, 1.31, z, '#e9e4d8', null, 18);
      let g = new T.CylinderGeometry(0.64, 0.64, 0.005, 20, 1); const u = uvOf(i === 4 ? 'tavla' : 'cloth'), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, lerp(u[0], u[2], uv.getX(k)), lerp(u[1], u[3], uv.getY(k)));
      g.translate(x, 1.375, z); CLOTH.push(X.strip(g, { uv: 1 }));
      const rr = rng('masa' + i);
      for (let c = 0; c < 4; c++) {
        const a = c * Math.PI / 2 + (rr() - 0.5) * 0.3, f = F(x + Math.sin(a) * 1.2, z + Math.cos(a) * 1.2, a + Math.PI);
        box(0.62, 0.07, 0.6, 0, 0.98, 0, '#c58a45', f); box(0.62, 0.62, 0.07, 0, 1.05, -0.29, '#c58a45', f);
        for (let l = 0; l < 3; l++) box(0.62, 0.035, 0.05, 0, 1.15 + l * 0.15, -0.31, '#8a5a2c', f);
        [[-0.26, -0.24], [0.26, -0.24], [-0.26, 0.24], [0.26, 0.24]].forEach(([lx, lz]) => box(0.06, 0.6, 0.06, lx, 0.39, lz, '#6b4422', f));
      }
      if (i !== 4) for (let gI = 0; gI < 2; gI++) { const gx = x + (gI ? 0.25 : -0.22), gz = z + (gI ? -0.18 : 0.2); cyl(0.09, 0.09, 0.015, gx, 1.38, gz, '#ffffff', null, 10); cyl(0.045, 0.04, 0.13, gx, 1.395, gz, '#b5541a', null, 8); }
    });
    meshOf(CLOTH, MATD.atlas, false, true);
    const POLES = [[16.4, -7.2], [16.4, 0], [16.4, 7.2], [25.2, -7.2], [25.2, 0], [25.2, 7.2]];
    POLES.forEach(([x, z]) => { X.cyl(B, 0.09, 0.11, 4.4, x, 0.39, z, '#3a3f45', null, 6, O); });
    const BULB = [];
    for (let s = 0; s < 3; s++) {
      const z = -7.2 + s * 7.2, x0 = 16.4, x1 = 25.2, nB = 16;
      for (let i = 0; i <= nB; i++) { const t = i / nB, x = lerp(x0, x1, t), y = 4.7 - Math.sin(t * Math.PI) * 0.75; BULB.push([x, y, z]); if (i < nB) { const t2 = (i + 1) / nB, x2 = lerp(x0, x1, t2), y2 = 4.7 - Math.sin(t2 * Math.PI) * 0.75; box(Math.hypot(x2 - x, y2 - y), 0.03, 0.03, (x + x2) / 2, (y + y2) / 2 - 0.015, z, '#1d2b36', null, 0, null, 0, Math.atan2(y2 - y, x2 - x)); } }
    }
    /* gece ampullerin altında sıcak ışık */
    const BP = [];
    for (let s = 0; s < 3; s++) for (let i = 0; i < 3; i++) { let g = new T.PlaneGeometry(7.5, 7.5); g.rotateX(-Math.PI / 2); g.translate(17.9 + i * 2.95, 0.4, -7.2 + s * 7.2); BP.push(X.strip(g, { uv: 1 })); }
    const bpm = X.merged(BP, X.MAT.pool, false, false); if (bpm) { bpm.renderOrder = 2; group.add(bpm); }
    bulbs = new T.InstancedMesh(new T.IcosahedronGeometry(0.11, 1), new T.MeshBasicMaterial({ toneMapped: false }), BULB.length);
    const BC = ['#ffe9a8', '#ff6b5b', '#ffd23f', '#7dd87a', '#6fb7ff', '#ffffff'];
    BULB.forEach((p, i) => { M4.makeTranslation(p[0], p[1] - 0.12, p[2]); bulbs.setMatrixAt(i, M4); bulbs.setColorAt(i, new T.Color(BC[i % BC.length])); });
    bulbs.frustumCulled = false; group.add(bulbs);
    /* çay ocağı ve semaver */
    (function () {
      const f = F(26.3, 13.5, -Math.PI / 2);
      X.box(B, 3.2, 2.9, 2.2, 0, 0.39, 0, '#e7dcc4', f, 0, O); X.box(B, 3.6, 0.2, 2.8, 0, 3.29, 0.25, '#2f5d3a', f, 0, O);
      box(3.2, 1.05, 0.5, 0, 0.39, 1.35, '#8a5a2c', f); box(3.3, 0.08, 0.6, 0, 1.44, 1.35, '#c9a77c', f);
      box(2.6, 1.3, 0.05, 0, 1.6, 1.11, '#3a2a1c', f);
      cyl(0.32, 0.36, 0.75, 0.9, 1.52, 1.35, '#c9a23f', f, 12); cyl(0.2, 0.3, 0.25, 0.9, 2.27, 1.35, '#c9a23f', f, 12); cyl(0.09, 0.09, 0.4, 0.9, 2.52, 1.35, '#8a8f94', f, 8); cyl(0.17, 0.12, 0.22, 0.9, 2.92, 1.35, '#e9e4d8', f, 10);
      for (let i = 0; i < 6; i++) { cyl(0.04, 0.035, 0.12, -1.1 + i * 0.22, 1.52, 1.4, '#b5541a', f, 6); }
      tq(AT, 2.6, 0.65, 0, 3.75, 1.36, f, 0, uvOf('caySign')); box(2.72, 0.77, 0.1, 0, 3.365, 1.29, '#2f5d3a', f);
    })();
    /* gazete bayii */
    (function () {
      const f = F(-19, 19.5, Math.atan2(19, -19.5));
      X.box(B, 3.4, 2.9, 2.4, 0, 0.39, 0, '#d0281e', f, 0, O); X.box(B, 4.0, 0.22, 3.0, 0, 3.29, 0.25, '#ffffff', f, 0, O);
      box(1.3, 1.1, 0.08, 0, 1.6, 1.21, '#2a2f35', f); box(1.5, 0.12, 0.5, 0, 1.5, 1.4, '#e9e4d8', f);
      tq(AT, 1.0, 1.25, -1.15, 1.95, 1.23, f, 0, uvOf('kioskL')); tq(AT, 1.0, 1.25, 1.15, 1.95, 1.23, f, 0, uvOf('kioskR'));
      tq(AT, 3.4, 0.85, 0, 3.75, 1.42, f, 0, uvOf('kioskSign')); box(3.52, 0.97, 0.1, 0, 3.265, 1.35, '#ffffff', f);
      for (let i = 0; i < 3; i++) tq(AT, 0.42, 0.3, -0.45 + i * 0.45, 1.63, 1.55, f, 0, uvOf('paper'), -Math.PI / 2 + 0.12);
    })();
    /* telefon kulübesi */
    (function () {
      const f = F(-21.5, 3.5, Math.PI / 2);
      [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].forEach(([x, z]) => X.box(B, 0.12, 3.0, 0.12, x, 0.39, z, '#ffc83d', f, 0, O));
      X.box(B, 1.8, 0.25, 1.8, 0, 3.39, 0, '#2f5d8a', f, 0, O); box(1.62, 3.0, 0.06, 0, 0.39, -0.75, '#ffc83d', f); box(1.62, 0.9, 0.06, 0, 0.5, 0.75, '#ffc83d', f);
      box(0.55, 0.75, 0.25, 0, 1.75, -0.6, '#3a3f45', f); box(0.12, 0.42, 0.1, -0.2, 1.95, -0.42, '#1d1d1d', f);
      tq(AT, 1.5, 0.38, 0, 3.52, 0.91, f, 0, uvOf('phoneSign')); box(1.6, 0.46, 0.06, 0, 3.29, 0.86, '#2f5d8a', f);
    })();
    /* afiş direği */
    (function () {
      const x = 4, z = -19.5; X.cyl(B, 0.95, 0.95, 0.4, x, 0.39, z, '#2f4a3a', null, 16, O);
      let g = new T.CylinderGeometry(0.85, 0.85, 3.2, 24, 1, true); const u = uvOf('posters'), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, lerp(u[0], u[2], uv.getX(k)), lerp(u[1], u[3], uv.getY(k)));
      g.translate(x, 0.79 + 1.6, z); AT.push(X.strip(g, { uv: 1 }));
      X.cyl(B, 0.98, 0.98, 0.25, x, 3.99, z, '#2f4a3a', null, 16, O); X.cone(B, 0.95, 0.9, x, 4.24, z, '#2f4a3a', null, 16); ball(0.14, x, 5.2, z, '#c9a23f');
    })();
    /* çeşme */
    (function () {
      const f = F(-21, -17, Math.PI / 2);
      X.box(B, 2.6, 3.4, 1.0, 0, 0.39, -0.3, '#ece8df', f, 0, O); X.box(B, 3.0, 0.3, 1.3, 0, 3.79, -0.3, '#d9d2c4', f, 0, O);
      tq(AT, 2.4, 2.4, 0, 2.1, 0.21, f, 0, uvOf('fountain'));
      X.box(B, 2.2, 0.6, 0.9, 0, 0.39, 0.6, '#d9d2c4', f, 0, O); box(1.9, 0.05, 0.6, 0, 0.95, 0.6, '#5fa8c9', f);
      cyl(0.06, 0.06, 0.4, 0, 1.75, 0.35, '#c9a23f', f, 6, null, Math.PI / 2); cyl(0.025, 0.025, 0.8, 0, 0.98, 0.55, '#bfe4f2', f, 6);
    })();
    /* simit tezgâhında simitler, balonlar için ip, bisiklet, ayakkabı boyacısı sandığı */
    (function () {
      const sf = F(11, 15, 0.4);
      for (let i = 0; i < 10; i++) { let g = new T.RingGeometry(0.08, 0.2, 14); g.rotateX(-Math.PI / 2); g.translate(-0.75 + (i % 5) * 0.37, 1.48 + Math.floor(i / 5) * 0.42, -0.1 + (i % 2) * 0.1); g.applyMatrix4(sf.m); B.push(X.paint(g, i % 3 ? '#b8732f' : '#a5632a')); }
      const bf = F(-15.2, 17.2, 0.7);
      [-0.85, 0.85].forEach(x => { X.cyl(B, 0.46, 0.46, 0.06, x, 0.85, 0, '#1d1d1d', bf, 16, null, 0, Math.PI / 2); cyl(0.36, 0.36, 0.065, x, 0.85, 0, '#9aa1a8', bf, 12, null, 0, Math.PI / 2); });
      box(1.75, 0.07, 0.07, 0, 1.15, 0, '#c8301f', bf, 0, null, 0, 0.18); box(0.07, 0.8, 0.07, -0.25, 0.9, 0, '#c8301f', bf, 0, null, 0, 0.35); box(0.07, 0.75, 0.07, 0.8, 0.95, 0, '#c8301f', bf, 0, null, 0, -0.25);
      box(0.38, 0.09, 0.16, -0.38, 1.66, 0, '#1d1d1d', bf); box(0.07, 0.07, 0.7, 0.75, 1.75, 0, '#9aa1a8', bf);
      const kf = F(-12.2, 19.6, Math.PI * 0.75);
      X.box(B, 0.9, 0.55, 0.55, 0, 0.39, 0, '#6b4226', kf, 0, O); box(0.95, 0.06, 0.6, 0, 0.94, 0, '#c9a23f', kf);
      for (let i = 0; i < 4; i++) cyl(0.07, 0.07, 0.18, -0.33 + i * 0.22, 1.0, 0, '#e2b84a', kf, 8);
      box(0.32, 0.18, 0.5, 0, 1.0, 0.0, '#3a2a1c', kf); box(0.4, 0.42, 0.4, 0, 0.39, -0.75, '#6b4226', kf);
      box(0.55, 0.45, 0.5, 0, 0.39, 0.95, '#a8703f', kf); box(0.55, 0.5, 0.06, 0, 0.84, 1.18, '#a8703f', kf);
    })();
    meshOf(AT, MATD.atlas, true, true);
    meshOf(B, X.MAT.vc, true, true);
    meshOf(O, X.MAT.ink, false, false);

    /* bayrak (dalgalanır) */
    (function () {
      const g = new T.PlaneGeometry(3.3, 2.2, 14, 6), u = uvOf('flag'), uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, lerp(u[0], u[2], uv.getX(k)), lerp(u[1], u[3], uv.getY(k)));
      g.translate(1.65 + 0.08, 0, 0);
      flag = new T.Mesh(g, MATD.flag); flag.position.set(10.5, 12.85, -10.5); flag.castShadow = true; flag.userData.base = Float32Array.from(g.attributes.position.array); group.add(flag);
    })();

    /* balonlar */
    (function () {
      const n = 9; balIM = new T.InstancedMesh(new T.IcosahedronGeometry(0.27, 1).scale(1, 1.18, 1), new T.MeshStandardMaterial({ roughness: 0.35 }), n);
      const BCOL = ['#e0283a', '#ffd23f', '#2f6fa3', '#4caf7a', '#ff6f8a', '#9b5fc0', '#ff8a3d', '#ffffff', '#e0283a'];
      for (let i = 0; i < n; i++) { balloons.push({ a: i / n * Math.PI * 2, h: 0.6 + (i % 3) * 0.35, ph: i * 1.7 }); balIM.setColorAt(i, new T.Color(BCOL[i])); }
      balIM.castShadow = true; balIM.frustumCulled = false; group.add(balIM);
      const sg = new T.BoxGeometry(0.012, 1, 0.012); sg.translate(0, 0.5, 0);
      balIM.userData.str = new T.InstancedMesh(sg, new T.MeshBasicMaterial({ color: '#e9e4d8' }), n); balIM.userData.str.frustumCulled = false; group.add(balIM.userData.str);
    })();

    buildPeople(lt);
    buildPigeons(lt);
    buildCat();
    X.buildDetMs = Math.round(performance.now() - t0);
    CUR.buildMs = X.buildDetMs;
  }

  /* ---------- insanlar ---------- */
  /* yetişkin ölçüsü (k = 1): kalça eklemi 0,98; omuz 0,62 yukarıda; baş merkezi 0,96 yukarıda */
  const HIP = 0.98, THIGH = 0.47, SHIN = 0.43, UPPER = 0.38, FORE = 0.33;
  const SKIN = ['#f1c9a5', '#e8b98f', '#d9a47a', '#c98e64', '#f3d2b3', '#b97a52'];
  const HAIR = ['#2b211c', '#3b2a20', '#5a3a24', '#1d1a18', '#7a5a3a', '#a66b2c'];
  const PANTS = ['#34414b', '#2f3e5c', '#4a3f35', '#5b5f66', '#3a5a7a', '#6b5a45', '#22262b'];
  const SHOES = ['#2b2622', '#5a3a24', '#1d1d1d', '#e8e2d6', '#6b4226'];
  const MORE_SHIRTS = ['#e85d4a', '#3f7cc7', '#f2b632', '#4caf7a', '#9b5fc0', '#e88bb0', '#5f8f9f', '#c98a4b', '#ffffff', '#2f3e4c', '#d9cbb0', '#8fb3d9', '#b8463a'];
  const PART = {};
  function pgeo(name, g, n2) { g = X.flatN(g); PART[name] = { g, two: !!n2 }; }
  function makeGeos() {
    const B = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x || 0, y || 0, z || 0); return g; };
    const MRG = list => { const g = X.MERGE(list.map(x => x.index ? x.toNonIndexed() : x), false); return g; };
    pgeo('thigh', B(0.2, THIGH, 0.22, 0, -THIGH / 2, 0), 1);
    pgeo('shin', B(0.17, SHIN, 0.18, 0, -SHIN / 2, 0), 1);
    pgeo('shoe', B(0.18, 0.12, 0.33, 0, -0.06, 0.06), 1);
    pgeo('hips', B(0.44, 0.24, 0.27, 0, 0.02, 0));
    const tor = new T.BoxGeometry(0.5, 0.66, 0.3); tor.translate(0, 0.33 + 0.06, 0); const tp = tor.attributes.position; for (let i = 0; i < tp.count; i++) if (tp.getY(i) > 0.4) tp.setX(i, tp.getX(i) * 1.14);
    pgeo('torso', tor);
    const vest = new T.BoxGeometry(0.56, 0.6, 0.34); vest.translate(0, 0.38, 0); const vp = vest.attributes.position; for (let i = 0; i < vp.count; i++) if (vp.getY(i) > 0.4) vp.setX(i, vp.getX(i) * 1.12);
    pgeo('vest', vest);
    pgeo('upper', B(0.15, UPPER, 0.16, 0, -UPPER / 2, 0), 1);
    pgeo('fore', B(0.13, FORE, 0.14, 0, -FORE / 2, 0), 1);
    pgeo('hand', B(0.11, 0.13, 0.09, 0, -0.065, 0), 1);
    const head = new T.IcosahedronGeometry(0.2, 1); head.scale(0.92, 1.06, 1.0);
    pgeo('head', MRG([head, B(0.06, 0.08, 0.07, 0, -0.02, 0.195), B(0.05, 0.09, 0.06, 0.19, 0, 0), B(0.05, 0.09, 0.06, -0.19, 0, 0), new T.CylinderGeometry(0.085, 0.095, 0.16, 6).translate(0, -0.24, 0)]));
    pgeo('face', MRG([B(0.045, 0.045, 0.02, 0.07, 0.035, 0.183), B(0.045, 0.045, 0.02, -0.07, 0.035, 0.183), B(0.08, 0.018, 0.02, 0.07, 0.085, 0.178), B(0.08, 0.018, 0.02, -0.07, 0.085, 0.178)]));
    pgeo('stache', B(0.14, 0.035, 0.03, 0, -0.065, 0.19));
    const hs1 = new T.IcosahedronGeometry(0.215, 1); hs1.scale(0.98, 0.8, 1.02); hs1.translate(0, 0.07, -0.045);
    pgeo('hairS', hs1);
    const hl = new T.IcosahedronGeometry(0.215, 1); hl.scale(1.0, 0.82, 1.03); hl.translate(0, 0.07, -0.045);
    pgeo('hairL', MRG([hl, B(0.38, 0.46, 0.1, 0, -0.14, -0.17)]));
    pgeo('cap', MRG([new T.CylinderGeometry(0.205, 0.215, 0.1, 10).translate(0, 0.14, -0.01), B(0.3, 0.025, 0.16, 0, 0.1, 0.2)]));
    const sc = new T.IcosahedronGeometry(0.24, 1); sc.scale(1.0, 1.08, 1.02); sc.translate(0, 0.02, -0.065);
    pgeo('scarf', MRG([sc, B(0.42, 0.3, 0.3, 0, -0.22, -0.05)]));
    pgeo('skirt', new T.CylinderGeometry(0.25, 0.36, 0.55, 8).translate(0, -0.22, 0));
    const pap = new T.PlaneGeometry(0.62, 0.44), u = uvOf('paper'), puv = pap.attributes.uv; for (let i = 0; i < puv.count; i++) puv.setXY(i, lerp(u[0], u[2], puv.getX(i)), lerp(u[1], u[3], puv.getY(i)));
    PART.paper = { g: pap, two: false, tex: true };
    pgeo('glass', MRG([new T.CylinderGeometry(0.05, 0.042, 0.13, 8).translate(0, 0.065, 0), new T.CylinderGeometry(0.09, 0.09, 0.015, 10)]));
    pgeo('tray', MRG([new T.CylinderGeometry(0.28, 0.28, 0.025, 14), new T.CylinderGeometry(0.05, 0.042, 0.13, 8).translate(0.1, 0.07, 0.05), new T.CylinderGeometry(0.05, 0.042, 0.13, 8).translate(-0.1, 0.07, -0.04), new T.CylinderGeometry(0.05, 0.042, 0.13, 8).translate(0.02, 0.07, -0.14)]));
    pgeo('phone', B(0.06, 0.22, 0.07, 0, -0.08, 0.02));
  }
  function buildPeople(lt) {
    makeGeos();
    const plaza = plazaPeople();
    PLAZA = plaza.length; NMAX = PLAZA + (lt ? 24 : 56);
    Object.keys(PART).forEach(name => {
      const P = PART[name], n = P.two ? NMAX * 2 : NMAX;
      const mat = P.tex ? new T.MeshStandardMaterial({ map: MATD.atlas.map, roughness: 0.8, side: T.DoubleSide }) : new T.MeshStandardMaterial({ roughness: name === 'glass' || name === 'tray' ? 0.3 : 0.82, metalness: name === 'tray' ? 0.5 : 0 });
      const im = new T.InstancedMesh(P.g, mat, n); im.frustumCulled = false; im.castShadow = name !== 'face' && name !== 'stache' && name !== 'paper';
      for (let i = 0; i < n; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, new T.Color(1, 1, 1)); }
      PM[name] = im; group.add(im);
    });
    for (let i = 0; i < NMAX; i++) people.push(i < PLAZA ? plaza[i] : { lod: true, on: false, look: null });
    people.forEach((p, i) => { if (p.look) paintLook(i, p.look); });
  }
  function lookOf(seed, o) {
    const r = rng(seed), f = o && o.f != null ? o.f : r() < 0.45, old = o && o.old != null ? o.old : r() < 0.25, kid = !!(o && o.kid);
    const L = { f, old, kid, skin: pick(r, SKIN), hair: old ? pick(r, ['#b9b2a6', '#d6d0c4', '#8f8a82']) : pick(r, HAIR), shirt: (o && o.shirt) || pick(r, MORE_SHIRTS), pants: pick(r, PANTS), shoes: pick(r, SHOES) };
    L.style = (o && o.style) || (f ? (r() < 0.42 ? 'scarf' : r() < 0.6 ? 'hairL' : 'hairS') : (old && r() < 0.6 ? 'cap' : 'hairS'));
    L.skirt = f && !kid && (o && o.skirt != null ? o.skirt : r() < (L.style === 'scarf' ? 0.85 : 0.45));
    L.stache = !f && !kid && (o && o.stache != null ? o.stache : r() < (old ? 0.75 : 0.45));
    L.jacket = (o && o.jacket) || (!kid && old && !f && !(o && o.vest) && r() < 0.55 ? pick(r, ['#3b3f44', '#4a3f35', '#2f3e4c', '#5a4a3a']) : null);
    L.vest = (o && o.vest) || L.jacket;
    L.scarfCol = pick(r, ['#9b2f3a', '#e9e4d8', '#3f6b8a', '#c9a24a', '#6b4a7a', '#4f7a5a']);
    L.capCol = pick(r, ['#3b3f44', '#5a4a3a', '#6b6b6b']);
    if (o && o.skin) L.skin = o.skin;
    return L;
  }
  function colorAll(i, name, col, both) { const im = PM[name], c = CUR.col || (CUR.col = new T.Color()); c.set(col); if (both) { im.setColorAt(i * 2, c); im.setColorAt(i * 2 + 1, c); } else im.setColorAt(i, c); im.instanceColor.needsUpdate = true; }
  function paintLook(i, L) {
    colorAll(i, 'thigh', L.pants, 1); colorAll(i, 'shin', L.skirt ? L.skin : L.pants, 1); colorAll(i, 'shoe', L.shoes, 1); colorAll(i, 'hips', L.skirt ? L.shirt : L.pants);
    colorAll(i, 'torso', L.shirt); colorAll(i, 'vest', L.vest || '#ffffff'); colorAll(i, 'upper', L.jacket || L.shirt, 1); colorAll(i, 'fore', L.kid ? L.skin : (L.jacket || L.shirt), 1); colorAll(i, 'hand', L.skin, 1);
    colorAll(i, 'head', L.skin); colorAll(i, 'face', '#1d2b36'); colorAll(i, 'stache', L.old ? '#8f8a82' : '#2b211c');
    colorAll(i, 'hairS', L.hair); colorAll(i, 'hairL', L.hair); colorAll(i, 'cap', L.capCol); colorAll(i, 'scarf', L.scarfCol); colorAll(i, 'skirt', L.f ? pick(rng(L.shirt + L.pants), ['#3f4a6b', '#7a3a3a', '#5a4a3a', '#2f3e4c', '#6b5a7a']) : '#000');
    colorAll(i, 'glass', '#d98a3a'); colorAll(i, 'tray', '#c9ccd0'); colorAll(i, 'phone', '#1d1d1d'); colorAll(i, 'paper', '#ffffff');
  }
  /* meydanın insanları */
  function plazaPeople() {
    const P = [], add = (o) => { o.look = lookOf('kisi' + P.length, o.L); o.k = o.L && o.L.kid ? 0.68 + (P.length % 3) * 0.04 : 1.17 + (P.length % 5) * 0.03; o.ph = P.length * 1.37; o.hours = o.hours || [6, 24]; P.push(o); };
    const TABLES = [[18.5, -5], [18.5, 0], [18.5, 5], [23, -5], [23, 0], [23, 5]];
    TABLES.forEach(([x, z], i) => {
      const r = rng('masa' + i);
      for (let c = 0; c < 4; c++) {
        const a = c * Math.PI / 2 + (r() - 0.5) * 0.3, sit = i === 4 ? (c === 0 || c === 2) : r() < 0.55;
        if (!sit) continue;
        const act = i === 4 ? 'tavla' : r() < 0.35 ? 'read' : 'tea';
        add({ kind: 'sit', act, x: x + Math.sin(a) * 1.2, z: z + Math.cos(a) * 1.2, yaw: a + Math.PI, seat: 1.01, hours: [7, 24], L: i === 4 ? { old: true, f: false } : null });
      }
    });
    add({ kind: 'waiter', x: 24.2, z: 13.5, yaw: -Math.PI / 2, hours: [7, 24], L: { f: false, old: false, shirt: '#ffffff', vest: '#1d2b36', stache: true } });
    const kr = Math.atan2(19, -19.5), at = (lx, lz) => [-19 + lx * Math.cos(kr) + lz * Math.sin(kr), 19.5 - lx * Math.sin(kr) + lz * Math.cos(kr)];
    const kv = at(2.25, 0.9), kc = at(-0.3, 2.3);
    add({ kind: 'stand', act: 'vendor', x: kv[0], z: kv[1], yaw: kr - 0.5, hours: [6, 22], L: { f: false, old: true, stache: true } });
    add({ kind: 'stand', act: 'browse', x: kc[0], z: kc[1], yaw: kr + Math.PI, hours: [7, 21] });
    add({ kind: 'stand', act: 'phone', x: -21.5 + 0.05, z: 3.5, yaw: -Math.PI / 2, hours: [8, 23] });
    add({ kind: 'stand', act: 'idle', x: 12.6, z: 14.2, yaw: -1.2, hours: [6, 21], L: { f: false, shirt: '#ffffff', stache: true } });
    add({ kind: 'stand', act: 'balloon', x: 4.6, z: 17.3, yaw: Math.PI + 0.3, hours: [9, 20], L: { f: false, old: true, stache: true, jacket: '#5a4a3a', style: 'cap' } });
    add({ kind: 'sit', act: 'shine', x: -12.2 + Math.sin(Math.PI * 0.75 + Math.PI) * 0.75, z: 19.6 + Math.cos(Math.PI * 0.75 + Math.PI) * 0.75, yaw: Math.PI * 0.75, seat: 0.81, low: true, hours: [8, 20], L: { f: false, kid: false, old: false, stache: true } });
    add({ kind: 'sit', act: 'read', x: -12.2 + Math.sin(Math.PI * 0.75) * 0.95, z: 19.6 + Math.cos(Math.PI * 0.75) * 0.95, yaw: Math.PI * 0.75 + Math.PI, seat: 0.84, hours: [8, 20], L: { f: false, jacket: '#2f3e4c' } });
    /* banklar: NE iki yaşlı, SE başörtülü kadın, NW gazete okuyan genç */
    const bench = (i, lx, o) => { const a = i / 4 * Math.PI * 2 + Math.PI / 4, cx = Math.sin(a) * 9, cz = Math.cos(a) * 9; add(Object.assign({ kind: 'sit', x: cx + Math.cos(a) * lx, z: cz - Math.sin(a) * lx, yaw: a, seat: 1.15 }, o)); };
    bench(1, -0.8, { act: 'feed', L: { f: false, old: true, style: 'cap', stache: true, jacket: '#3b3f44' } }); bench(1, 0.85, { act: 'talk', L: { f: false, old: true } });
    bench(0, 0.6, { act: 'idle', L: { f: true, style: 'scarf' } });
    bench(2, 0.2, { act: 'read', L: { f: false, old: false } });
    for (let k = 0; k < 2; k++) add({ kind: 'kid', x: -3 + k * 4, z: 15.5, yaw: 0, hours: [9, 20], L: { kid: true, f: k === 1 } });
    for (let k = 0; k < 11; k++) add({ kind: 'walk', x: 0, z: 0, yaw: 0, hours: k < 3 ? [0, 24] : [7, 23] });
    return P;
  }
  /* yürüyüş yolları: kule çevresinde halka + ara sokak ağızları */
  const RING_R = 11.3, ALLEYS = [[10, 1], [-10, 1], [10, -1], [-10, -1], [1, 10], [1, -10], [-1, 10], [-1, -10]];
  /* ara sokak: dış kaldırım (43,5), ağız (27,5), meydana yaklaşma noktası */
  const alleyPts = q => { const ax = Math.abs(q[0]) === 1, sx = Math.sign(q[0]), sz = Math.sign(q[1]); return ax ? [[sx * 43.5, q[1]], [sx * 27.5, q[1]], [sx * 17.5, sz * 10.5]] : [[q[0], sz * 43.5], [q[0], sz * 27.5], [sx * 8.4, sz * 18.5]]; };
  function newWalk(p, r) {
    const A = pick(r, ALLEYS); let B = pick(r, ALLEYS); if (B === A) B = ALLEYS[(ALLEYS.indexOf(A) + 3) % 8];
    const PA = alleyPts(A), PB = alleyPts(B).reverse();
    const a0 = Math.atan2(PA[2][0], PA[2][1]), a1 = Math.atan2(PB[0][0], PB[0][1]);
    let da = a1 - a0; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    const path = PA.slice(), steps = Math.max(1, Math.ceil(Math.abs(da) / 0.35));
    for (let i = 0; i <= steps; i++) { const a = a0 + da * i / steps; path.push([Math.sin(a) * RING_R, Math.cos(a) * RING_R]); }
    PB.forEach(q => path.push(q));
    const off = (r() - 0.5) * 0.9;
    p.path = path.map((q, i) => i < 2 || i > path.length - 3 ? [q[0] + (Math.abs(q[0]) === 43.5 || Math.abs(q[0]) === 27.5 ? 0 : off), q[1] + (Math.abs(q[1]) === 43.5 || Math.abs(q[1]) === 27.5 ? 0 : off)] : [q[0] * (1 + off / 12), q[1] * (1 + off / 12)]);
    p.seg = 0; p.t = 0; p.speed = 1.6 + r() * 0.7; p.on = true; p.fade = 0;
  }
  const hourOk = (p, h) => p.hours[0] <= p.hours[1] ? h >= p.hours[0] && h < p.hours[1] : h >= p.hours[0] || h < p.hours[1];

  /* bir kişiyi çiz: kök + eklem açıları */
  const J = {};
  function TRS(m, x, y, z, rx, ry, rz) { E.set(rx || 0, ry || 0, rz || 0, 'YXZ'); return m.makeRotationFromEuler(E).setPosition(x, y, z); }
  function put(name, idx, parent, x, y, z, rx, ry, rz) { const m = J[name] || (J[name] = new T.Matrix4()); m.multiplyMatrices(parent, TRS(M5, x, y, z, rx, ry, rz)); PM[name].setMatrixAt(idx, m); return m; }
  function hide(i) { Object.keys(PM).forEach(n => { const P = PART[n]; if (P.two) { PM[n].setMatrixAt(i * 2, ZERO); PM[n].setMatrixAt(i * 2 + 1, ZERO); } else PM[n].setMatrixAt(i, ZERO); }); }
  /* poz: hL/hR kalça, kL/kR diz, sL/sR omuz [x, z], eL/eR dirsek, lean, head, bob */
  function draw1(i, p, x, y, z, yaw, k, P) {
    const L = p.look, root = J.root || (J.root = new T.Matrix4());
    root.makeRotationY(yaw).scale(S3.set(k, k, k)).setPosition(x, y + (P.bob || 0) * k, z);
    const hip = put('hips', i, root, 0, HIP, 0, 0, 0, 0);
    const chest = J.chest || (J.chest = new T.Matrix4()); chest.multiplyMatrices(root, TRS(M5, 0, HIP, 0, P.lean || 0, P.twist || 0, 0));
    PM.torso.setMatrixAt(i, chest);
    PM.vest.setMatrixAt(i, L.vest ? chest : ZERO);
    /* bacaklar */
    [[-1, P.hL, P.kL], [1, P.hR, P.kR]].forEach(([s, h, kn], side) => {
      const th = put('thigh', i * 2 + side, root, s * 0.12, HIP, 0, h, 0, 0);
      const sh = put('shin', i * 2 + side, th, 0, -THIGH, 0, kn, 0, 0);
      put('shoe', i * 2 + side, sh, 0, -SHIN, 0, -(h + kn) * (P.flat === false ? 0 : 1), 0, 0);
    });
    PM.skirt.setMatrixAt(i, L.skirt ? M4.multiplyMatrices(root, TRS(M5, 0, HIP + 0.08, 0, Math.max(-0.9, Math.min(P.hL, P.hR)) * 0.55, 0, 0)) : ZERO);
    /* kollar */
    const hands = [];
    [[-1, P.sL, P.eL], [1, P.sR, P.eR]].forEach(([s, sa, el], side) => {
      const up = put('upper', i * 2 + side, chest, s * 0.325, 0.62, 0, sa[0], 0, s * (sa[1] || 0) + s * 0.06);
      const fo = put('fore', i * 2 + side, up, 0, -UPPER, 0, el, 0, 0);
      const hm = side ? (J.hR || (J.hR = new T.Matrix4())) : (J.hL || (J.hL = new T.Matrix4())); hm.copy(put('hand', i * 2 + side, fo, 0, -FORE, 0, 0, 0, 0)); hands.push(hm);
    });
    /* baş */
    const head = put('head', i, chest, 0, 0.96, 0, P.nod || 0, P.head || 0, 0);
    PM.face.setMatrixAt(i, head);
    PM.stache.setMatrixAt(i, L.stache ? head : ZERO);
    ['hairS', 'hairL', 'cap', 'scarf'].forEach(n => PM[n].setMatrixAt(i, L.style === n ? head : ZERO));
    /* ellerdeki */
    PM.glass.setMatrixAt(i, P.glass ? M4.multiplyMatrices(hands[1], TRS(M5, 0, -0.12, 0.05, -(P.sR[0] + P.eR), 0, 0)) : ZERO);
    PM.phone.setMatrixAt(i, P.phone ? M4.multiplyMatrices(hands[1], TRS(M5, 0, -0.05, 0.02, 0, 0, 0)) : ZERO);
    if (P.paper) { M4.multiplyMatrices(chest, TRS(M5, 0, 0.6, 0.48, -0.35, 0, 0)); PM.paper.setMatrixAt(i, M4); } else PM.paper.setMatrixAt(i, ZERO);
    if (P.tray) { V.setFromMatrixPosition(hands[0]); M4.makeRotationY(yaw).setPosition(V.x, V.y - 0.05, V.z); PM.tray.setMatrixAt(i, M4); } else PM.tray.setMatrixAt(i, ZERO);
    return hands;
  }
  const P0 = () => ({ hL: 0, hR: 0, kL: 0, kR: 0, sL: [0, 0], sR: [0, 0], eL: -0.15, eR: -0.15, lean: 0, head: 0, bob: 0, nod: 0 });
  function walkPose(ph, amp) {
    const P = P0(), s = Math.sin(ph); amp = amp || 1;
    P.hL = -s * 0.5 * amp; P.hR = s * 0.5 * amp;
    P.kL = 0.12 + 0.55 * Math.max(0, Math.sin(ph + 1.9)) * amp; P.kR = 0.12 + 0.55 * Math.max(0, Math.sin(ph + 1.9 + Math.PI)) * amp;
    P.sL = [s * 0.42 * amp, 0]; P.sR = [-s * 0.42 * amp, 0]; P.eL = -0.25 - 0.2 * Math.max(0, s) * amp; P.eR = -0.25 - 0.2 * Math.max(0, -s) * amp;
    P.bob = Math.abs(Math.cos(ph)) * 0.035 * amp; P.lean = 0.04 * amp; return P;
  }
  function sitPose(t, act, ph) {
    const P = P0(); P.hL = P.hR = -1.5; P.kL = P.kR = 1.45; P.sL = [-0.45, 0.05]; P.sR = [-0.45, 0.05]; P.eL = P.eR = -0.9;
    if (act === 'tea') { const c = (t * 0.13 + ph) % 1, up = smooth(0.0, 0.08, c) * (1 - smooth(0.2, 0.28, c)); P.sR = [lerp(-0.45, -0.95, up), 0.1]; P.eR = lerp(-0.9, -2.15, up); P.glass = true; P.nod = -0.15 * up; P.head = Math.sin(t * 0.3 + ph) * 0.3 * (1 - up); }
    else if (act === 'read') { P.sL = [-1.0, 0.22]; P.sR = [-1.0, 0.22]; P.eL = P.eR = -1.05; P.paper = true; P.nod = 0.22; P.head = Math.sin(t * 0.7 + ph) * 0.12; }
    else if (act === 'tavla') { const c = (t * 0.4 + ph) % 1; P.lean = 0.25; P.sR = [-0.75 - 0.25 * Math.sin(c * Math.PI * 2), 0.1]; P.eR = -0.6; P.nod = 0.35; }
    else if (act === 'feed') { const c = (t * 0.35 + ph) % 1; P.sR = [-0.5 - 0.35 * smooth(0, 0.15, c) * (1 - smooth(0.3, 0.5, c)), 0.15]; P.eR = -0.5; P.nod = 0.25; P.head = -0.25; }
    else if (act === 'talk') { P.head = Math.sin(t * 0.5 + ph) * 0.45 - 0.3; P.sL = [-0.6 + Math.sin(t * 2.1 + ph) * 0.18, 0.12]; P.eL = -1.2 + Math.sin(t * 1.7) * 0.25; }
    else if (act === 'shine') { P.hL = P.hR = -1.1; P.kL = P.kR = 2.0; P.lean = 0.45; const c = Math.sin(t * 7 + ph); P.sL = [-1.0 + c * 0.15, 0.1]; P.sR = [-1.0 - c * 0.15, 0.1]; P.eL = P.eR = -0.6; P.nod = 0.4; }
    else { P.head = Math.sin(t * 0.25 + ph) * 0.5; }
    return P;
  }
  function standPose(t, act, ph) {
    const P = P0(); P.hL = 0.03; P.hR = -0.03; P.sL = [0.05, 0.05]; P.sR = [0.05, 0.05]; P.bob = Math.sin(t * 1.3 + ph) * 0.006; P.head = Math.sin(t * 0.4 + ph) * 0.35;
    if (act === 'phone') { P.sR = [-0.35, 0.95]; P.eR = -2.25; P.phone = true; P.head = 0.15 + Math.sin(t * 0.6) * 0.1; P.sL = [-0.25, 0.1]; P.eL = -1.4 + Math.sin(t * 1.9) * 0.3; }
    else if (act === 'balloon') { P.sR = [-2.4, 0.2]; P.eR = -0.25; }
    else if (act === 'vendor') { P.sL = [-0.6, 0.1]; P.sR = [-0.6 - 0.2 * Math.max(0, Math.sin(t * 0.9 + ph)), 0.1]; P.eL = P.eR = -0.8; }
    else if (act === 'browse') { P.nod = 0.25; P.sR = [-0.5, 0.05]; P.eR = -0.9; P.head = Math.sin(t * 0.5 + ph) * 0.25; }
    return P;
  }

  /* ---------- güvercinler ve kedi ---------- */
  function buildPigeons(lt) {
    const n = lt ? 14 : 26, r = rng('guvercin');
    const MRG = list => X.MERGE(list.map(x => x.index ? x.toNonIndexed() : x), false);
    const body = new T.IcosahedronGeometry(0.15, 1); body.scale(0.85, 0.8, 1.3); body.translate(0, 0.17, 0);
    const head = MRG([new T.IcosahedronGeometry(0.075, 1).translate(0, 0, 0), new T.BoxGeometry(0.03, 0.03, 0.07).translate(0, -0.01, 0.08)]);
    const tail = new T.BoxGeometry(0.12, 0.025, 0.16); tail.translate(0, 0, -0.08);
    const wing = new T.BoxGeometry(0.2, 0.02, 0.14); wing.translate(0.1, 0, 0);
    const leg = MRG([new T.BoxGeometry(0.02, 0.1, 0.02).translate(0.04, 0.05, 0), new T.BoxGeometry(0.02, 0.1, 0.02).translate(-0.04, 0.05, 0)]);
    [['body', body, n], ['head', head, n], ['tail', tail, n], ['wing', wing, n * 2], ['leg', leg, n]].forEach(([k, g, c]) => {
      const im = new T.InstancedMesh(X.flatN(g), new T.MeshStandardMaterial({ roughness: 0.8 }), c); im.frustumCulled = false; im.castShadow = k === 'body' || k === 'wing';
      PIG[k] = im; group.add(im);
    });
    const cols = ['#7d8a99', '#8792a0', '#6b7684', '#9aa3ad', '#e8e8e8', '#8a7a6a', '#5b6470'];
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, rad = 6.4 + r() * 6, col = new T.Color(pick(r, cols));
      const p = { x: Math.sin(a) * rad, z: Math.cos(a) * rad, y: 0.506, yaw: r() * 6.28, st: 'walk', t: r() * 3, tx: 0, tz: 0, ph: r() * 6, fly: null };
      if (i >= n - 6) { p.x = 1 + (r() - 0.5) * 6; p.z = 17 + (r() - 0.5) * 2; }
      pickTarget(p, r);
      pig.push(p);
      PIG.body.setColorAt(i, col); PIG.tail.setColorAt(i, col.clone().multiplyScalar(0.8)); PIG.wing.setColorAt(i * 2, col.clone().multiplyScalar(0.92)); PIG.wing.setColorAt(i * 2 + 1, col.clone().multiplyScalar(0.92));
      PIG.head.setColorAt(i, new T.Color(col.r > 0.85 ? '#dcdcdc' : '#4f5a68')); PIG.leg.setColorAt(i, new T.Color('#d0645a'));
    }
  }
  function pickTarget(p, r) { const a = Math.atan2(p.x, p.z) + (r() - 0.5) * 1.2, rad = clamp(Math.hypot(p.x, p.z) + (r() - 0.5) * 3, 6.3, 12.6); p.tx = Math.sin(a) * rad; p.tz = Math.cos(a) * rad; }
  function groundY(x, z) { return Math.abs(x) <= 13 && Math.abs(z) <= 13 ? 0.506 : 0.392; }
  function buildCat() {
    const a = 3 / 4 * Math.PI * 2 + Math.PI / 4, cx = Math.sin(a) * 9 - Math.cos(a) * 0.9, cz = Math.cos(a) * 9 + Math.sin(a) * 0.9;
    const g = new T.Group(); g.position.set(cx, 1.15, cz); g.rotation.y = a + Math.PI / 2;
    const mat = new T.MeshStandardMaterial({ color: '#e08a3a', roughness: 0.9 }), dark = new T.MeshStandardMaterial({ color: '#1d2b36' });
    const body = new T.Mesh(X.flatN(new T.IcosahedronGeometry(0.3, 1).scale(0.9, 0.62, 1.5)), mat); body.position.y = 0.17; body.castShadow = true; g.add(body);
    const head = new T.Mesh(X.flatN(new T.IcosahedronGeometry(0.17, 1)), mat); head.position.set(0, 0.3, 0.42); head.castShadow = true; g.add(head);
    [-1, 1].forEach(s => { const e = new T.Mesh(X.flatN(new T.ConeGeometry(0.06, 0.13, 4)), mat); e.position.set(s * 0.09, 0.45, 0.42); head.parent.add(e); const ey = new T.Mesh(new T.BoxGeometry(0.035, 0.025, 0.01), dark); ey.position.set(s * 0.06, 0.32, 0.585); g.add(ey); });
    const tail = new T.Group(); tail.position.set(0, 0.12, -0.42); const tm = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 0.5, 6).translate(0, 0, 0).rotateX(Math.PI / 2).translate(0, 0, -0.25), mat); tail.add(tm); g.add(tail);
    cat = { g, tail, head }; group.add(g);
  }

  /* ---------- her kare ---------- */
  const near = g => Math.hypot(g.tx - CX, g.tz - CZ) < 78;
  function update(dt, info, H) {
    if (!X) return;
    const cam = X.cam, plazaOn = near(cam) && cam.dist < 320, lodOn = cam.dist < 210;
    if (!built && plazaOn) build();
    if (!built) return;
    if (!plazaOn && !lodOn) { if (visible) { group.visible = false; visible = false; } return; }
    group.visible = true; visible = true;
    clockT += dt;
    const t = clockT, h = info.hour, n = info.night;
    /* plaza katmanının sabit kısımları yalnız Çarşı'ya yakınken; insanlar yakındaki yayalar için de */
    group.children.forEach(c => { if (!c.userData.people) c.visible = plazaOn; });
    Object.keys(PM).forEach(k => { PM[k].visible = true; PM[k].userData.people = 1; });
    /* gece: pencere ışıkları, televizyon, ampuller */
    if (litMesh) { litMesh.visible = plazaOn && n > 0.04; MATD.lit.color.setScalar(clamp(n * 1.25, 0, 1)); }
    if (tvMesh) { tvMesh.visible = plazaOn && n > 0.04; const fl = 0.75 + 0.25 * Math.sin(t * 13) * Math.sin(t * 3.1 + 1) + (Math.random() < 0.04 ? -0.3 : 0); MATD.tv.color.setRGB(0.7 * n * fl, 0.85 * n * fl, 1.0 * n * fl); }
    if (bulbs) { const open = h >= 7 || h < 0.5; bulbs.material.color.setScalar(open ? lerp(0.55, 1.0, n) : 0.3); }
    /* bayrak */
    if (flag && plazaOn) {
      const pos = flag.geometry.attributes.position, b = flag.userData.base;
      for (let i = 0; i < pos.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], w = x / 3.4; pos.setZ(i, Math.sin(x * 2.1 - t * 4.2 + y * 0.6) * 0.22 * w + Math.sin(x * 4.3 - t * 6.3) * 0.05 * w); pos.setY(i, y - w * w * 0.12); }
      pos.needsUpdate = true; flag.geometry.computeVertexNormals();
    }
    /* kedi */
    if (cat && plazaOn) { cat.tail.rotation.y = Math.sin(t * 1.6) * 0.6; cat.tail.rotation.x = 0.25 + Math.sin(t * 0.9) * 0.15; cat.head.rotation.y = Math.sin(t * 0.21) * 0.5; }
    /* insanlar */
    const rr = Math.random;
    let balloonHand = null;
    for (let i = 0; i < PLAZA; i++) {
      const p = people[i];
      if (!plazaOn || !hourOk(p, h)) { hide(i); continue; }
      let P, x = p.x, z = p.z, y = groundY(p.x, p.z), yaw = p.yaw, kf = 1;
      if (p.kind === 'sit') { P = sitPose(t, p.act, p.ph); y = p.seat + 0.07 * p.k - HIP * p.k; if (p.low) { P.hL = P.hR = -1.25; P.kL = P.kR = 1.9; } }
      else if (p.kind === 'stand') P = standPose(t, p.act, p.ph);
      else if (p.kind === 'walk') {
        if (!p.path) newWalk(p, rr);
        let a = p.path[p.seg], b = p.path[p.seg + 1];
        const Lg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01; p.t += p.speed * dt / Lg;
        while (p.t >= 1) { p.t -= 1; p.seg++; if (!p.path[p.seg + 1]) { newWalk(p, rr); break; } }
        a = p.path[p.seg]; b = p.path[p.seg + 1];
        x = lerp(a[0], b[0], p.t); z = lerp(a[1], b[1], p.t); y = groundY(x, z) - (Math.abs(x) > 42.2 || Math.abs(z) > 42.2 ? 0.046 : 0); yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
        p.x = x; p.z = z; p.ph += dt * p.speed * 3.3; P = walkPose(p.ph, 1);
        const last = p.seg === p.path.length - 2; p.fade = Math.min(1, (p.fade || 0) + dt * 2); kf = last ? Math.min(p.fade, Math.max(0.02, (1 - p.t) * 3)) : p.fade;
      } else if (p.kind === 'kid') {
        if (!p.tg || Math.hypot(p.tg[0] - p.x, p.tg[1] - p.z) < 0.4) { const pg = pig[Math.floor(rr() * pig.length)]; p.tg = pg && rr() < 0.7 ? [pg.x, pg.z] : [(rr() - 0.5) * 18, 13.5 + rr() * 4]; p.tg[0] = clamp(p.tg[0], -12, 12); p.tg[1] = clamp(p.tg[1], -12.5, 18); if (Math.hypot(p.tg[0], p.tg[1]) < 10.2) { const a = Math.atan2(p.tg[0], p.tg[1]); p.tg = [Math.sin(a) * 10.6, Math.cos(a) * 10.6]; } }
        const dx = p.tg[0] - p.x, dz = p.tg[1] - p.z, d = Math.hypot(dx, dz), sp = 3.6;
        p.x += dx / d * Math.min(d, sp * dt); p.z += dz / d * Math.min(d, sp * dt); x = p.x; z = p.z; y = groundY(x, z); yaw = Math.atan2(dx, dz);
        p.ph += dt * sp * 3.0; P = walkPose(p.ph, 1.5); P.sL = [P.sL[0] - 0.3, 0.2]; P.sR = [P.sR[0] - 0.3, 0.2];
      } else if (p.kind === 'waiter') {
        /* çaycı: ocaktan koridora (x 20,75), oradan masanın yanına; sonra geri */
        if (!p.q) { p.q = []; p.home = true; p.wait = 1.5; }
        if (!p.q.length && p.wait <= 0) {
          if (p.home) { const TB = [[18.5, -5], [18.5, 0], [18.5, 5], [23, -5], [23, 0], [23, 5]], tb = TB[Math.floor(rr() * TB.length)], sx = tb[0] < 20 ? 0.95 : -0.95; p.q = [[20.75, 10.5], [20.75, tb[1] + 0.95], [tb[0] + sx, tb[1] + 0.95]]; p.face = Math.atan2(-sx, -0.95); }
          else { p.q = [[20.75, p.z], [20.75, 10.5], [24.2, 13.5]]; p.face = Math.PI / 2; }
          p.home = !p.home;
        }
        if (p.q.length) {
          const tg = p.q[0], dx = tg[0] - p.x, dz = tg[1] - p.z, d = Math.hypot(dx, dz), sp = 1.7;
          if (d < 0.06) { p.q.shift(); if (!p.q.length) { p.wait = p.home ? 2.4 : 1.8; p.yaw = p.face; } }
          else { p.x += dx / d * Math.min(d, sp * dt); p.z += dz / d * Math.min(d, sp * dt); p.yaw = Math.atan2(dx, dz); }
          p.ph += dt * sp * 3.3; P = walkPose(p.ph, 0.9);
        } else { p.wait -= dt; P = standPose(t, 'idle', p.ph); P.sR = [-0.7, 0.05]; P.eR = -0.5 - 0.4 * Math.max(0, Math.sin(t * 3)); }
        P.sL = [-0.35, 0.1]; P.eL = -1.45; P.tray = true; x = p.x; z = p.z; yaw = p.yaw; y = groundY(x, z);
      }
      if (!P) { hide(i); continue; }
      const hands = draw1(i, p, x, y, z, yaw, p.k * kf, P);
      if (p.act === 'balloon') balloonHand = (J.bal || (J.bal = new T.Matrix4())).copy(hands[1]);
      if (p.kind === 'walk' || p.kind === 'kid' || p.kind === 'waiter') { p.wx = x; p.wz = z; }
    }
    /* yakındaki yayalar: basit modelin yerine ayrıntılı model */
    lodWalkers(lodOn);
    Object.keys(PM).forEach(k => { PM[k].instanceMatrix.needsUpdate = true; });
    /* balonlar */
    if (balIM) {
      const s = balIM.userData.str;
      for (let i = 0; i < balloons.length; i++) {
        if (!balloonHand || !plazaOn) { balIM.setMatrixAt(i, ZERO); s.setMatrixAt(i, ZERO); continue; }
        V.setFromMatrixPosition(balloonHand); const b = balloons[i], bx = V.x + Math.sin(b.a) * 0.45 + Math.sin(t * 0.9 + b.ph) * 0.08, bz = V.z + Math.cos(b.a) * 0.45, by = V.y + 1.1 + b.h + Math.sin(t * 1.3 + b.ph) * 0.06;
        M4.makeTranslation(bx, by, bz); balIM.setMatrixAt(i, M4);
        V2.set(bx - V.x, by - 0.38 - V.y, bz - V.z); const len = V2.length(); Q.setFromUnitVectors(S3.set(0, 1, 0), V2.normalize()); M4.compose(V, Q, S3.set(1, len, 1)); s.setMatrixAt(i, M4); S3.set(1, 1, 1);
      }
      balIM.instanceMatrix.needsUpdate = true; s.instanceMatrix.needsUpdate = true;
    }
    if (plazaOn) updatePigeons(dt, t, h, n);
  }
  function lodWalkers(on) {
    const W = X.walkers(), tIM = X.torsoIM(), rIM = X.restIM(), cam = X.cam;
    let slot = PLAZA;
    if (on && W && tIM) {
      for (let i = 0; i < W.length && slot < NMAX; i++) {
        const w = W[i]; if (!w.on) continue;
        tIM.getMatrixAt(i, M4); V.setFromMatrixPosition(M4);
        if (Math.hypot(V.x - cam.tx, V.z - cam.tz) > 58) continue;
        const sc = V2.setFromMatrixColumn(M4, 0).length(); if (sc < 0.05) continue;
        const yaw = Math.atan2(M4.elements[8], M4.elements[10]);
        tIM.setMatrixAt(i, ZERO); rIM.setMatrixAt(i, ZERO);
        const p = people[slot], key = i + ':' + (w.path && w.path[0] ? w.path[0][0].toFixed(1) + w.path[0][1].toFixed(1) : '') + ':' + w.col;
        if (p.key !== key) { p.key = key; p.look = lookOf('yaya' + key, { shirt: X.SHIRTS[w.col] }); paintLook(slot, p.look); }
        p.on = true;
        draw1(slot, p, V.x, 0.34, V.z, yaw, sc, walkPose(w.ph, 1.15));
        slot++;
      }
      tIM.instanceMatrix.needsUpdate = true; rIM.instanceMatrix.needsUpdate = true;
    }
    for (let i = slot; i < NMAX; i++) if (people[i].on !== false) { hide(i); people[i].on = false; }
    CUR.lod = slot - PLAZA;
  }
  function updatePigeons(dt, t, h, night) {
    const n = pig.length, r = Math.random, sleepy = night > 0.5;
    for (let i = 0; i < n; i++) {
      const p = pig[i];
      if (p.st !== 'fly') {
        let scare = false;
        for (let k = 0; k < PLAZA && !scare; k++) { const q = people[k]; if (q.wx != null && hourOk(q, h) && Math.hypot(q.wx - p.x, q.wz - p.z) < (q.kind === 'kid' ? 2.4 : 1.3)) scare = true; }
        if (scare) { const a = r() * Math.PI * 2, rad = 6.4 + r() * 6; p.fly = { x0: p.x, z0: p.z, x1: Math.sin(a) * rad, z1: Math.cos(a) * rad, t: 0, d: 1.8 + r() * 1.2, hgt: 2.5 + r() * 2.5 }; p.st = 'fly'; }
      }
      let flap = 0;
      if (p.st === 'fly') {
        const f = p.fly; f.t += dt / f.d; const u = Math.min(1, f.t);
        p.x = lerp(f.x0, f.x1, u); p.z = lerp(f.z0, f.z1, u); p.y = lerp(groundY(f.x0, f.z0), groundY(f.x1, f.z1), u) + Math.sin(u * Math.PI) * f.hgt; p.yaw = Math.atan2(f.x1 - f.x0, f.z1 - f.z0);
        flap = Math.sin(t * 28 + i) * 0.9; if (u >= 1) { p.st = 'walk'; pickTarget(p, r); }
      } else if (!sleepy) {
        p.t -= dt;
        if (p.t <= 0) { p.st = r() < 0.45 ? 'peck' : 'walk'; p.t = 1 + r() * 3; if (p.st === 'walk') pickTarget(p, r); }
        if (p.st === 'walk') { const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); if (d > 0.05) { const sp = 0.55; p.x += dx / d * Math.min(d, sp * dt); p.z += dz / d * Math.min(d, sp * dt); p.yaw = Math.atan2(dx, dz); } p.ph += dt * 9; }
        p.y = groundY(p.x, p.z);
      } else p.y = groundY(p.x, p.z);
      const bob = p.st === 'walk' ? Math.sin(p.ph) * 0.03 : 0, peck = p.st === 'peck' ? Math.max(0, Math.sin(t * 9 + i)) : 0;
      M4.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z); PIG.body.setMatrixAt(i, M4); PIG.leg.setMatrixAt(i, p.st === 'fly' ? ZERO : M4);
      M5.makeRotationFromEuler(E.set(peck * 0.9, 0, 0, 'YXZ')).setPosition(0, 0.3 - peck * 0.12, 0.17 + bob + peck * 0.06); J.pg = (J.pg || new T.Matrix4()).multiplyMatrices(M4, M5); PIG.head.setMatrixAt(i, J.pg);
      M5.makeRotationX(-0.35 + (p.st === 'fly' ? 0.3 : 0)).setPosition(0, 0.2, -0.17); J.pt = (J.pt || new T.Matrix4()).multiplyMatrices(M4, M5); PIG.tail.setMatrixAt(i, J.pt);
      [-1, 1].forEach((s, side) => { M5.makeRotationFromEuler(E.set(0, s > 0 ? 0 : Math.PI, (p.st === 'fly' ? flap : -0.9) * 1, 'YXZ')).setPosition(s * 0.1, 0.22, 0.02); J.pw = (J.pw || new T.Matrix4()).multiplyMatrices(M4, M5); PIG.wing.setMatrixAt(i * 2 + side, J.pw); });
    }
    ['body', 'head', 'tail', 'wing', 'leg'].forEach(k => { PIG[k].instanceMatrix.needsUpdate = true; });
  }

  function off() { if (group) group.visible = false; visible = false; }
  function stats() { return { built, visible, plaza: PLAZA, lod: CUR.lod || 0, buildMs: CUR.buildMs || 0 }; }
  root.LimanDetay = { init, prebuild, update, near, off, stats, minDist: MIN_DIST };
})(typeof window !== 'undefined' ? window : globalThis);
