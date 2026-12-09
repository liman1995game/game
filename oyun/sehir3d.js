/* ============================================================
   LİMAN 1995 · 3D ŞEHİR
   Haritanın üç boyutlu hâli. Kurallar, kayıtlar ve arayüz aynı;
   sadece şehir görünümü değişir.
   - Güneş global saatle doğar ve batar; yazın günler uzun, kışın gölgeler uzun.
   - Dükkân kapanınca kepenk iner, gece vitrin ve tabela yanar.
   - Saat kulesi oyun saatini gösterir: herkes aynı saati görür.
   - Müşteriler gerçek satış sayısıyla orantılı olarak dükkânlara yürür.
   Harita API'si oyun/harita.js ile aynıdır: mount, draw, pulse, setTime, nightOf.
   ============================================================ */
(function (root) {
  'use strict';
  const M = root.LimanMotor;
  let T = null, MERGE = null;

  /* ---------- yerleşim ---------- */
  const U = 104, IN = 42, RING = 43.6, LOOP = 48.5, OL = 0.24, LDEPTH = 14;
  const DPOS = { carsi: [0, 0], kampus: [0, -U], sanayi: [-U, 0], yeni: [U, 0], sahil: [0, U] };
  const ORDER = ['sanayi', 'kampus', 'carsi', 'sahil', 'yeni'];
  const INK = '#1d2b36', TOM = '#ff4d2e', SUN = '#ffc83d';
  const SECCOL = {
    kahve: ['#6b4f3a', '#f3e6cf', '#4e3828', '#ffe2a6'], bufe: ['#d8402f', '#ffffff', '#a8301f', '#fff0c4'],
    video: ['#2c4a7a', '#ffd23f', '#1f3557', '#ffe9b8'], atari: ['#7b2fa0', '#ff5fb3', '#5a2078', '#ffc8ef'],
    netkafe: ['#147a7a', '#bdf3ef', '#0e5757', '#c4ecff'], gsm: ['#f08a24', '#fff3d6', '#c06a12', '#fff1d0']
  };
  const SIGNTXT = { kahve: 'KAHVE', bufe: 'BÜFE', video: 'VİDEO', atari: 'ATARİ', netkafe: 'NET KAFE', gsm: 'GSM' };
  const TOPS = { kampus: '#a7cd85', carsi: '#ddd2bd', yeni: '#b7da96', sanayi: '#c3beb1', sahil: '#ecd7a4' };
  const STYLE = {
    carsi: { fl: [2, 4], pal: ['#ead7b4', '#e2b68e', '#d8c39d', '#f0e3c5', '#d6a787', '#e9cfa9'], roof: 'tile', bal: 0.55, pan: true },
    kampus: { fl: [2, 3], pal: ['#c0705a', '#b8644e', '#cc8566', '#d9b08c', '#e4d2b3'], roof: 'tile', bal: 0.2 },
    yeni: { fl: [4, 6], pal: ['#f2e2c4', '#ecc9c0', '#cfe1d1', '#f1dca6', '#dde6ee', '#f4d3b6'], roof: 'flat', bal: 0.9, laundry: 0.55 },
    sanayi: { fl: [1, 2], pal: ['#9fabb1', '#b5ad9f', '#8f9d92', '#a6abb8', '#c2b59b'], roof: 'shed', bal: 0 },
    sahil: { fl: [2, 3], pal: ['#f7f4ec', '#eef3f5', '#f5ecdb', '#f9f1e4'], roof: 'flat', bal: 0.6, trim: '#2f7fb5' }
  };
  const SLOTS = [];
  [-20, 0, 20].forEach(o => SLOTS.push(['S', o]));
  [20, 0, -20].forEach(o => SLOTS.push(['E', o]));
  [20, 0, -20].forEach(o => SLOTS.push(['W', o]));
  [-20, 0, 20].forEach(o => SLOTS.push(['N', o]));
  const SHIRTS = ['#e85d4a', '#3f7cc7', '#f2b632', '#4caf7a', '#9b5fc0', '#e88bb0', '#5f8f9f', '#c98a4b', '#ffffff', '#2f3e4c'];
  const CARCOL = ['#f4f1ea', '#c8402f', '#e9c46a', '#2f5d8a', '#e8e1cf', '#5d7f4f', '#a63a3a', '#f2d23c', '#d9d9d9', '#3c4a57'];

  function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = hash(seed) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- geometri yardımcıları ---------- */
  const colCache = {};
  const COL = hex => colCache[hex] || (colCache[hex] = new T.Color(hex));
  function strip(g, keep) { if (g.index) g = g.toNonIndexed(); ['uv', 'uv1', 'uv2', 'color'].forEach(k => { if (g.attributes[k] && !(keep && keep[k])) g.deleteAttribute(k); }); return g; }
  function paint(g, hex) {
    g = strip(g);
    const n = g.attributes.position.count, a = new Float32Array(n * 3), c = COL(hex);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    return g;
  }
  function flatN(g) { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; }
  function place(g, x, y, z, f, ry, rx, rz) { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); if (f) g.applyMatrix4(f.m); return g; }
  function frame(x, z, ry) {
    const c = Math.cos(ry), s = Math.sin(ry);
    return { m: new T.Matrix4().makeRotationY(ry).setPosition(x, 0, z), x, z, ry, w: (lx, ly, lz) => new T.Vector3(x + lx * c + lz * s, ly, z - lx * s + lz * c) };
  }
  /* kutu: (x, z) taban merkezi, y taban yüksekliği; O verilirse mürekkep kontur eklenir */
  function box(B, w, h, d, x, y, z, hex, f, ry, O, rx, rz) {
    B.push(paint(place(new T.BoxGeometry(w, h, d), x, y + h / 2, z, f, ry, rx, rz), hex));
    if (O) O.push(strip(place(new T.BoxGeometry(w + 2 * OL, h + 2 * OL, d + 2 * OL), x, y + h / 2, z, f, ry, rx, rz)));
  }
  function cyl(B, r1, r2, h, x, y, z, hex, f, seg, O, rx, rz) {
    const yy = (rx || rz) ? y : y + h / 2;
    B.push(paint(place(new T.CylinderGeometry(r1, r2, h, seg || 10), x, yy, z, f, 0, rx, rz), hex));
    if (O) O.push(strip(place(new T.CylinderGeometry(r1 + OL, r2 + OL, h + 2 * OL, seg || 10), x, yy, z, f, 0, rx, rz)));
  }
  function cone(B, r, h, x, y, z, hex, f, seg, ry, O, sx, sz) {
    let g = new T.ConeGeometry(r, h, seg || 8); if (sx || sz) g.scale(sx || 1, 1, sz || 1); g = flatN(g);
    B.push(paint(place(g, x, y + h / 2, z, f, ry), hex));
    if (O) { let o = new T.ConeGeometry(r + OL * 1.6, h + OL * 2.4, seg || 8); if (sx || sz) o.scale(sx || 1, 1, sz || 1); O.push(strip(place(o, x, y + h / 2 - OL * 0.6, z, f, ry))); }
  }
  function ball(B, r, x, y, z, hex, f, sx, sy, sz, detail) {
    let g = new T.IcosahedronGeometry(r, detail || 0); g.scale(sx || 1, sy || 1, sz || 1); g = flatN(g);
    B.push(paint(place(g, x, y, z, f), hex));
  }
  /* üçgen prizma çatı: genişlik w (x), derinlik d (z), yükseklik h; tabanı y'de */
  function gable(B, w, d, h, x, y, z, hex, f, ry, O) {
    const mk = (W, D, H) => { let g = new T.CylinderGeometry(1, 1, D, 3, 1); g.rotateX(-Math.PI / 2); g.scale(W / 1.732, H / 1.5, 1); g.translate(0, H / 3, 0); return flatN(g); };
    B.push(paint(place(mk(w, d, h), x, y, z, f, ry), hex));
    if (O) O.push(strip(place(mk(w + 2 * OL * 1.7, d + 2 * OL, h + 2 * OL * 1.6), x, y - OL * 0.5, z, f, ry)));
  }
  /* kırma çatı (dört yana eğimli) */
  function hip(B, w, d, h, x, y, z, hex, f, O) {
    const mk = (W, D, H) => { let g = new T.ConeGeometry(1, H, 4, 1); g.rotateY(Math.PI / 4); g.scale(W / 1.4142, 1, D / 1.4142); g.translate(0, H / 2, 0); return flatN(g); };
    B.push(paint(place(mk(w, d, h), x, y, z, f), hex));
    if (O) O.push(strip(place(mk(w + OL * 3, d + OL * 3, h + OL * 2), x, y - OL * 0.6, z, f)));
  }
  /* dokulu dörtgen (tabela, saat kadranı): atlas karesinin uv'si verilir */
  function quad(TX, w, h, x, y, z, f, ry, uv) {
    let g = new T.PlaneGeometry(w, h); const a = g.attributes.uv;
    for (let i = 0; i < a.count; i++) a.setXY(i, lerp(uv[0], uv[2], a.getX(i)), lerp(uv[1], uv[3], a.getY(i)));
    g = strip(g, { uv: 1 }); TX.push(place(g, x, y, z, f, ry));
  }
  function merged(list, mat, cast, recv) {
    if (!list || !list.length) return null;
    const g = MERGE(list, false); list.forEach(x => x.dispose());
    if (!g) return null;
    const mesh = new T.Mesh(g, mat);
    mesh.castShadow = !!cast; mesh.receiveShadow = !!recv; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    return mesh;
  }

  /* ---------- durum ---------- */
  let host = null, cv = null, ov = null, ctl = null, opts = {}, renderer = null, scene = null, camera = null;
  let sun = null, moon = null, hemi = null, raf = 0, paused = false, failed = false, mounted = false;
  let MAT = {}, TEX = {}, staticGroup = null, shopGroup = null, lifeGroup = null;
  let SL = {}, hitBoxes = [], labels = {}, selFrame = null, tutFrame = null, star = null, bubbleEl = null;
  let W = null, ST = {}, shopSig = '', bubbleSig = '', lastBubble = 0;
  let timeH = 12, timeAt = 0, timeFixed = true, secPerHour = 112.5, curMonth = -1, curNight = -1;
  let shutters = {}, litGlass = {}, seasonTrees = {}, umbrellas = null, beachPeople = null;
  let walkers = [], torsoIM = null, restIM = null, WMAX = 140, cars = [], carIM = null, lightIM = null;
  let boats = [], ferry = null, gulls = null, gullData = [], beam = null, beamPivot = null, lampMesh = null, poolMesh = null, litWin = null;
  let hourIM = null, minIM = null, clockFaces = [], towerLight = null, floodHeads = null, lampRoom = null;
  let buildMs = 0;
  /* 0.4.2: ultra detay katmanı (oyun/sehir3d-detay.js) ve köşe binalarının bilgisi */
  let DET = null; const CORN = {};
  let waterMat = null, waterTime = { value: 0 }, lowTier = false, fpsAcc = 0, fpsN = 0, degraded = 0, lastTs = 0, lastRender = 0;
  const cam = { tx: 0, tz: 16, dist: 470, th: Math.PI / 4, ph: 0.72 }, goal = { tx: 0, tz: 16, dist: 470, th: Math.PI / 4, ph: 0.72 };
  const HOME = { tx: 0, tz: 16, dist: 470, th: Math.PI / 4, ph: 0.72 };

  function supported() {
    if (!root.THREE || !root.THREE_MERGE) return false;
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }

  /* ---------- güneş, gece ---------- */
  function sunInfo(H) {
    const ck = M.clock(H), doy = ck.m * 30.4 + ck.d;
    const season = Math.cos((doy - 172) / 365 * 2 * Math.PI);
    const rise = 6.55 - 1.0 * season, set = 18.95 + 1.35 * season;
    const maxEl = (49 + 23.5 * season) * Math.PI / 180;
    const h = ((H % 24) + 24) % 24, p = (h - rise) / (set - rise);
    const el = Math.sin(Math.PI * clamp(p, -0.35, 1.35)) * maxEl;
    const az = Math.PI * clamp(p, 0, 1);
    const dir = { x: Math.cos(az) * Math.cos(Math.max(el, 0.05)), y: Math.sin(Math.max(el, 0.05)), z: Math.sin(az) * Math.cos(Math.max(el, 0.05)) };
    const deg = el * 180 / Math.PI;
    return { el, deg, dir, night: smooth(5, -6, deg), day: smooth(-7, 7, deg), tw: Math.exp(-Math.pow(deg / 6, 2)), month: ck.m, hour: h, ck };
  }
  function nightOf(H) { return 0.62 * sunInfo(H).night; }

  /* ---------- dokular ---------- */
  const ICONS = {
    kahve: 'M4 7h10v4a5 5 0 0 1 -5 5a5 5 0 0 1 -5 -5z M14 9h1.5a2 2 0 0 1 0 4H14 M7 4c0-1 1-1 1-2M10 4c0-1 1-1 1-2',
    bufe: 'M4 9a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v7H4z M4 12h12',
    video: 'M4 5h12a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1 -1.5 1.5h-12a1.5 1.5 0 0 1 -1.5 -1.5v-7a1.5 1.5 0 0 1 1.5 -1.5z M5 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M11 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    atari: 'M4.5 12h11a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1 -1.5 1.5h-11a1.5 1.5 0 0 1 -1.5 -1.5v-2a1.5 1.5 0 0 1 1.5 -1.5z M10 12V6 M7.8 5a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0',
    netkafe: 'M4.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1 -1.5 1.5h-11a1.5 1.5 0 0 1 -1.5 -1.5v-7a1.5 1.5 0 0 1 1.5 -1.5z M7 17h6M10 13.5V17',
    gsm: 'M7.8 3h4.4a1.8 1.8 0 0 1 1.8 1.8v10.4a1.8 1.8 0 0 1 -1.8 1.8h-4.4a1.8 1.8 0 0 1 -1.8 -1.8v-10.4a1.8 1.8 0 0 1 1.8 -1.8z M8 6h4M14 3V1.5',
    inv: 'M10 2.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.8l5-.7z'
  };
  /* atlas: 2 sütun x 9 satır tabela; son satırın solu oyuncunun logolu bayrağı (marka) */
  const TILES = ['kahve', 'bufe', 'video', 'atari', 'netkafe', 'gsm', 'inv', 'kiralik', 'satilik', 'liman', 'uni', 'stad', 'kontor', 'dondurma', 'simit', 'cay', 'marka'];
  const AROWS = 9, AH = AROWS * 128;
  function tileUV(key) { let i = TILES.indexOf(key); if (i < 0) i = TILES.indexOf('inv'); const col = i % 2, row = Math.floor(i / 2); return [col * 0.5 + 0.004, 1 - (row + 1) / AROWS + 0.006, col * 0.5 + 0.496, 1 - row / AROWS - 0.006]; }
  /* bayrak karesi: marka satırının solundaki 220x128'lik bölge (bayrağın en-boy oranı) */
  function brandUV() { const i = TILES.indexOf('marka'), row = Math.floor(i / 2); return [0.006, 1 - (row + 1) / AROWS + 0.006, 220 / 1024 - 0.004, 1 - row / AROWS - 0.006]; }
  let brandLogo = null, atlasCv = null;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function drawAtlas(cnv) {
    const c = cnv.getContext('2d'); c.clearRect(0, 0, 1024, AH);
    const fit = (txt, font, max, size) => { let s = size; c.font = font.replace('#', s); while (c.measureText(txt).width > max && s > 20) { s -= 2; c.font = font.replace('#', s); } return s; };
    TILES.forEach((key, i) => {
      const x = (i % 2) * 512, y = Math.floor(i / 2) * 128;
      if (key === 'marka') {
        const L = root.LIMAN && Array.isArray(root.LIMAN.logolar) ? root.LIMAN.logolar : [], lg = L.find(l => l.id === brandLogo) || L[0];
        c.save(); c.fillStyle = TOM; c.fillRect(x, y, 220, 128); c.lineWidth = 8; c.strokeStyle = INK; c.strokeRect(x + 4, y + 4, 212, 120);
        if (lg) { c.translate(x + 110 - 50, y + 64 - 50); c.scale(5, 5); c.lineWidth = 1.9; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = '#ffffff'; try { c.stroke(new Path2D(lg.yol)); } catch (e) { } }
        c.restore(); return;
      }
      let bg = '#2c3e4f', fg = '#ffffff', txt = key.toUpperCase(), icon = ICONS[key], sub = '';
      if (SECCOL[key]) { bg = SECCOL[key][0]; fg = key === 'video' ? '#ffd23f' : '#ffffff'; txt = SIGNTXT[key]; }
      if (key === 'inv') { bg = '#3d5a73'; txt = 'YENİ İŞ'; }
      if (key === 'kiralik') { bg = '#ffffff'; fg = '#c8301f'; txt = 'KİRALIK'; sub = 'SAHİBİNDEN'; icon = null; }
      if (key === 'satilik') { bg = '#ffd23f'; fg = '#b3261a'; txt = 'SATILIK'; sub = 'AÇIK ARTIRMADA'; icon = null; }
      if (key === 'liman') { bg = '#123d55'; fg = '#ffffff'; txt = 'LİMAN 1995'; icon = null; }
      if (key === 'uni') { bg = '#efe6d2'; fg = '#1d2b36'; txt = 'ÜNİVERSİTE'; icon = null; }
      if (key === 'stad') { bg = '#c94a3c'; fg = '#ffffff'; txt = 'ŞEHİR STADI'; icon = null; }
      if (key === 'kontor') { bg = '#ffd23f'; fg = '#1d2b36'; txt = 'KONTÖR'; icon = null; }
      if (key === 'dondurma') { bg = '#e94b7b'; fg = '#ffffff'; txt = 'DONDURMA'; icon = null; }
      if (key === 'simit') { bg = '#c8301f'; fg = '#ffffff'; txt = 'SİMİT'; icon = null; }
      if (key === 'cay') { bg = '#2f6b3f'; fg = '#ffffff'; txt = 'ÇAY BAHÇESİ'; icon = null; }
      c.save(); rr(c, x + 6, y + 6, 500, 116, 14); c.fillStyle = bg; c.fill(); c.lineWidth = 6; c.strokeStyle = '#1d2b36'; c.stroke();
      rr(c, x + 16, y + 16, 480, 96, 9); c.lineWidth = 3; c.strokeStyle = fg; c.globalAlpha = 0.55; c.stroke(); c.globalAlpha = 1;
      let tx = x + 256;
      if (icon) {
        c.save(); c.translate(x + 36, y + 24); c.scale(4, 4); c.lineWidth = 1.9; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = fg; c.stroke(new Path2D(icon)); c.restore();
        tx = x + 300;
      }
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      fit(txt, '#px Bungee, Rubik, sans-serif', icon ? 360 : 440, sub ? 52 : 64);
      c.fillText(txt, tx, y + (sub ? 56 : 66));
      if (sub) { c.font = '600 24px Rubik, sans-serif'; c.fillText(sub, tx, y + 96); }
      c.restore();
    });
  }
  function drawClock(cnv) {
    const c = cnv.getContext('2d'); c.clearRect(0, 0, 256, 256);
    c.beginPath(); c.arc(128, 128, 122, 0, Math.PI * 2); c.fillStyle = '#fbf6ea'; c.fill(); c.lineWidth = 10; c.strokeStyle = '#1d2b36'; c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.save(); c.translate(128, 128); c.rotate(a); c.fillStyle = '#1d2b36'; c.fillRect(-4, -108, 8, i % 3 ? 16 : 26); c.restore(); }
  }
  function poolCanvas() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
  }

  /* ---------- sabit şehir ---------- */
  function slotFrame(did, k) {
    const [cx, cz] = DPOS[did], [side, o] = SLOTS[k];
    if (side === 'S') return frame(cx + o, cz + IN, 0);
    if (side === 'E') return frame(cx + IN, cz + o, Math.PI / 2);
    if (side === 'W') return frame(cx - IN, cz + o, -Math.PI / 2);
    return frame(cx + o, cz - IN, Math.PI);
  }
  function windowsOn(B, WL, f, xs, y0, floors, FH, z, r, lit) {
    for (let fl = 0; fl < floors; fl++) {
      const y = y0 + fl * FH + 0.85;
      xs.forEach(x => {
        box(B, 2.3, 1.9, 0.22, x, y, z, '#3b5566', f);
        box(B, 2.7, 0.22, 0.4, x, y - 0.22, z + 0.05, '#efe9dc', f);
        if (lit && r() < 0.42) box(WL, 2.1, 1.7, 0.1, x, y + 0.1, z + 0.14, pick(r, ['#ffd98a', '#ffe7b0', '#ffc76b', '#fff1cf']), f);
      });
    }
  }
  function rooftop(B, O, f, top, w, d, r, did, roof, col) {
    if (roof === 'tile') { hip(B, w + 1.2, d + 1.2, 3.6, 0, top, -d / 2, pick(r, ['#c2603d', '#b5553a', '#cc6a44']), f, O); return; }
    if (roof === 'shed') { gable(B, w + 0.8, d + 0.8, 3.0, 0, top, -d / 2, pick(r, ['#8d969b', '#7f8a90', '#9aa3a8']), f, 0, O); return; }
    const pc = new T.Color(col).multiplyScalar(0.86).getStyle();
    box(B, w, 0.7, 0.4, 0, top, -0.2, pc, f); box(B, w, 0.7, 0.4, 0, top, -d + 0.2, pc, f);
    box(B, 0.4, 0.7, d, -w / 2 + 0.2, top, -d / 2, pc, f); box(B, 0.4, 0.7, d, w / 2 - 0.2, top, -d / 2, pc, f);
    box(B, w - 0.6, 0.05, d - 0.6, 0, top, -d / 2, '#c2baab', f);
    if (r() < 0.8) {
      const x = (r() - 0.5) * (w - 6), z = -d / 2 + (r() - 0.5) * (d - 6);
      box(B, 3.2, 0.12, 2.0, x, top + 1.4, z, '#2c4f7c', f, 0, null, -0.55);
      cyl(B, 0.55, 0.55, 3.2, x, top + 2.0, z - 1.1, '#e9eef0', f, 10, null, 0, Math.PI / 2);
      box(B, 0.15, 1.4, 0.15, x - 1.4, top, z + 0.6, '#5c656b', f); box(B, 0.15, 1.4, 0.15, x + 1.4, top, z + 0.6, '#5c656b', f);
    }
    if (r() < 0.55) cyl(B, 0.9, 0.9, 1.6, (r() - 0.5) * (w - 4), top + 0.05, -d / 2 + (r() - 0.5) * (d - 4), pick(r, ['#2b2f33', '#e9eef0', '#cfd5d8']), f, 10);
    if (r() < 0.5) { const x = (r() - 0.5) * (w - 3), z = -1.6 - r() * (d - 3.2); box(B, 0.12, 3.4, 0.12, x, top, z, '#5c656b', f); box(B, 2.2, 0.08, 0.08, x, top + 3.0, z, '#5c656b', f); box(B, 1.6, 0.08, 0.08, x, top + 2.5, z, '#5c656b', f); }
    if (r() < 0.35) { const x = (r() - 0.5) * (w - 3), z = -1.8 - r() * (d - 3.6); cyl(B, 0.06, 0.06, 0.8, x, top, z, '#5c656b', f, 5); box(B, 1.3, 1.3, 0.12, x, top + 0.9, z + 0.2, '#eef1f2', f, 0, null, -0.4); }
  }
  /* dükkân yerinin üst katları (sabit) */
  function slotBuilding(B, O, WL, did, k) {
    const st = STYLE[did], r = rng(did + ':slot:' + k), f = slotFrame(did, k);
    const GF = did === 'sanayi' ? 6.0 : 5.2, FH = 3.4;
    const upper = did === 'sanayi' ? Math.floor(r() * 2) : st.fl[0] + Math.floor(r() * (st.fl[1] - st.fl[0] + 1));
    const H = GF + upper * FH, col = pick(r, st.pal), w = 16, d = LDEPTH;
    box(B, w, H, d, 0, 0, -d / 2, col, f, 0, O);
    box(B, w + 0.3, 0.35, d + 0.3, 0, GF - 0.18, -d / 2, new T.Color(col).multiplyScalar(0.84).getStyle(), f);
    windowsOn(B, WL, f, [-5, 0, 5], GF, upper, FH, 0.02, r, true);
    windowsOn(B, WL, frame(f.x, f.z, f.ry + Math.PI), [-5, 0, 5], GF, upper, FH, d + 0.02, r, true);
    if (did !== 'sanayi') windowsOn(B, WL, f, [-4.5, 4.5], 0, 1, GF, -d - 0.02, r, false);
    if (st.pan) for (let fl = 0; fl < upper; fl++) [-5, 0, 5].forEach(x => { box(B, 0.7, 2.1, 0.14, x - 1.55, GF + fl * FH + 0.75, 0.1, '#5f7f5a', f); box(B, 0.7, 2.1, 0.14, x + 1.55, GF + fl * FH + 0.75, 0.1, '#5f7f5a', f); });
    if (st.trim) box(B, w + 0.2, 0.5, 0.3, 0, H - 0.5, 0.1, st.trim, f);
    for (let fl = 0; fl < upper; fl++) {
      if (r() < st.bal) {
        const y = GF + fl * FH;
        box(B, 13.5, 0.3, 1.7, 0, y, 0.85, '#d9d3c7', f);
        box(B, 13.5, 1.0, 0.12, 0, y + 0.3, 1.64, pick(r, ['#5c6b74', '#e9e4d8', '#8a5a3c']), f);
        if (st.laundry && r() < st.laundry) { box(B, 12, 0.05, 0.05, 0, y + 2.2, 1.4, '#e9e4d8', f); for (let i = 0; i < 4; i++) box(B, 0.9 + r() * 0.6, 0.9 + r() * 0.5, 0.05, -4.5 + i * 3 + r(), y + 1.2, 1.4, pick(r, SHIRTS), f); }
        if (r() < 0.3) box(B, 1.2, 0.7, 0.5, -6 + r() * 12, y + 0.3 + 1.1, 1.0, '#eef1f2', f);
      }
    }
    const roof = st.roof === 'tile' && r() < 0.35 ? 'flat' : st.roof;
    rooftop(B, O, f, H, w, d, r, did, roof, col);
    return { f, GF, H, col, upper, roof };
  }
  function cornerBuilding(B, O, WL, did, sx, sz) {
    const st = STYLE[did], r = rng(did + ':c:' + sx + sz), [cx, cz] = DPOS[did];
    const fl = (did === 'sanayi' ? 1 : st.fl[1]) + (r() < 0.5 ? 1 : 0), FH = 3.4, GF = 4.4, H = GF + fl * FH, col = pick(r, st.pal);
    const x = cx + 35 * sx, z = cz + 35 * sz;
    box(B, 13, H, 13, x, 0, z, col, null, 0, O);
    const fA = frame(x, z + 6.5 * sz, sz > 0 ? 0 : Math.PI), fB = frame(x + 6.5 * sx, z, sx > 0 ? Math.PI / 2 : -Math.PI / 2);
    windowsOn(B, WL, fA, [-3.5, 3.5], GF, fl, FH, 0.02, r, true); windowsOn(B, WL, fB, [-3.5, 3.5], GF, fl, FH, 0.02, r, true);
    windowsOn(B, WL, fA, [-3.5, 3.5], 0, 1, GF, 0.02, r, false); windowsOn(B, WL, fB, [-3.5, 3.5], 0, 1, GF, 0.02, r, false);
    const roof = st.roof === 'shed' ? 'flat' : st.roof;
    rooftop(B, O, frame(x, z + 6.5, 0), H, 13, 13, r, did, roof, col);
    (CORN[did] = CORN[did] || []).push({ x, z, sx, sz, fA, fB, GF, fl, FH, H, col, roof });
  }
  function tree(TR, B, x, z, r, kind, y0) {
    y0 = y0 || 0;
    if (kind === 'pine') { cyl(B, 0.35, 0.5, 2.4, x, y0, z, '#6b4f3a', null, 6); cone(B, 3.0, 5.2, x, y0 + 2.0, z, pick(r, ['#3f7a45', '#356b3c', '#4a8650']), null, 7); cone(B, 2.2, 4.0, x, y0 + 5.0, z, pick(r, ['#3f7a45', '#4a8650']), null, 7); return; }
    if (kind === 'palm') {
      cyl(B, 0.32, 0.5, 9, x, y0, z, '#9b7a55', null, 6);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + r(); box(B, 1.0, 0.16, 4.8, x + Math.sin(a) * 2.2, y0 + 8.2, z + Math.cos(a) * 2.2, i % 2 ? '#4f9a4f' : '#5aa856', null, a, null, 0.62); }
      return;
    }
    const s = 0.8 + r() * 0.5;
    cyl(B, 0.32 * s, 0.45 * s, 3.2 * s, x, y0, z, '#6b4f3a', null, 6);
    box(B, 0.18, 2.2 * s, 0.18, x + 0.6 * s, y0 + 2.4 * s, z, '#6b4f3a', null, 0, null, 0, -0.6);
    box(B, 0.18, 2.0 * s, 0.18, x - 0.5 * s, y0 + 2.5 * s, z + 0.3, '#6b4f3a', null, 0, null, 0.3, 0.6);
    const pos = [x, y0 + 4.6 * s, z, s, r()];
    TR.push(pos);
  }
  function lamp(B, LH, PL, x, z, ry) {
    cyl(B, 0.16, 0.22, 6.4, x, 0.3, z, '#34414b', null, 6);
    const dx = Math.sin(ry) * 1.1, dz = Math.cos(ry) * 1.1;
    box(B, 0.14, 0.14, 2.2, x + dx * 0.5, 6.5, z + dz * 0.5, '#34414b', null, ry);
    LH.push(paint(place(new T.BoxGeometry(0.9, 0.45, 1.3), x + dx, 6.35, z + dz, null, ry), '#ffffff'));
    let g = new T.PlaneGeometry(13, 13); g.rotateX(-Math.PI / 2); g.translate(x + dx * 1.4, 0.45, z + dz * 1.4); PL.push(strip(g, { uv: 1 }));
  }
  function person(B, x, y, z, col, ry, lying) {
    if (lying) { box(B, 0.9, 0.5, 2.6, x, y, z, col, null, ry); ball(B, 0.42, x + Math.sin(ry) * 1.6, y + 0.4, z + Math.cos(ry) * 1.6, '#e8b98f', null, 1, 1, 1, 1); return; }
    box(B, 0.62, 0.9, 0.4, x, y, z, '#34414b', null, ry); box(B, 0.8, 1.0, 0.48, x, y + 0.9, z, col, null, ry); ball(B, 0.42, x, y + 2.3, z, '#e8b98f', null, 1, 1, 1, 1);
  }

  function buildStatic() {
    const B = [], O = [], WL = [], TX = [], LH = [], PL = [], TR = [], LAMPROOM = [];
    const r0 = rng('liman-sehir');
    /* kara: üstte asfalt, yanlarda taş rıhtım */
    const land = (x0, x1, z0, z1, top) => { box(B, x1 - x0, 5.7, z1 - z0, (x0 + x1) / 2, -6, (z0 + z1) / 2, '#b3ab98'); box(B, x1 - x0, 0.3, z1 - z0, (x0 + x1) / 2, -0.3, (z0 + z1) / 2, top || '#5d6873'); };
    land(-172, 172, -262, 64); land(-66, 66, 64, 166); land(-210, -172, -50, 50, '#b9b4a8');
    box(B, 132, 1, 34, 0, -2.3, 181, '#ecd9a6', null, 0, null, 0.12);
    box(B, 132, 0.6, 10, 0, -0.55, 168, '#f1e0b2');
    /* çimen alanları */
    const grass = (x0, x1, z0, z1, c) => box(B, x1 - x0, 0.32, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2, c || '#9cc47a');
    grass(-172, -59, -262, -59); grass(59, 172, -262, -59); grass(-59, 59, -262, -163); grass(-172, -164, -45, 45, '#c9c3b5');
    grass(-172, -59, 59, 64, '#d9d2c3'); grass(59, 172, 59, 64, '#d9d2c3'); grass(164, 172, -45, 45, '#d9d2c3');
    grass(-66, -59, 64, 166, '#d9d2c3'); grass(59, 66, 64, 166, '#d9d2c3'); grass(-59, 59, 163, 166, '#e9dcb8');
    /* bloklar: kaldırım halkası ve iç avlu */
    ORDER.forEach(did => {
      const [cx, cz] = DPOS[did];
      box(B, 90, 0.34, 90, cx, 0, cz, '#d8d1c2');
      box(B, 90.6, 0.26, 0.5, cx, 0, cz + 45.1, '#bdb5a4'); box(B, 90.6, 0.26, 0.5, cx, 0, cz - 45.1, '#bdb5a4');
      box(B, 0.5, 0.26, 90.6, cx + 45.1, 0, cz, '#bdb5a4'); box(B, 0.5, 0.26, 90.6, cx - 45.1, 0, cz, '#bdb5a4');
      box(B, 84, 0.38, 84, cx, 0, cz, TOPS[did]);
      SL[did] = []; for (let k = 0; k < 12; k++) SL[did].push(slotBuilding(B, O, WL, did, k));
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => cornerBuilding(B, O, WL, did, sx, sz));
      [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([sx, sz]) => lamp(B, LH, PL, cx + 44 * sx, cz + 44 * sz, Math.atan2(sx, sz)));
      [-10, 10].forEach(o => { lamp(B, LH, PL, cx + o, cz + 44, 0); lamp(B, LH, PL, cx + 44, cz + o, Math.PI / 2); lamp(B, LH, PL, cx - 44, cz + o, -Math.PI / 2); lamp(B, LH, PL, cx + o, cz - 44, Math.PI); });
    });
    /* yol çizgileri ve yaya geçitleri */
    const dash = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 9), ry = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; box(B, 0.35, 0.05, 3.6, lerp(x0, x1, t), 0.01, lerp(z0, z1, t), '#e9e2c9', null, ry); } };
    [-52, 52].forEach(x => dash(x, -156, x, 156)); [-156, 156].forEach(x => dash(x, -52, x, 52));
    [-52, 52].forEach(z => dash(-163, z, 163, z)); dash(-52, -156, 52, -156); dash(-52, 156, 52, 156);
    const zebra = (x, z, alongX) => { for (let i = -3; i <= 3; i++) box(B, alongX ? 1.1 : 6, 0.05, alongX ? 6 : 1.1, x + (alongX ? i * 1.9 : 0), 0.02, z + (alongX ? 0 : i * 1.9), '#f1ece0'); };
    [[-52, 0], [52, 0], [0, -52], [0, 52], [-52, -U], [52, -U], [0, U + 52], [-U, 52], [U, 52], [-U, -52], [U, -52]].forEach(([x, z]) => zebra(x, z, Math.abs(x) === 52 && z !== 52 && z !== -52));
    /* çarşı: saat kulesi, simitçi */
    (function () {
      box(B, 26, 0.12, 26, 0, 0.38, 0, '#e8dfcc');
      box(B, 8.2, 2.2, 8.2, 0, 0.4, 0, '#c9bfae', null, 0, O);
      box(B, 5.6, 20, 5.6, 0, 2.6, 0, '#e0c7a0', null, 0, O);
      box(B, 6.6, 0.8, 6.6, 0, 22.6, 0, '#c9b089', null, 0, O);
      box(B, 6.2, 5.8, 6.2, 0, 23.4, 0, '#ead8b6', null, 0, O);
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach(a => { const f = frame(Math.sin(a) * 3.12, Math.cos(a) * 3.12, a); quad(TX, 4.6, 4.6, 0, 26.3, 0.02, f, 0, [0, 0, 1, 1]); clockFaces.push(f); });
      box(B, 7.0, 0.6, 7.0, 0, 29.2, 0, '#c9b089', null, 0, O);
      hip(B, 7.2, 7.2, 5.4, 0, 29.8, 0, '#b3553a', null, O);
      ball(B, 0.5, 0, 35.5, 0, '#e1b84a');
      for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; box(B, 3.4, 0.5, 0.9, Math.sin(a) * 9, 0.4, Math.cos(a) * 9, '#8a5a3c', null, a); }
      [[16, 16], [-16, 16], [16, -16], [-16, -16], [0, -20], [-20, 0]].forEach(([x, z]) => tree(TR, B, x, z, r0, 'round', 0.4));
      const sf = frame(11, 15, 0.4); box(B, 2.4, 1.0, 1.3, 0, 0.9, 0, '#c8301f', sf); box(B, 2.2, 0.9, 1.1, 0, 1.9, 0, '#e8f2f4', sf); cyl(B, 0.4, 0.4, 0.2, -0.8, 0.4, 0.7, '#2b2f33', sf, 8, null, Math.PI / 2); cyl(B, 0.4, 0.4, 0.2, 0.8, 0.4, 0.7, '#2b2f33', sf, 8, null, Math.PI / 2); quad(TX, 2.2, 0.55, 0, 3.15, 0.56, sf, 0, tileUV('simit'));
    })();
    /* kampüs: üniversite binası */
    (function () {
      const cz = -U, f = frame(0, cz - 6, 0);
      box(B, 36, 11, 13, 0, 0.4, -6.5, '#efe6d2', f, 0, O);
      gable(B, 14, 37.5, 3.6, 0, 11.4, -6.5, '#7f8a90', f, Math.PI / 2, O);
      [-14, -10, 10, 14].forEach(x => windowsOn(B, WL, f, [x], 0.4, 3, 3.5, 0.02, r0, true));
      for (let i = 0; i < 6; i++) cyl(B, 0.55, 0.62, 8.2, -7.5 + i * 3, 0.9, 3.4, '#f6f1e5', f, 10);
      box(B, 18, 0.5, 4.6, 0, 0.4, 2.3, '#e2d8c2', f); box(B, 19, 0.35, 6, 0, 0.4, 3.2, '#d8cdb5', f);
      box(B, 18.6, 1.2, 4.8, 0, 9.1, 3.3, '#efe6d2', f, 0, O);
      gable(B, 18.6, 4.8, 2.6, 0, 10.3, 3.3, '#efe6d2', f, 0, O);
      quad(TX, 9, 1.1, 0, 9.7, 5.75, f, 0, tileUV('uni'));
      box(B, 3.4, 4.2, 0.2, 0, 0.9, 0.05, '#5a4636', f);
      for (let i = 0; i < 4; i++) box(B, 10, 0.12, 1.6, 0, 0.38, 12 + i * 4, '#e7e1d2', f);
      [[-22, 14], [22, 14], [-20, -22], [20, -22], [-8, 22], [8, 22]].forEach(([x, z]) => tree(TR, B, x, cz + z, r0, 'round', 0.4));
    })();
    /* sanayi: fabrika, baca, konteynerler, kamyon */
    (function () {
      const cx = -U;
      box(B, 34, 9, 22, cx, 0.4, -6, '#9aa6ad', null, 0, O);
      for (let i = 0; i < 4; i++) { gable(B, 8.6, 22.6, 3.2, cx - 12.75 + i * 8.5, 9.4, -6, '#8b969c', null, 0, O); box(B, 8.0, 2.0, 0.2, cx - 12.75 + i * 8.5, 9.6, 5.1, '#4f6b7a'); }
      for (let i = 0; i < 6; i++) box(B, 3.4, 4.4, 0.2, cx - 14 + i * 5.6, 0.4, 5.05, i % 2 ? '#c96d2f' : '#d9d2c3');
      cyl(B, 1.9, 1.3, 32, cx + 10, 0.4, -14, '#a8563f', null, 12, O);
      cyl(B, 1.45, 1.45, 1.4, cx + 10, 28, -14, '#f1ece0', null, 12);
      const cc = ['#2f6fa3', '#d9682b', '#3f8f5a', '#b23a32', '#7a8288', '#e0b23c'];
      for (let i = 0; i < 6; i++) box(B, 12, 5, 5, cx - 10 + (i % 3) * 0.6, 0.4 + Math.floor(i / 3) * 5, 12 + (i % 3) * 5.4, cc[i], null, 0, O);
      const tf = frame(cx + 14, 16, Math.PI / 2); box(B, 3.6, 3.6, 3.4, 0, 0.9, 4, '#2f6fa3', tf, 0, O); box(B, 3.4, 4.2, 9, 0, 0.9, -3.2, '#e9e4d8', tf, 0, O); [-1.5, 1.5].forEach(x => [3.8, -1, -5.5].forEach(z => cyl(B, 0.7, 0.7, 0.5, x * 1.15, 0.75, z, '#22272b', tf, 10, null, 0, Math.PI / 2)));
    })();
    /* yeni mahalle: park, oyun alanı, çay bahçesi */
    (function () {
      const cx = U;
      box(B, 3, 0.3, 26, cx - 8, 0.38, 0, '#e7e1d2'); box(B, 26, 0.3, 3, cx, 0.38, 8, '#e7e1d2');
      box(B, 1.6, 3.2, 1.6, cx + 12, 0.4, -10, '#f2b632', null, 0, O); box(B, 1.6, 0.25, 6, cx + 12, 2.0, -6.4, '#f2b632', null, 0, null, 0.48);
      [[-1, 0], [1, 0]].forEach(([s]) => { box(B, 0.25, 4, 0.25, cx + 2 + s * 3.5, 0.4, -16, '#c8402f', null, 0, null, 0, 0.2 * s); box(B, 0.25, 4, 0.25, cx + 2 + s * 3.5, 0.4, -13, '#c8402f', null, 0, null, 0, 0.2 * s); });
      box(B, 7.4, 0.3, 0.3, cx + 2, 4.2, -14.5, '#c8402f'); box(B, 1.2, 0.18, 0.6, cx + 1, 1.3, -14.5, '#2f5d8a'); box(B, 1.2, 0.18, 0.6, cx + 3.2, 1.3, -14.5, '#2f5d8a');
      box(B, 7, 0.5, 7, cx - 16, 0.38, -16, '#efd9a1');
      const tf = frame(cx - 16, 16, 0); for (let i = 0; i < 4; i++) { const x = -5 + (i % 2) * 7, z = -3 + Math.floor(i / 2) * 6; cyl(B, 0.9, 0.9, 0.9, x, 0.4, z, '#f1ece0', tf, 10); box(B, 0.7, 0.7, 0.7, x + 1.3, 0.4, z, '#2f6b3f', tf); box(B, 0.7, 0.7, 0.7, x - 1.3, 0.4, z, '#2f6b3f', tf); }
      quad(TX, 6, 1.0, 0, 4.0, 6.5, tf, 0, tileUV('cay')); box(B, 0.3, 4.2, 0.3, -3, 0.4, 6.4, '#6b4f3a', tf); box(B, 0.3, 4.2, 0.3, 3, 0.4, 6.4, '#6b4f3a', tf);
      [[-20, 0], [20, 4], [0, 20], [-6, -22], [18, 20], [-22, 18], [10, -20]].forEach(([x, z]) => tree(TR, B, cx + x, z, r0, 'round', 0.4));
    })();
    /* sahil: palmiyeler, havuz, dondurmacı; kumsal */
    (function () {
      const cz = U;
      cyl(B, 5, 5, 0.9, 0, 0.4, cz, '#d9d2c3', null, 18, O); cyl(B, 4.3, 4.3, 0.2, 0, 1.15, cz, '#5fb3d6', null, 18); cyl(B, 0.6, 0.8, 2.4, 0, 1.2, cz, '#d9d2c3', null, 10);
      [[-18, -18], [18, -18], [-18, 18], [18, 18], [0, -22], [-24, 0], [24, 0]].forEach(([x, z]) => tree(TR, B, x, cz + z, r0, 'palm', 0.4));
      const kf = frame(12, cz + 6, -0.5); box(B, 3.6, 2.6, 3.0, 0, 0.4, 0, '#fdfbf6', kf, 0, O); box(B, 4.4, 0.3, 3.8, 0, 3.0, 0, '#e94b7b', kf); quad(TX, 3.2, 0.6, 0, 2.5, 1.52, kf, 0, tileUV('dondurma'));
      const lf = frame(36, 186, 0); [-1, 1].forEach(s => [-1, 1].forEach(t => box(B, 0.3, 5, 0.3, s * 1.4, -1.2, t * 1.4, '#a57a4f', lf))); box(B, 3.6, 0.3, 3.6, 0, 3.6, 0, '#c9a06a', lf); box(B, 3.0, 2.0, 3.0, 0, 3.9, 0, '#f1ece0', lf, 0, O); box(B, 3.6, 0.3, 3.6, 0, 5.9, 0, '#c8402f', lf);
      for (let i = 0; i < 12; i++) box(B, 1.6, 0.3, 3.6, -50 + i * 9, -0.25 + 0, 172 + (i % 2) * 3, '#ffffff', null, 0, null, 0.12);
      [-62, 62].forEach(x => { for (let z = 70; z < 162; z += 6) box(B, 0.2, 1.1, 0.2, x * 0.985, 0, z, '#e9eef0'); box(B, 0.12, 0.12, 92, x * 0.985, 1.0, 116, '#e9eef0'); });
    })();
    /* liman: rıhtım, vinçler, yük gemisi, tabela */
    (function () {
      for (let z = -44; z <= 44; z += 11) cyl(B, 0.5, 0.6, 0.9, -209, 0, z, '#2b2f33', null, 8);
      [-24, 18].forEach(z => {
        const f = frame(-196, z, 0), Y = '#f2b632';
        [-6, 6].forEach(x => [-3, 3].forEach(zz => box(B, 1.1, 22, 1.1, x, 0, zz, Y, f, 0, O)));
        box(B, 14, 1.4, 1.4, 0, 18, -3, Y, f, 0, O); box(B, 14, 1.4, 1.4, 0, 18, 3, Y, f, 0, O);
        box(B, 52, 1.6, 2.2, -22, 22, 0, Y, f, 0, O); box(B, 4, 3, 3.4, -10, 18.6, 0, '#e9e4d8', f, 0, O);
        box(B, 0.2, 9, 0.2, -30, 13, 0, '#2b2f33', f); box(B, 2.4, 1, 2, -30, 12, 0, '#4a5560', f);
      });
      const sh = frame(-236, 0, 0);
      box(B, 16, 6.5, 84, 0, -3.8, 0, '#2c3e50', sh, 0, O); box(B, 16.3, 1.6, 84.3, 0, -3.6, 0, '#b63a2b', sh);
      box(B, 11.3, 6.5, 11.3, 0, -3.8, -42, '#2c3e50', sh, Math.PI / 4, O);
      box(B, 13, 9, 12, 0, 2.7, 30, '#f1ece0', sh, 0, O); box(B, 15, 2.2, 6, 0, 11.7, 32, '#f1ece0', sh, 0, O); box(B, 15.2, 1.2, 0.3, 0, 12.2, 29, '#2b3f4f', sh);
      cyl(B, 1.6, 1.6, 6, 0, 11.7, 38, '#c8402f', sh, 10, O);
      const cc = ['#2f6fa3', '#d9682b', '#3f8f5a', '#b23a32', '#e0b23c', '#7a8288'];
      for (let i = 0; i < 18; i++) { const row = i % 3, colI = Math.floor(i / 3) % 3, lay = Math.floor(i / 9); box(B, 4.6, 2.6, 11.4, -5 + row * 5, 2.7 + lay * 2.6, -26 + colI * 12, cc[(i * 5) % 6], sh, 0, O); }
      const gf = frame(-171, 30, -Math.PI / 2); box(B, 0.8, 6, 0.8, -6, 0, 0, '#2c3e50', gf); box(B, 0.8, 6, 0.8, 6, 0, 0, '#2c3e50', gf); quad(TX, 12, 3, 0, 4.8, 0.45, gf, 0, tileUV('liman')); box(B, 12.6, 3.4, 0.4, 0, 3.1, 0.2, '#123d55', gf);
    })();
    /* dalgakıran ve deniz feneri */
    (function () {
      box(B, 46, 1.4, 5, -89, -1.6, 122, '#8a8f8f');
      const rr2 = rng('kaya'); for (let i = 0; i < 14; i++) ball(B, 1.6 + rr2() * 1.6, -68 - i * 3.3, -1.2, 122 + (rr2() - 0.5) * 6, '#7d8383', null, 1, 0.6, 1);
      ball(B, 7, -118, -1.6, 124, '#7d8383', null, 1, 0.55, 1, 1);
      const L = (y, h, r1, r2, c) => cyl(B, r2, r1, h, -118, y, 124, c, null, 14, O);
      L(1.6, 4.5, 2.9, 2.7, '#f6f3ea'); L(6.1, 4.5, 2.7, 2.5, '#c8402f'); L(10.6, 4.5, 2.5, 2.3, '#f6f3ea'); L(15.1, 4.5, 2.3, 2.1, '#c8402f');
      cyl(B, 3.3, 3.3, 0.5, -118, 19.6, 124, '#2c3e50', null, 14, O);
      LAMPROOM.push(paint(place(new T.CylinderGeometry(1.7, 1.7, 2.4, 12), -118, 21.3, 124), '#ffffff'));
      cone(B, 2.2, 2.0, -118, 22.5, 124, '#c8402f', null, 12, 0, O);
    })();
    /* marina */
    (function () {
      [92, 120, 146].forEach(z => box(B, 64, 0.5, 2.6, 98, -1.15, z, '#a57a4f'));
      box(B, 2.6, 0.5, 60, 68, -1.15, 120, '#a57a4f');
      const mr = rng('marina');
      for (let i = 0; i < 12; i++) {
        const z = [92, 120, 146][i % 3] + (i % 2 ? 4.6 : -4.6), x = 76 + Math.floor(i / 3) * 14 + mr() * 3, f = frame(x, z, Math.PI / 2 + (mr() - 0.5) * 0.1);
        box(B, 3.0, 1.6, 8.4, 0, -1.9, 0, '#f6f3ea', f, 0, O); box(B, 3.05, 0.4, 8.45, 0, -1.2, 0, pick(mr, ['#2f6fa3', '#c8402f', '#1d2b36']), f);
        box(B, 2.0, 1.0, 3.0, 0, -0.3, -0.8, '#f1ece0', f); cyl(B, 0.1, 0.12, 11, 0, -0.3, 0.6, '#d9d9d9', f, 5); box(B, 0.35, 6, 0.35, 0, 1.2, 1.4, '#e9e4d8', f);
      }
    })();
    /* kuzey tepeleri, TV vericisi, evler, stadyum */
    (function () {
      const hr = rng('tepeler');
      [[-120, -225, 46, 16, 30], [-40, -238, 54, 20, 30], [50, -230, 50, 15, 32], [130, -222, 40, 12, 28], [-150, -175, 30, 8, 22], [140, -180, 28, 7, 22]].forEach(([x, z, sx, sy, sz]) => ball(B, 1, x, 0, z, pick(hr, ['#8fbb6c', '#86b364', '#9ac476']), null, sx, sy, sz, 1));
      for (let i = 0; i < 46; i++) { const x = -165 + hr() * 330, z = -255 + hr() * 85; if (Math.abs(x + 40) < 6 && Math.abs(z + 238) < 6) continue; tree(TR, B, x, z, hr, 'pine', 0.3 + Math.max(0, 14 - Math.hypot((x + 40) / 3.4, (z + 238) / 2.2)) * 0.3); }
      const tx = -40, tz = -238, ty = 19;
      for (let i = 0; i < 8; i++) cyl(B, 1.4 - i * 0.12, 1.4 - (i + 1) * 0.12, 5, tx, ty + i * 5, tz, i % 2 ? '#c8402f' : '#f6f3ea', null, 8, O);
      cyl(B, 0.08, 0.08, 6, tx, ty + 40, tz, '#5c656b', null, 4);
      const houses = (x0, x1, z0, z1, n, seed) => { const r = rng(seed); for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), fl = 1 + Math.floor(r() * 2), f = frame(x, z, Math.floor(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.3), col = pick(r, ['#f2e2c4', '#ecc9c0', '#e9d8b4', '#f6f3ea', '#d9c7a3']); box(B, 8, fl * 3.2, 7, 0, 0.3, 0, col, f, 0, O); hip(B, 9.2, 8.2, 2.8, 0, 0.3 + fl * 3.2, 0, pick(r, ['#c2603d', '#b5553a']), f, O); box(B, 1.4, 2.4, 0.2, 1.8, 0.3, 3.55, '#6b4f3a', f); box(B, 1.6, 1.3, 0.2, -2, 1.5, 3.55, '#3b5566', f); if (r() < 0.5) tree(TR, B, x + 6 * (r() - 0.5) + 5, z + 5, r, 'round', 0.3); } };
      houses(-165, -70, -150, -72, 16, 'gecekondu');
      const sx = 112, sz = -112;
      box(B, 56, 0.2, 36, sx, 0.32, sz, '#4f9a4f');
      box(B, 0.5, 0.05, 34, sx, 0.53, sz, '#f1ece0'); box(B, 54, 0.05, 0.5, sx, 0.53, sz - 17.5, '#f1ece0'); box(B, 54, 0.05, 0.5, sx, 0.53, sz + 17.5, '#f1ece0'); box(B, 0.5, 0.05, 36, sx - 27, 0.53, sz, '#f1ece0'); box(B, 0.5, 0.05, 36, sx + 27, 0.53, sz, '#f1ece0');
      cyl(B, 4.5, 4.5, 0.06, sx, 0.52, sz, '#f1ece0', null, 20); cyl(B, 4.0, 4.0, 0.08, sx, 0.53, sz, '#4f9a4f', null, 20);
      for (let i = 0; i < 4; i++) { box(B, 56, 1.4, 2.2, sx, 0.3 + i * 1.4, sz - 20 - i * 2.2, i % 2 ? '#c94a3c' : '#d9d2c3', null, 0, i === 3 ? O : null); box(B, 56, 1.4, 2.2, sx, 0.3 + i * 1.4, sz + 20 + i * 2.2, i % 2 ? '#2f6fa3' : '#d9d2c3'); }
      box(B, 19, 3.6, 0.4, sx, 6.9, sz + 28.1, '#c94a3c', null, 0, O); quad(TX, 18, 3, sx, 8.7, sz + 28.4, null, 0, tileUV('stad'));
      [[-30, -24], [30, -24], [-30, 24], [30, 24]].forEach(([x, z]) => { box(B, 0.8, 22, 0.8, sx + x, 0.3, sz + z, '#5c656b', null, 0, O); LAMPROOM.push(paint(place(new T.BoxGeometry(4, 2.2, 0.6), sx + x, 23, sz + z, null, Math.atan2(-x, -z)), '#ffffff')); });
      for (let i = 0; i < 14; i++) tree(TR, B, 66 + hr() * 100, -158 + hr() * 20, hr, 'round', 0.3);
      for (let i = 0; i < 10; i++) tree(TR, B, -165 + hr() * 100, -66 - hr() * 8, hr, 'round', 0.3);
    })();
    /* sahil şeridi ağaçları ve banklar */
    for (let x = -150; x <= 150; x += 25) if (Math.abs(x) > 66) { tree(TR, B, x, 61.5, r0, 'palm', 0.3); box(B, 3.2, 0.5, 0.9, x + 9, 0.3, 61.5, '#8a5a3c'); }
    for (let z = -40; z <= 40; z += 20) tree(TR, B, 168, z, r0, 'palm', 0.3);

    const g = new T.Group();
    const add = m => { if (m) g.add(m); return m; };
    add(merged(B, MAT.vc, true, true));
    add(merged(O, MAT.ink, false, false));
    litWin = add(merged(WL, MAT.lit, false, false));
    lampMesh = add(merged(LH, MAT.lamp, false, false));
    poolMesh = add(merged(PL, MAT.pool, false, false)); if (poolMesh) poolMesh.renderOrder = 2;
    add(merged(TX.filter((x, i) => i >= 4), MAT.sign, true, false));
    add(merged(TX.slice(0, 4), MAT.clock, false, false));
    lampRoom = add(merged(LAMPROOM, MAT.lampRoom, false, false));
    /* ağaçlar: mevsime göre üç taç */
    const trunks = [];
    ['yaz', 'guz', 'kis'].forEach(season => {
      const L = [];
      TR.forEach(([x, y, z, s, k]) => {
        if (season === 'kis') { if (k < 0.3) ball(L, 2.0 * s, x, y + 0.3, z, '#7d8f5c', null, 1, 0.8, 1, 1); return; }
        const col = season === 'yaz' ? (k < 0.33 ? '#5f9e4f' : k < 0.66 ? '#6aa85a' : '#4f8f45') : (k < 0.33 ? '#d08a3a' : k < 0.66 ? '#c9a13f' : '#b8682f');
        ball(L, 2.6 * s, x, y, z, col, null, 1, 0.9, 1, 1); ball(L, 1.8 * s, x + 1.2 * s, y + 0.9 * s, z - 0.6 * s, col, null, 1, 0.9, 1, 1);
      });
      seasonTrees[season] = add(merged(L, MAT.vc, true, true));
    });
    return g;
  }

  /* ---------- dükkân vitrinleri (dükkân listesi değişince yeniden kurulur) ---------- */
  function buildShops(world) {
    const B = [], O = [], TX = [], LIT = {}, SH = {};
    const pj = world && M.player(world).job ? M.player(world).job.shopId : null;
    const bySlot = {}; ORDER.forEach(d => { bySlot[d] = world ? world.shops.filter(s => s.district === d).sort((a, b) => a.id - b.id) : []; });
    ORDER.forEach(did => {
      for (let k = 0; k < 12; k++) {
        const info = SL[did][k], f = info.f, GF = info.GF, sh = bySlot[did][k], r = rng(did + ':front:' + k);
        if (!sh) {
          if (r() < 0.55) {
            box(B, 2.2, 3.2, 0.3, 4.8, 0, 0.12, '#5a4636', f); box(B, 3.2, 0.25, 1.4, 4.8, 3.3, 0.7, '#d9d3c7', f);
            box(B, 3.4, 2.2, 0.22, -4.5, 1.2, 0.05, '#3b5566', f); box(B, 3.4, 0.2, 0.5, -4.5, 1.0, 0.2, '#efe9dc', f);
            for (let i = 0; i < 5; i++) box(B, 0.12, 2.2, 0.12, -6 + i * 0.75, 1.2, 0.2, '#5c656b', f);
          } else {
            box(B, 14.6, 3.3, 0.25, 0, 0, 0.3, '#9ea7ad', f); for (let i = 0; i < 9; i++) box(B, 14.6, 0.08, 0.08, 0, 0.3 + i * 0.36, 0.46, '#7f8a90', f);
            box(B, 14.8, 0.45, 0.6, 0, 3.3, 0.3, '#7f8a90', f); box(B, 15.2, 1.6, 0.35, 0, GF - 1.75, 0.2, info.col, f);
            quad(TX, 5.6, 1.4, 0, 1.75, 0.5, f, 0, tileUV('kiralik'));
          }
          continue;
        }
        const sec = M.SEC(world, sh.sector), sid = sec ? sec.id : 'inv', cc = SECCOL[sid] || [hashCol(sid), '#ffffff', '#2c3e4f', '#ffe9b8'];
        const mine = sh.firm === 'p', awn = mine ? TOM : cc[0];
        box(B, 15.4, GF - 0.25, 0.32, 0, 0, 0.16, cc[2], f, 0, O);
        box(B, 8.6, 2.5, 0.14, -2.8, 0.6, 0.4, '#35566a', f); box(B, 8.9, 0.3, 0.5, -2.8, 0.45, 0.45, '#efe9dc', f);
        box(B, 2.4, 3.0, 0.16, 4.7, 0, 0.4, '#4a3a2c', f); box(B, 1.5, 1.6, 0.18, 4.7, 1.2, 0.42, '#5d7e8f', f);
        (LIT[sid] = LIT[sid] || []).push(paint(place(new T.BoxGeometry(8.2, 2.2, 0.1), -2.8, 0.75 + 1.1, 0.5, f), cc[3]));
        box(B, 12.8, 1.7, 0.44, 0, GF - 1.95, 0.3, INK, f);
        quad(TX, 12.0, 1.5, 0, GF - 1.1, 0.53, f, 0, tileUV(SECCOL[sid] ? sid : 'inv'));
        for (let i = 0; i < 6; i++) box(B, 2.5, 0.2, 2.6, -6.25 + i * 2.5, 3.35, 1.3, i % 2 ? cc[1] : awn, f, 0, null, 0.38);
        box(B, 15.1, 0.5, 0.16, 0, 2.84, 2.48, awn, f);
        (SH[sid] = SH[sid] || []).push(paint(place(new T.BoxGeometry(14.6, 3.3, 0.25), 0, 1.65, 0.62, f), '#9ea7ad'));
        for (let i = 0; i < 9; i++) SH[sid].push(paint(place(new T.BoxGeometry(14.6, 0.08, 0.08), 0, 0.34 + i * 0.36, 0.78, f), '#7f8a90'));
        box(B, 14.8, 0.45, 0.7, 0, 3.3, 0.55, '#7f8a90', f);
        if (sid === 'kahve') { [-5.2, -1.6].forEach(x => { cyl(B, 0.7, 0.7, 0.12, x, 0.9, 2.0, '#f6f3ea', f, 10); cyl(B, 0.1, 0.1, 0.9, x, 0, 2.0, '#34414b', f, 5); box(B, 0.7, 0.9, 0.7, x - 1.1, 0, 2.0, '#8a5a3c', f); box(B, 0.7, 0.9, 0.7, x + 1.1, 0, 2.0, '#8a5a3c', f); }); }
        if (sid === 'bufe') { box(B, 1.7, 1.5, 0.5, -6.2, 0, 1.0, '#5c656b', f); for (let i = 0; i < 3; i++) box(B, 1.5, 0.12, 0.45, -6.2, 0.45 + i * 0.4, 1.3, pick(r, ['#f1ece0', '#e9c46a', '#c8402f']), f, 0, null, -0.3); box(B, 1.3, 1.9, 1.0, -3.6, 0, 1.1, '#f6f3ea', f); box(B, 1.32, 0.35, 1.02, -3.6, 1.6, 1.1, '#c8402f', f); }
        if (sid === 'video') { [-5.6, -2.8, 0].forEach((x, i) => box(B, 2.0, 1.9, 0.1, x, 0.9, 0.5, ['#ffd23f', '#c8402f', '#2f6fa3'][i], f)); box(B, 1.6, 2.2, 0.15, -6.0, 0, 1.6, '#f6f3ea', f, 0, null, -0.2); box(B, 1.4, 1.5, 0.05, -6.0, 0.5, 1.72, '#e94b7b', f, 0, null, -0.2); }
        if (sid === 'atari') { [-5.6, -2.8, 0].forEach((x, i) => box(B, 2.0, 1.9, 0.1, x, 0.9, 0.5, ['#ff5fb3', '#7df9ff', '#ffd23f'][i], f)); box(B, 1.6, 3.0, 1.2, -6.4, 0, 1.4, '#7b2fa0', f, 0, O); box(B, 1.2, 0.9, 0.1, -6.4, 1.7, 2.02, '#7df9ff', f); }
        if (sid === 'netkafe') { const dx = 4, dz = -6; cyl(B, 0.08, 0.08, 1.2, dx, info.H, dz, '#5c656b', f, 5); cyl(B, 1.7, 0.25, 0.5, dx, info.H + 1.4, dz, '#eef1f2', f, 12, null, -0.9); [-5.6, -2.8, 0].forEach(x => box(B, 1.8, 1.2, 0.1, x, 1.3, 0.5, '#1d2b36', f)); }
        if (sid === 'gsm') { box(B, 0.25, 7, 0.25, 4.5, info.H, -6, '#5c656b', f); box(B, 2.4, 0.12, 0.12, 4.5, info.H + 6.2, -6, '#5c656b', f); box(B, 1.6, 2.2, 0.6, -6.1, 0, 1.2, '#ffd23f', f, 0, O); quad(TX, 1.5, 0.5, -6.1, 1.85, 1.52, f, 0, tileUV('kontor')); }
        if (mine) {
          box(B, 0.16, 4.2, 0.16, 6.4, info.H, -2.2, '#34414b', f); box(B, 2.6, 1.5, 0.08, 7.75, info.H + 2.5, -2.2, TOM, f, 0, O);
          quad(TX, 2.5, 1.42, 7.75, info.H + 3.25, -2.15, f, 0, brandUV()); quad(TX, 2.5, 1.42, 7.75, info.H + 3.25, -2.25, f, Math.PI, brandUV());
        }
        if (sh.frozen) quad(TX, 6, 1.6, -2.8, 2.1, 0.62, f, 0, tileUV('satilik'));
        if (sh.id === pj) box(B, 0.01, 0.01, 0.01, 0, 0, 0, SUN, f);
      }
    });
    const g = new T.Group();
    const add = m => { if (m) g.add(m); return m; };
    add(merged(B, MAT.vc, true, true)); add(merged(O, MAT.ink, false, false)); add(merged(TX, MAT.sign, false, false));
    shutters = {}; litGlass = {};
    Object.keys(SH).forEach(sid => { shutters[sid] = add(merged(SH[sid], MAT.vc, true, true)); });
    Object.keys(LIT).forEach(sid => { litGlass[sid] = add(merged(LIT[sid], MAT.glass, false, false)); });
    return g;
  }
  function hashCol(s) { const h = hash(s); return 'hsl(' + (h % 360) + ',45%,42%)'; }

  /* ---------- hayat: yayalar, arabalar, tekneler, martılar ---------- */
  function ringPoint(did, s) {
    const [cx, cz] = DPOS[did], L = RING * 2, p = ((s % (4 * L)) + 4 * L) % (4 * L), side = Math.floor(p / L), t = p - side * L;
    if (side === 0) return [cx - RING + t, cz - RING];
    if (side === 1) return [cx + RING, cz - RING + t];
    if (side === 2) return [cx + RING - t, cz + RING];
    return [cx - RING, cz + RING - t];
  }
  function ringParam(did, x, z) {
    const [cx, cz] = DPOS[did], L = RING * 2, dx = x - cx, dz = z - cz;
    if (Math.abs(dz + RING) < 0.5) return dx + RING;
    if (Math.abs(dx - RING) < 0.5) return L + dz + RING;
    if (Math.abs(dz - RING) < 0.5) return 2 * L + RING - dx;
    return 3 * L + RING - dz;
  }
  function doorOf(sh) {
    const list = W.shops.filter(s => s.district === sh.district).sort((a, b) => a.id - b.id), k = list.indexOf(sh);
    if (k < 0 || k >= 12) return null;
    const f = SL[sh.district][k].f, door = f.w(4.7, 0.36, 0.9), ring = f.w(4.7, 0.36, RING - IN);
    return { door, ring, s: ringParam(sh.district, ring.x, ring.z), k };
  }
  function spawnWalker(sh, ambient, didOpt) {
    let slot = walkers.find(w => !w.on); if (!slot) return;
    const did = sh ? sh.district : (didOpt || pick(Math.random, ORDER));
    let path;
    if (sh) {
      const d = doorOf(sh); if (!d) return;
      const s0 = d.s + (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 34), L = RING * 2;
      path = [ringPoint(did, s0)];
      if (d.s > s0) { for (let c = Math.floor(s0 / L) * L + L; c < d.s; c += L) path.push(ringPoint(did, c)); }
      else { for (let c = Math.ceil(s0 / L) * L - L; c > d.s; c -= L) path.push(ringPoint(did, c)); }
      path.push([d.ring.x, d.ring.z], [d.door.x, d.door.z]);
    } else {
      const s0 = Math.random() * RING * 8, len = 30 + Math.random() * 60, s1 = s0 + len;
      path = [ringPoint(did, s0)]; for (let c = Math.ceil(s0 / (RING * 2)) * RING * 2; c < s1; c += RING * 2) path.push(ringPoint(did, c)); path.push(ringPoint(did, s1));
    }
    const lane = (Math.random() - 0.5) * 1.4;
    Object.assign(slot, { on: true, path, seg: 0, t: 0, speed: 3.4 + Math.random() * 1.4, col: Math.floor(Math.random() * SHIRTS.length), lane, ph: Math.random() * 6, fade: 0, enter: !!sh });
    torsoIM.setColorAt(walkers.indexOf(slot), COL(SHIRTS[slot.col]));
    torsoIM.instanceColor.needsUpdate = true;
  }
  let M4 = null, Q = null, V3 = null, S3 = null, EUL = null;
  function updateWalkers(dt) {
    const zero = M4.makeScale(0, 0, 0);
    walkers.forEach((w, i) => {
      if (!w.on) { torsoIM.setMatrixAt(i, zero); restIM.setMatrixAt(i, zero); return; }
      let a = w.path[w.seg], b = w.path[w.seg + 1];
      if (!b) { w.on = false; torsoIM.setMatrixAt(i, zero); restIM.setMatrixAt(i, zero); return; }
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01;
      w.t += w.speed * dt / L;
      while (w.t >= 1 && w.path[w.seg + 2]) { w.t -= 1; w.seg++; a = w.path[w.seg]; b = w.path[w.seg + 1]; }
      if (w.t >= 1) { w.on = false; torsoIM.setMatrixAt(i, zero); restIM.setMatrixAt(i, zero); return; }
      const x = lerp(a[0], b[0], w.t), z = lerp(a[1], b[1], w.t), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
      const lastSeg = w.seg === w.path.length - 2, last = w.enter && lastSeg;
      const sc = last ? Math.max(0.05, 1 - w.t * 0.9) : lastSeg ? Math.max(0.05, Math.min(1, (1 - w.t) * 4, (w.fade += dt * 3))) : Math.min(1, (w.fade += dt * 3));
      const nx = Math.cos(yaw) * w.lane, nz = -Math.sin(yaw) * w.lane;
      w.ph += dt * w.speed * 2.6;
      EUL.set(0, yaw, Math.sin(w.ph) * 0.06); Q.setFromEuler(EUL);
      V3.set(x + (last ? 0 : nx), 0.36 + Math.abs(Math.sin(w.ph)) * 0.1, z + (last ? 0 : nz)); S3.set(sc * 1.2, sc * 1.2, sc * 1.2);
      M4.compose(V3, Q, S3); torsoIM.setMatrixAt(i, M4); restIM.setMatrixAt(i, M4);
    });
    torsoIM.instanceMatrix.needsUpdate = true; restIM.instanceMatrix.needsUpdate = true;
  }
  function carPath(did, s) { const [cx, cz] = DPOS[did], L = LOOP * 2, p = ((s % (4 * L)) + 4 * L) % (4 * L), side = Math.floor(p / L), t = p - side * L;
    if (side === 0) return [cx - LOOP + t, cz - LOOP, Math.PI / 2];
    if (side === 1) return [cx + LOOP, cz - LOOP + t, 0];
    if (side === 2) return [cx + LOOP - t, cz + LOOP, -Math.PI / 2];
    return [cx - LOOP, cz + LOOP - t, Math.PI]; }
  function updateCars(dt, info) {
    const traffic = info.hour < 6 ? 0.15 : info.hour < 7.5 ? 0.5 : info.hour < 20 ? 1 : info.hour < 23 ? 0.6 : 0.3;
    const zero = M4.makeScale(0, 0, 0);
    cars.forEach((c, i) => {
      const want = c.rank < traffic * cars.length;
      c.vis = lerp(c.vis, want ? 1 : 0, Math.min(1, dt * 1.5));
      c.s += c.speed * dt;
      const [x, z, yaw] = carPath(c.did, c.s), [x2, z2] = carPath(c.did, c.s + 4), y2 = Math.atan2(x2 - x, z2 - z);
      if (c.vis < 0.03) { carIM.setMatrixAt(i, zero); lightIM.setMatrixAt(i, zero); return; }
      EUL.set(0, y2, 0); Q.setFromEuler(EUL); V3.set(x, 0.3, z); S3.set(c.vis, c.vis, c.vis);
      M4.compose(V3, Q, S3); carIM.setMatrixAt(i, M4); lightIM.setMatrixAt(i, info.night > 0.2 ? M4 : zero);
    });
    carIM.instanceMatrix.needsUpdate = true; lightIM.instanceMatrix.needsUpdate = true;
  }
  function buildLife() {
    const g = new T.Group();
    /* yayalar: gövde (renkli) + bacak ve baş */
    const tg = new T.BoxGeometry(0.8, 1.0, 0.5); tg.translate(0, 1.4, 0);
    const legs = paint(place(new T.BoxGeometry(0.66, 0.9, 0.42), 0, 0.45, 0), '#34414b'), head = paint(flatN(place(new T.IcosahedronGeometry(0.42, 1), 0, 2.28, 0)), '#e8b98f');
    torsoIM = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ roughness: 0.8 }), WMAX);
    restIM = new T.InstancedMesh(MERGE([legs, head], false), MAT.vc, WMAX);
    torsoIM.setColorAt(0, COL('#ffffff'));
    [torsoIM, restIM].forEach(m => { m.frustumCulled = false; m.castShadow = false; g.add(m); });
    walkers = []; for (let i = 0; i < WMAX; i++) walkers.push({ on: false });
    /* arabalar: 90'ların kutu sedanları, taksi ve dolmuş */
    const body = paint(place(new T.BoxGeometry(3.0, 1.3, 6.6), 0, 1.15, 0), '#ffffff');
    const cab = paint(place(new T.BoxGeometry(2.7, 1.15, 3.4), 0, 2.35, -0.4), '#ffffff');
    const glass = paint(place(new T.BoxGeometry(2.76, 0.8, 3.0), 0, 2.4, -0.4), '#3b5566');
    const wheels = [];
    [-1.35, 1.35].forEach(x => [-2.1, 2.1].forEach(z => wheels.push(paint(place(new T.CylinderGeometry(0.55, 0.55, 0.5, 10), x, 0.55, z, null, 0, 0, Math.PI / 2), '#1c2126'))));
    const carGeo = MERGE([body, cab, glass].concat(wheels), false);
    const lights = MERGE([paint(place(new T.BoxGeometry(2.4, 0.35, 0.12), 0, 1.25, 3.33), '#fff6d8'), paint(place(new T.BoxGeometry(2.4, 0.35, 0.12), 0, 1.25, -3.33), '#ff3b2e')], false);
    const N = lowTier ? 14 : 22;
    carIM = new T.InstancedMesh(carGeo, MAT.vc, N); lightIM = new T.InstancedMesh(lights, MAT.headlight, N);
    carIM.castShadow = true; carIM.frustumCulled = false; lightIM.frustumCulled = false;
    cars = [];
    for (let i = 0; i < N; i++) { const did = ORDER[i % 5]; cars.push({ did, s: (i * 61.3) % (LOOP * 8), speed: 10 + (i % 4) * 1.6, rank: (i * 7) % N, vis: 0 }); carIM.setColorAt(i, COL(i % 6 === 2 ? '#f2c230' : CARCOL[i % CARCOL.length])); }
    g.add(carIM); g.add(lightIM);
    /* balıkçı tekneleri ve vapur */
    const boat = (hull, cabinC) => { const L = []; box(L, 3.4, 1.8, 9, 0, -0.6, 0, hull); box(L, 3.45, 0.45, 9.05, 0, 0.6, 0, '#2f6fa3'); box(L, 2.6, 2.0, 3.2, 0, 1.2, -1.2, cabinC); box(L, 2.8, 0.25, 3.4, 0, 3.2, -1.2, '#c8402f'); cyl(L, 0.1, 0.1, 4.5, 0, 1.2, 2.2, '#5c656b', null, 5); return new T.Mesh(MERGE(L, false), MAT.vc); };
    boats = [];
    [[-120, 160, 0.4], [-160, 95, 2.2], [130, 200, -0.8], [-30, 240, 1.4]].forEach(([x, z, ry], i) => { const m = boat('#f6f3ea', i % 2 ? '#e9c46a' : '#f1ece0'); m.castShadow = true; m.position.set(x, -1.2, z); m.rotation.y = ry; g.add(m); boats.push({ m, x, z, ry, ph: i * 1.7, r: 6 + i * 2 }); });
    const F = []; box(F, 7, 2.6, 30, 0, -1.2, 0, '#f6f3ea'); box(F, 7.1, 0.9, 30.1, 0, -1.2, 0, '#1d2b36'); box(F, 6, 2.4, 20, 0, 1.4, 0, '#f6f3ea'); box(F, 6.1, 0.6, 20.1, 0, 2.5, 0, '#3b5566'); box(F, 5.4, 2.0, 14, 0, 3.8, 0, '#f6f3ea'); cyl(F, 0.9, 1.1, 3.6, 0, 5.8, 0, '#1d2b36', null, 10); cyl(F, 0.95, 0.95, 0.6, 0, 8.4, 0, '#f2b632', null, 10);
    ferry = new T.Mesh(MERGE(F, false), MAT.vc); ferry.castShadow = true; g.add(ferry);
    /* martılar */
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.6, -1.6, 0.5, -0.2, 0, 0, -0.4, 0, 0, 0.6, 0, 0, -0.4, 1.6, 0.5, -0.2], 3)); gg.computeVertexNormals();
    gulls = new T.InstancedMesh(gg, new T.MeshBasicMaterial({ color: '#f7f7f2', side: T.DoubleSide }), 12); gulls.frustumCulled = false;
    gullData = []; for (let i = 0; i < 12; i++) gullData.push({ cx: i < 6 ? -200 : (i < 9 ? 0 : -110), cz: i < 6 ? 0 : (i < 9 ? 180 : 120), r: 14 + (i % 3) * 9, y: 26 + (i % 4) * 6, ph: i * 1.3, sp: 0.25 + (i % 3) * 0.06 });
    g.add(gulls);
    /* deniz feneri ışığı */
    beamPivot = new T.Group(); beamPivot.position.set(-118, 21.3, 124);
    const bg = new T.ConeGeometry(9, 150, 16, 1, true); bg.translate(0, -75, 0); bg.rotateZ(Math.PI / 2);
    beam = new T.Mesh(bg, new T.MeshBasicMaterial({ color: '#fff2c0', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
    beamPivot.add(beam); g.add(beamPivot);
    /* saat kulesi akrep ve yelkovanı */
    const hand = (len, wid) => { const h = new T.BoxGeometry(wid, len, 0.12); h.translate(0, len / 2 - 0.2, 0); return h; };
    hourIM = new T.InstancedMesh(hand(1.4, 0.32), new T.MeshBasicMaterial({ color: INK }), 4); minIM = new T.InstancedMesh(hand(2.0, 0.22), new T.MeshBasicMaterial({ color: INK }), 4);
    g.add(hourIM); g.add(minIM);
    /* kumsal şemsiyeleri ve güneşlenenler (yaz) */
    const UB = [], PB = [], ur = rng('plaj');
    for (let i = 0; i < 16; i++) { const x = -52 + i * 7 + ur() * 2, z = 175 + (i % 2) * 6; cyl(UB, 0.08, 0.08, 3.2, x, -0.6, z, '#e9e4d8', null, 5); cone(UB, 2.4, 1.0, x, 2.4, z, i % 3 === 0 ? '#c8402f' : i % 3 === 1 ? '#2f6fa3' : '#f2b632', null, 8); box(UB, 1.6, 0.06, 3.2, x + 1.6, -0.3, z + 1.6, pick(ur, ['#ffffff', '#e94b7b', '#4caf7a']), null, 0.3, null, 0.12); if (ur() < 0.7) person(PB, x + 1.6, -0.15, z + 1.6, pick(ur, SHIRTS), 0.3, true); if (ur() < 0.35) person(PB, x - 2, -0.8, z + 3, pick(ur, SHIRTS), ur() * 6); }
    for (let i = 0; i < 6; i++) { const x = -40 + i * 15 + ur() * 4; ball(PB, 0.45, x, -1.5, 199 + ur() * 6, '#e8b98f', null, 1, 1, 1, 1); }
    umbrellas = new T.Mesh(MERGE(UB, false), MAT.vc); umbrellas.castShadow = true; g.add(umbrellas);
    beachPeople = new T.Mesh(MERGE(PB, false), MAT.vc); g.add(beachPeople);
    return g;
  }

  /* ---------- su ---------- */
  function buildWater() {
    const g = new T.Group();
    let geo = new T.PlaneGeometry(1300, 1300, 120, 120); geo.rotateX(-Math.PI / 2);
    waterMat = new T.MeshStandardMaterial({ color: '#2b8cb3', roughness: 0.38, metalness: 0.02, flatShading: true });
    waterMat.onBeforeCompile = sh => {
      sh.uniforms.uTime = waterTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wpw = modelMatrix * vec4(position, 1.0);\n float kw = smoothstep(620.0, 260.0, length(wpw.xz));\n transformed.y += kw * (sin(wpw.x * 0.047 + uTime * 0.9) * 0.5 + sin(wpw.z * 0.061 - uTime * 1.13) * 0.42 + sin((wpw.x + wpw.z) * 0.12 + uTime * 1.9) * 0.2);');
    };
    const water = new T.Mesh(geo, waterMat); water.position.y = -1.7; water.receiveShadow = true; g.add(water);
    const far = new T.Mesh(new T.RingGeometry(640, 4200, 48, 1).rotateX(-Math.PI / 2), waterMat); far.position.y = -1.7; g.add(far);
    return g;
  }

  /* ---------- kurulum ---------- */
  function mount(container, o) {
    if (mounted) return true;
    T = root.THREE; MERGE = root.THREE_MERGE;
    M4 = new T.Matrix4(); Q = new T.Quaternion(); V3 = new T.Vector3(); S3 = new T.Vector3(); EUL = new T.Euler(0, 0, 0, 'YXZ');
    host = container; opts = o || {};
    lowTier = (root.matchMedia && root.matchMedia('(pointer: coarse)').matches) || (navigator.hardwareConcurrency || 8) <= 4;
    WMAX = lowTier ? 90 : 150;
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, lowTier ? 1.6 : 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping || T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
    cv = renderer.domElement; cv.className = 'c3d-canvas'; cv.setAttribute('aria-label', 'Liman şehri, 3D görünüm. Sürükle: kaydır, sağ tık ya da iki parmak: döndür, tekerlek ya da iki parmak: yakınlaş.');
    host.appendChild(cv);
    ov = document.createElement('div'); ov.className = 'c3d-ov'; host.appendChild(ov);
    ctl = document.createElement('div'); ctl.className = 'c3d-ctl';
    ctl.innerHTML = '<button type="button" data-c="rl" aria-label="Sola döndür">⟲</button><button type="button" data-c="rr" aria-label="Sağa döndür">⟳</button><button type="button" data-c="zi" aria-label="Yakınlaş">+</button><button type="button" data-c="zo" aria-label="Uzaklaş">−</button><button type="button" data-c="home" aria-label="Bütün şehri göster">⌂</button><button type="button" data-c="2d" class="v2d" aria-label="Klasik haritaya geç">2D</button>';
    host.appendChild(ctl);
    ctl.addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (!b) return; const c = b.dataset.c;
      if (c === 'rl') goal.th += Math.PI / 4; if (c === 'rr') goal.th -= Math.PI / 4; if (c === 'zi') goal.dist = clamp(goal.dist * 0.75, minD(), 820); if (c === 'zo') goal.dist = clamp(goal.dist / 0.75, minD(), 820);
      if (c === 'home') Object.assign(goal, HOME, { th: goal.th - ((goal.th - HOME.th) % (Math.PI * 2)) }); if (c === '2d' && opts.onView) opts.onView('2d'); });

    scene = new T.Scene();
    camera = new T.PerspectiveCamera(30, 1, 5, 6000);
    hemi = new T.HemisphereLight('#cfe6ff', '#7a6a55', 1.1); scene.add(hemi);
    sun = new T.DirectionalLight('#fff2df', 2.6); sun.castShadow = true;
    sun.shadow.mapSize.set(lowTier ? 1024 : 2048, lowTier ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.5;
    sun.shadow.camera.near = 10; sun.shadow.camera.far = 1200;
    scene.add(sun); scene.add(sun.target);
    moon = new T.DirectionalLight('#8fa6e8', 0); moon.position.set(-160, 300, 180); moon.target = sun.target; scene.add(moon);
    scene.fog = new T.Fog('#9fd2ea', 700, 2000);

    const atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = AH; atlasCv = atlas; drawAtlas(atlas);
    TEX.atlas = new T.CanvasTexture(atlas); TEX.atlas.colorSpace = T.SRGBColorSpace; TEX.atlas.anisotropy = 4;
    const clockC = document.createElement('canvas'); clockC.width = clockC.height = 256; drawClock(clockC);
    TEX.clock = new T.CanvasTexture(clockC); TEX.clock.colorSpace = T.SRGBColorSpace;
    TEX.pool = new T.CanvasTexture(poolCanvas());
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('64px Bungee'), document.fonts.load('600 24px Rubik')]).then(() => { drawAtlas(atlas); TEX.atlas.needsUpdate = true; }).catch(() => { });
    MAT.vc = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
    MAT.ink = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
    MAT.lit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    MAT.glass = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    MAT.lamp = new T.MeshBasicMaterial({ color: '#e4e7e9', toneMapped: false });
    MAT.lampRoom = new T.MeshBasicMaterial({ color: '#cfe3ea', toneMapped: false });
    MAT.headlight = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    MAT.pool = new T.MeshBasicMaterial({ map: TEX.pool, color: '#ffcf73', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
    MAT.sign = new T.MeshStandardMaterial({ map: TEX.atlas, roughness: 0.6, emissive: '#ffffff', emissiveMap: TEX.atlas, emissiveIntensity: 0, alphaTest: 0.5 });
    MAT.clock = new T.MeshStandardMaterial({ map: TEX.clock, roughness: 0.5, emissive: '#fff4d8', emissiveMap: TEX.clock, emissiveIntensity: 0, alphaTest: 0.5 });
    MAT.frame = new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
    MAT.tut = new T.MeshBasicMaterial({ color: SUN, toneMapped: false, transparent: true, opacity: 1 });

    const t0 = performance.now();
    scene.add(buildWater());
    staticGroup = buildStatic(); scene.add(staticGroup);
    lifeGroup = buildLife(); scene.add(lifeGroup);
    buildMs = Math.round(performance.now() - t0);
    /* seçili semt çerçevesi */
    const frameGeo = () => { const L = []; box(L, 93, 0.5, 1.1, 0, 0, 46.2, '#ffffff'); box(L, 93, 0.5, 1.1, 0, 0, -46.2, '#ffffff'); box(L, 1.1, 0.5, 93, 46.2, 0, 0, '#ffffff'); box(L, 1.1, 0.5, 93, -46.2, 0, 0, '#ffffff'); return MERGE(L, false); };
    selFrame = new T.Mesh(frameGeo(), MAT.frame); selFrame.position.y = 0.3; selFrame.visible = false; scene.add(selFrame);
    tutFrame = new T.Mesh(frameGeo(), MAT.tut); tutFrame.position.y = 0.45; tutFrame.scale.set(1.04, 2.4, 1.04); tutFrame.visible = false; tutFrame.renderOrder = 3; scene.add(tutFrame);
    hitBoxes = ORDER.map(did => { const m = new T.Mesh(new T.BoxGeometry(96, 34, 96), MAT.frame); m.position.set(DPOS[did][0], 17, DPOS[did][1]); m.visible = false; m.userData.d = did; scene.add(m); return m; });
    /* etiketler */
    ORDER.forEach(did => { const b = document.createElement('button'); b.type = 'button'; b.className = 'plate lbl3d'; b.dataset.d = did; b.innerHTML = '<b></b><span></span>'; b.addEventListener('click', () => { if (opts.onSelect) opts.onSelect(did); }); ov.appendChild(b); labels[did] = b; });
    star = document.createElement('div'); star.className = 'c3d-star'; star.hidden = true; star.setAttribute('aria-hidden', 'true'); star.innerHTML = '<svg viewBox="-8 -8 16 16" width="22" height="22"><circle r="7" fill="#ffc83d" stroke="#1d2b36" stroke-width="1.3"/><path d="M0 -4.2l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill="#1d2b36"/></svg>'; ov.appendChild(star);
    bindInput();
    new ResizeObserver(resize).observe(host); resize();
    mounted = true;
    if (root.LimanDetay) {
      try {
        DET = root.LimanDetay;
        DET.init({ T, MERGE, scene, camera, renderer, cam, goal, MAT, SL, CORN, DPOS, SHIRTS, INK, lowTier, box, cyl, cone, ball, paint, place, strip, flatN, frame, merged,
          walkers: () => walkers, torsoIM: () => torsoIM, restIM: () => restIM, world: () => W });
        /* katman boşta kurulur ki yakınlaşınca takılma olmasın; zayıf cihazda yalnız yakınlaşınca kurulur */
        const pre = () => { try { if (DET && !failed) DET.prebuild(); } catch (e) { console.warn('Ultra detay kurulamadı:', e); DET = null; } };
        if (!lowTier) setTimeout(() => { if (root.requestIdleCallback) root.requestIdleCallback(pre, { timeout: 4000 }); else pre(); }, 5000);
      } catch (e) { console.warn('Ultra detay kapandı:', e); DET = null; }
    }
    raf = requestAnimationFrame(loop);
    return true;
  }
  function resize() {
    if (!renderer || !host) return;
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const fitDist = w / h < 1 ? 620 + (1 - w / h) * 380 : 600 - Math.min(80, (w / h - 1) * 90);
    HOME.dist = clamp(fitDist, 300, 820);
    if (!resize.done && w > 50) { resize.done = true; Object.assign(goal, HOME); Object.assign(cam, HOME); }
  }

  /* ---------- kamera ve giriş ---------- */
  /* Çarşı'da (ultra detay denemesi) daha da yakınlaşılabilir */
  const minD = () => DET && DET.near(goal) ? DET.minDist : 110;
  const ptrs = new Map(); let gesture = null, downAt = null, plane0 = null, raycaster = null;
  function groundAt(cx, cy, y) {
    const r = cv.getBoundingClientRect(), nx = ((cx - r.left) / r.width) * 2 - 1, ny = -((cy - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera({ x: nx, y: ny }, camera);
    plane0.constant = -(y || 0);
    const out = new T.Vector3(); return raycaster.ray.intersectPlane(plane0, out) ? out : null;
  }
  function districtAt(cx, cy) {
    const r = cv.getBoundingClientRect(); raycaster.setFromCamera({ x: ((cx - r.left) / r.width) * 2 - 1, y: -((cy - r.top) / r.height) * 2 + 1 }, camera);
    const hit = raycaster.intersectObjects(hitBoxes, false)[0]; return hit ? hit.object.userData.d : null;
  }
  function bindInput() {
    raycaster = new T.Raycaster(); plane0 = new T.Plane(new T.Vector3(0, 1, 0), 0);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) { downAt = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }; gesture = (e.button === 2 || e.shiftKey || e.ctrlKey) ? 'rot' : 'pan'; const d = districtAt(e.clientX, e.clientY); if (d) cv.dataset.d = d; else delete cv.dataset.d; }
      else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; gesture = { d0: Math.hypot(a.x - b.x, a.y - b.y), a0: Math.atan2(b.y - a.y, b.x - a.x), dist0: goal.dist, th0: goal.th, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }; if (downAt) downAt.moved = 99; }
      cv.classList.add('drag');
    });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return;
      const prev = ptrs.get(e.pointerId), cur = { x: e.clientX, y: e.clientY }; ptrs.set(e.pointerId, cur);
      if (downAt) downAt.moved = Math.max(downAt.moved, Math.hypot(cur.x - downAt.x, cur.y - downAt.y));
      if (gesture === 'pan' && ptrs.size === 1) {
        const p0 = groundAt(prev.x, prev.y), p1 = groundAt(cur.x, cur.y);
        if (p0 && p1) { goal.tx = clamp(goal.tx + p0.x - p1.x, -230, 230); goal.tz = clamp(goal.tz + p0.z - p1.z, -260, 260); cam.tx = goal.tx; cam.tz = goal.tz; }
      } else if (gesture === 'rot' && ptrs.size === 1) {
        goal.th -= (cur.x - prev.x) * 0.006; goal.ph = clamp(goal.ph + (cur.y - prev.y) * 0.004, 0.42, 1.25);
      } else if (gesture && typeof gesture === 'object' && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        goal.dist = clamp(gesture.dist0 * gesture.d0 / Math.max(10, d), minD(), 820); goal.th = gesture.th0 - (an - gesture.a0);
        const p0 = groundAt(gesture.mid.x, gesture.mid.y), p1 = groundAt(mid.x, mid.y);
        if (p0 && p1) { goal.tx = clamp(goal.tx + p0.x - p1.x, -230, 230); goal.tz = clamp(goal.tz + p0.z - p1.z, -260, 260); }
        gesture.mid = mid;
      }
    });
    const up = e => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      if (ptrs.size === 0) {
        cv.classList.remove('drag');
        if (downAt && downAt.moved < 7 && performance.now() - downAt.t < 650 && gesture !== 'rot') { const d = districtAt(e.clientX, e.clientY); if (d && opts.onSelect) opts.onSelect(d); }
        gesture = null; downAt = null;
      } else if (ptrs.size === 1) gesture = 'pan';
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      const k = Math.exp(clamp(e.deltaY, -120, 120) * 0.0016), p = groundAt(e.clientX, e.clientY);
      /* imleç Çarşı'nın üstündeyse yakın sınır açılır */
      const nd = clamp(goal.dist * k, p && DET && DET.near({ tx: p.x, tz: p.z }) ? DET.minDist : minD(), 820);
      if (p && nd < goal.dist) { const f = 1 - nd / goal.dist; goal.tx = clamp(goal.tx + (p.x - goal.tx) * f, -230, 230); goal.tz = clamp(goal.tz + (p.z - goal.tz) * f, -260, 260); }
      goal.dist = nd;
    }, { passive: false });
  }
  function applyCamera(dt) {
    /* Çarşı'dan uzaklaşınca yakın sınır normale döner: kamera yumuşakça geri çekilir */
    const md = minD(); if (goal.dist < md && !gesture) goal.dist += (md - goal.dist) * Math.min(1, dt * 2.5);
    const k = 1 - Math.exp(-dt * 8);
    ['tx', 'tz', 'dist', 'th', 'ph'].forEach(key => { cam[key] += (goal[key] - cam[key]) * k; });
    /* çok yakında kamera sokak hizasına doğru eğilir (ultra detay) */
    const ph = lerp(cam.ph, Math.min(cam.ph, 0.4), smooth(115, 34, cam.dist)), cp = Math.cos(ph), ly = smooth(115, 34, cam.dist) * 1.6;
    let px = cam.tx + cam.dist * cp * Math.sin(cam.th), py = cam.dist * Math.sin(ph), pz = cam.tz + cam.dist * cp * Math.cos(cam.th);
    /* yakında kamera binanın içine girmesin: hedeften kameraya giden çizgi bir binaya çarparsa kamera binanın önüne gelir */
    if (cam.dist < 160) { const t = camHit(cam.tx, ly, cam.tz, px, py, pz); if (t < 1) { const k = Math.max(0.12, t - 0.03); px = cam.tx + (px - cam.tx) * k; py = ly + (py - ly) * k; pz = cam.tz + (pz - cam.tz) * k; } }
    camera.position.set(px, py, pz);
    camera.lookAt(cam.tx, ly, cam.tz);
  }

  /* binaların kutuları (kamera çarpışması için): dükkân yerleri, köşe binaları, saat kulesi */
  let camBoxes = null;
  function buildCamBoxes() {
    camBoxes = [{ x0: -2.9, x1: 2.9, z0: -2.9, z1: 2.9, y1: 36 }];
    Object.keys(SL).forEach(did => SL[did].forEach(s => {
      const ps = [[-8, -14], [8, -14], [-8, 0], [8, 0]].map(([lx, lz]) => s.f.w(lx, 0, lz));
      camBoxes.push({ x0: Math.min(...ps.map(p => p.x)) - 0.3, x1: Math.max(...ps.map(p => p.x)) + 0.3, z0: Math.min(...ps.map(p => p.z)) - 0.3, z1: Math.max(...ps.map(p => p.z)) + 0.3, y1: s.H + (s.roof === 'tile' || s.roof === 'shed' ? 3.8 : 1.2) });
    }));
    Object.keys(CORN).forEach(did => CORN[did].forEach(c => camBoxes.push({ x0: c.x - 6.8, x1: c.x + 6.8, z0: c.z - 6.8, z1: c.z + 6.8, y1: c.H + (c.roof === 'tile' ? 3.8 : 1.2) })));
  }
  function camHit(ax, ay, az, bx, by, bz) {
    if (!camBoxes) buildCamBoxes();
    let best = 1;
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    for (const b of camBoxes) {
      let t0 = 0, t1 = 1;
      const ax3 = [[ax, dx, b.x0, b.x1], [ay, dy, -1, b.y1], [az, dz, b.z0, b.z1]];
      let ok = true;
      for (const [o, d, lo, hi] of ax3) {
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; }
        let u0 = (lo - o) / d, u1 = (hi - o) / d; if (u0 > u1) { const q = u0; u0 = u1; u1 = q; }
        t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 > 0.001 && t0 < best) best = t0;
    }
    return best;
  }

  /* ---------- zaman, ışık ---------- */
  /* 0.4.2: gece okunur olsun. Gölge veren ışık geceleri ay olur (mavi, yüksekten), ortam ışığı mavi kalır ama karartmaz;
     gündüz sıcak ve parlak, gece serin ve mavi: fark renkten anlaşılır, karanlıktan değil. */
  const C_NIGHT = '#1d3563', C_DAY = '#9fd2ea', C_TW = '#ee9a6a';
  const MOON_DIR = (() => { const v = { x: -0.42, y: 0.78, z: 0.46 }, l = Math.hypot(v.x, v.y, v.z); return { x: v.x / l, y: v.y / l, z: v.z / l }; })();
  let skyCol = null, tmpA = null, tmpB = null;
  let forcedH = null;
  function currentH() {
    if (forcedH != null) return forcedH;
    if (timeFixed) return 24 * 120 + 10.5;
    return timeH + Math.min(1.5, (performance.now() - timeAt) / 1000 / Math.max(0.01, secPerHour));
  }
  function applyTime(H, dt) {
    const info = sunInfo(H);
    if (timeFixed) { info.night = 0; info.day = 1; info.tw = 0; info.el = 0.75; info.dir = { x: 0.45, y: 0.72, z: 0.53 }; info.month = W ? M.clock(Math.min(W.t, M.config().WEEKS - 1) * 168 + 10).m : 4; info.hour = 10.5; }
    if (!skyCol) { skyCol = new T.Color(); tmpA = new T.Color(); tmpB = new T.Color(); }
    tmpA.set(C_NIGHT).lerp(tmpB.set(C_DAY), info.day); skyCol.copy(tmpA).lerp(tmpB.set(C_TW), info.tw * 0.75);
    scene.background = skyCol; scene.fog.color.copy(skyCol);
    scene.fog.near = cam.dist * 1.1 + 120; scene.fog.far = cam.dist * 3.2 + 500;
    const deg = info.el * 180 / Math.PI, sunUp = smooth(-2, 5, deg), mw = smooth(1, -5, deg);
    /* ışığın yönü güneşten aya döner; güneş batarken ışık zaten zayıf olduğu için geçiş göze batmaz */
    const sd = info.dir, dx = lerp(sd.x, MOON_DIR.x, mw), dy = lerp(sd.y, MOON_DIR.y, mw), dz = lerp(sd.z, MOON_DIR.z, mw), dl = Math.hypot(dx, dy, dz) || 1;
    sun.intensity = 3.0 * sunUp + 1.15 * info.night;
    sun.color.set('#fff3e0').lerp(tmpB.set('#ff9c5a'), clamp(1 - info.el / 0.3, 0, 1) * 0.95 * (1 - mw)).lerp(tmpB.set('#b9c9ff'), mw);
    sun.position.set(cam.tx + dx / dl * 420, dy / dl * 420, cam.tz + dz / dl * 420); sun.target.position.set(cam.tx, 0, cam.tz); sun.target.updateMatrixWorld();
    const S = clamp(cam.dist * 0.62, cam.dist < 110 ? 48 : 120, 340), sc = sun.shadow.camera;
    if (Math.abs(sc.right - S) > Math.max(3, S * 0.06)) { sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.updateProjectionMatrix(); }
    hemi.intensity = lerp(0.82, 0.98, info.day) + info.tw * 0.18;
    hemi.color.set('#6b84c6').lerp(tmpB.set('#d4e8ff'), info.day).lerp(tmpB.set('#ffb48a'), info.tw * 0.45); hemi.groundColor.set('#2c3550').lerp(tmpB.set('#8a7458'), info.day);
    /* gölgede kalan yüzler kapkara olmasın: karşı yönden zayıf, serin bir dolgu ışığı */
    moon.intensity = 0.35 * info.night; moon.position.set(cam.tx - MOON_DIR.x * 300, 200, cam.tz - MOON_DIR.z * 300);
    waterMat.color.set('#1a4a78').lerp(tmpB.set('#2b8cb3'), info.day).lerp(tmpB.set('#c9826a'), info.tw * 0.25);
    const n = info.night;
    if (litWin) { litWin.visible = n > 0.04; MAT.lit.color.setScalar(clamp(n * 1.25, 0, 1)); }
    MAT.lamp.color.set('#e4e7e9').lerp(tmpB.set('#ffe39a'), n); MAT.pool.opacity = 0.85 * n; MAT.headlight.color.setScalar(1);
    MAT.lampRoom.color.set('#cfe3ea').lerp(tmpB.set('#fff1b0'), n);
    MAT.sign.emissiveIntensity = 0.95 * n; MAT.clock.emissiveIntensity = 0.9 * n;
    if (beam) { beam.material.opacity = 0.085 * n; beamPivot.visible = n > 0.05; beamPivot.rotation.y += dt * 0.9; }
    MAT.glass.color.setScalar(clamp(n * 1.3, 0, 1));
    /* kepenk ve vitrin ışıkları */
    const secOpen = sid => { if (timeFixed) return true; const sec = M.SEC(W, sid); return sec ? M.isOpen(sec, H) : true; };
    Object.keys(shutters).forEach(sid => { const open = secOpen(sid); if (shutters[sid]) shutters[sid].visible = !open; if (litGlass[sid]) litGlass[sid].visible = open && n > 0.04; });
    /* mevsim */
    if (info.month !== curMonth) {
      curMonth = info.month;
      const season = info.month >= 3 && info.month <= 8 ? 'yaz' : info.month >= 9 && info.month <= 10 ? 'guz' : 'kis';
      Object.keys(seasonTrees).forEach(k => { if (seasonTrees[k]) seasonTrees[k].visible = k === season; });
    }
    const beach = info.month >= 5 && info.month <= 8 && info.hour > 8 && info.hour < 19.5;
    if (umbrellas) umbrellas.visible = beach; if (beachPeople) beachPeople.visible = beach;
    /* saat kulesi */
    const hh = info.hour, ah = ((hh % 12) / 12) * Math.PI * 2, am = ((hh % 1)) * Math.PI * 2;
    clockFaces.forEach((f, i) => {
      const p = f.w(0, 26.3, 0.12);
      [[hourIM, ah], [minIM, am]].forEach(([im, a]) => { EUL.set(0, f.ry, -a, 'YXZ'); Q.setFromEuler(EUL); S3.set(1, 1, 1); M4.compose(p, Q, S3); im.setMatrixAt(i, M4); im.instanceMatrix.needsUpdate = true; });
    });
    EUL.order = 'YXZ';
    return info;
  }

  /* ---------- ana döngü ---------- */
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (paused || failed || document.hidden || !W) { lastTs = ts; return; }
    if (lowTier && ts - lastRender < 30) return;
    const dt = Math.min(0.1, lastTs ? (ts - lastTs) / 1000 : 0.016); lastTs = ts; lastRender = ts;
    try {
      applyCamera(dt);
      const H = currentH(), info = applyTime(H, dt);
      waterTime.value += dt;
      spawnTick(dt, info);
      updateWalkers(dt);
      if (DET) { try { DET.update(dt, info, H); } catch (e) { console.warn('Ultra detay kapandı:', e); try { DET.off(); } catch (x) { } DET = null; } }
      updateCars(dt, info);
      boats.forEach(b => { b.m.position.y = -1.2 + Math.sin(waterTime.value * 1.3 + b.ph) * 0.25; b.m.rotation.z = Math.sin(waterTime.value * 1.1 + b.ph) * 0.05; b.m.rotation.x = Math.sin(waterTime.value * 0.8 + b.ph) * 0.03; });
      const fz = ((waterTime.value * 7) % 1300) - 700; ferry.position.set(-318, -0.6 + Math.sin(waterTime.value) * 0.15, fz); ferry.visible = !timeFixed ? info.hour > 6 && info.hour < 23.5 : true;
      gullData.forEach((g, i) => { const a = waterTime.value * g.sp + g.ph; EUL.set(0, -a, 0); Q.setFromEuler(EUL); V3.set(g.cx + Math.cos(a) * g.r, g.y + Math.sin(a * 2.3) * 2, g.cz + Math.sin(a) * g.r); const fl = 0.55 + Math.sin(waterTime.value * 9 + i) * 0.5; S3.set(1.4, 1.4 * fl, 1.4); M4.compose(V3, Q, S3); gulls.setMatrixAt(i, M4); });
      gulls.instanceMatrix.needsUpdate = true; gulls.visible = info.night < 0.6;
      overlays();
      renderer.render(scene, camera);
      watchPerf(dt);
    } catch (e) { fail(e); }
  }
  function spawnTick(dt, info) {
    if (!W) return;
    const fixed = timeFixed;
    W.shops.forEach(sh => {
      const per = fixed ? (sh.lw ? sh.lw.sold / 100 : 0) : (sh.hSold || 0);
      if (per <= 0) return;
      const rate = per / 2.6 / Math.max(0.05, fixed ? 112.5 : secPerHour);
      if (Math.random() < Math.min(0.9, rate * dt)) spawnWalker(sh, false);
    });
    if (!fixed && info.night < 0.5 && Math.random() < dt * 0.6) spawnWalker(null, true);
  }
  function watchPerf(dt) {
    fpsAcc += dt; fpsN++;
    if (fpsN >= 180) {
      const avg = fpsAcc / fpsN; fpsAcc = 0; fpsN = 0;
      if (avg > 0.05 && degraded < 2) {
        degraded++;
        if (degraded === 1) renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() * 0.7));
        else { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
        resize();
      }
    }
  }
  let PV = null;
  function screenOf(x, y, z) {
    if (!PV) PV = new T.Vector3();
    PV.set(x, y, z).project(camera);
    if (PV.z > 1 || PV.z < -1) return null;
    return [(PV.x + 1) / 2 * cv.clientWidth, (1 - PV.y) / 2 * cv.clientHeight];
  }
  function overlays() {
    const dx = Math.sin(cam.th), dz = Math.cos(cam.th);
    let tutD = null;
    ORDER.forEach(did => {
      const b = labels[did], [cx, cz] = DPOS[did], p = screenOf(cx + dx * 50, 1.5, cz + dz * 50);
      if (!p) { b.style.visibility = 'hidden'; return; }
      b.style.visibility = ''; b.style.transform = 'translate(' + (p[0] - (b._w || 120) / 2).toFixed(1) + 'px,' + (p[1] - 13).toFixed(1) + 'px)';
      if (b.classList.contains('tut-hl')) tutD = did;
    });
    if (tutD) { tutFrame.visible = true; tutFrame.position.x = DPOS[tutD][0]; tutFrame.position.z = DPOS[tutD][1]; MAT.tut.opacity = 0.55 + Math.sin(performance.now() / 160) * 0.45; } else tutFrame.visible = false;
    const pj = W && M.player(W).job ? W.shops.find(s => s.id === M.player(W).job.shopId) : null, d = pj && doorOf(pj);
    if (d) { const f = SL[pj.district][d.k].f, q = f.w(0, SL[pj.district][d.k].GF + 1.2, 1.2), p = screenOf(q.x, q.y, q.z); star.hidden = !p; if (p) star.style.transform = 'translate(' + (p[0] - 11) + 'px,' + (p[1] - 30) + 'px)'; } else star.hidden = true;
    if (bubbleEl && bubbleEl._sh) { const bd = doorOf(bubbleEl._sh); if (bd) { const f = SL[bubbleEl._sh.district][bd.k], q = f.f.w(0, f.H + 3, 0), p = screenOf(q.x, q.y, q.z); if (p) bubbleEl.style.transform = 'translate(' + (p[0] - bubbleEl.offsetWidth / 2).toFixed(1) + 'px,' + (p[1] - bubbleEl.offsetHeight - 6).toFixed(1) + 'px)'; else bubbleEl.style.visibility = 'hidden'; } }
  }

  /* ---------- API ---------- */
  function draw(world, state) {
    if (!mounted || failed) return;
    try {
      W = world; ST = state || {};
      const lg = world ? M.player(world).logo || '' : '';
      if (lg !== brandLogo && atlasCv) { brandLogo = lg; drawAtlas(atlasCv); TEX.atlas.needsUpdate = true; }
      if (ST.secPerHour) secPerHour = ST.secPerHour;
      if (ST.fixedDay) { timeFixed = true; } else if (ST.H != null && timeFixed) { timeFixed = false; timeH = ST.H; timeAt = performance.now(); }
      const pj = world && M.player(world).job ? M.player(world).job.shopId : '';
      const sig = world ? world.shops.map(s => s.id + s.district + s.sector + (s.firm === 'p' ? 'P' : '') + (s.frozen ? 'F' : '')).join('|') + '#' + pj : '';
      if (sig !== shopSig) { shopSig = sig; if (shopGroup) { scene.remove(shopGroup); shopGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } shopGroup = buildShops(world); scene.add(shopGroup); walkers.forEach(w => { w.on = false; }); }
      ORDER.forEach(did => {
        const b = labels[did], D = M.config().DIST[did]; if (!D) return;
        const list = world ? world.shops.filter(s => s.district === did) : [], mine = list.filter(s => s.firm === 'p').length;
        b.querySelector('b').textContent = D.name; b.querySelector('span').textContent = list.length + ' dükkân' + (mine ? ', ' + mine + ' senin' : '');
        b.classList.toggle('on', did === ST.sel); b.classList.toggle('mine', mine > 0);
        b.setAttribute('aria-label', D.name + ' semtini seç'); b._w = b.offsetWidth;
      });
      if (ST.sel && DPOS[ST.sel]) { selFrame.visible = true; selFrame.position.x = DPOS[ST.sel][0]; selFrame.position.z = DPOS[ST.sel][1]; } else selFrame.visible = false;
      const bsig = ST.bubble && !ST.preview ? ST.bubble.id + ':' + (ST.bubble.thought || '') : '';
      if (bsig && bsig !== bubbleSig) { bubbleSig = bsig; showBubble(ST.bubble); }
    } catch (e) { fail(e); }
  }
  function showBubble(sh) {
    if (bubbleEl) bubbleEl.remove();
    const el = document.createElement('div'); el.className = 'c3d-bub';
    el.textContent = sh.thought || (sh.firm === 'p' ? 'Yeni açılmış, bir bakalım!' : '...');
    el._sh = sh; ov.appendChild(el); bubbleEl = el;
    setTimeout(() => { if (bubbleEl === el) { el.remove(); bubbleEl = null; } }, 3200);
  }
  function pulse(world, weekly) {
    if (!mounted || failed || !world) return;
    try {
      W = world;
      world.shops.forEach(sh => {
        if (sh.firm !== 'p') return;
        const v = weekly ? (sh.lw ? sh.lw.profit : 0) : sh.hProfit;
        if (!v || Math.abs(v) < 0.5) return;
        const d = doorOf(sh); if (!d) return;
        const info = SL[sh.district][d.k], q = info.f.w(0, info.H + 1, 0), p = screenOf(q.x, q.y, q.z); if (!p) return;
        const el = document.createElement('div'); el.className = 'c3d-coin ' + (v > 0 ? 'up' : 'down');
        el.textContent = (v > 0 ? '+' : '−') + M.fmt(Math.abs(v)) + ' ₺';
        el.style.left = p[0].toFixed(0) + 'px'; el.style.top = p[1].toFixed(0) + 'px';
        ov.appendChild(el); setTimeout(() => el.remove(), 2300);
      });
    } catch (e) { fail(e); }
  }
  function setTime(H, fixedDay) {
    if (forcedH != null) return;
    if (fixedDay) { timeFixed = true; return; }
    timeFixed = false; timeH = H; timeAt = performance.now();
  }
  function pause(flag) { paused = !!flag; if (!flag) lastTs = 0; }
  function fail(e) {
    if (failed) return; failed = true;
    try { console.error('3D şehir hatası:', e); } catch (x) { }
    if (opts.onFail) opts.onFail(e);
  }
  /* test ve ekran görüntüsü için küçük kapı: kamerayı ve saati ayarla */
  const _dbg = { setCam: c => { Object.assign(goal, c); Object.assign(cam, c); }, forceH: H => { forcedH = H; timeFixed = false; }, walk: (n, did) => { for (let i = 0; i < n; i++) spawnWalker(null, true, did); } };
  root.LimanSehir3D = { _dbg, supported, mount, draw, pulse, setTime, nightOf, pause, mounted: () => mounted, failed: () => failed, PLATES: DPOS, stats: () => renderer ? { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, pr: renderer.getPixelRatio(), degraded, buildMs, det: DET ? DET.stats() : null } : null };
})(typeof window !== 'undefined' ? window : globalThis);
