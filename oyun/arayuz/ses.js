/* Arayüz · sesler (arayuz/ses.js)
   WebAudio ile üretilen modem, kasa, uyarı sesleri.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { settings } = U;
  let audio = null;
  Object.assign(U, { ac, tone, sweep, noise, modem, buzz, kaching });

  /* ---------- ses ---------- */
  function ac() { if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; } } return audio; }

  function tone(a, f, t, d, type, v) { const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.setValueAtTime(v, t + d - 0.02); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.02); }

  function sweep(a, f0, f1, t, d, v) { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d); }

  function noise(a, t, d, v) { const b = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (i % 400 < 200 ? 1 : 0.4); const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + d); s.connect(g).connect(a.destination); s.start(t); }

  function modem() {
    const a = ac(); if (!a || !settings.sound) return; if (a.resume) a.resume();
    const t0 = a.currentTime + 0.05;
    [[697, 1209], [770, 1336], [852, 1477], [697, 1336], [941, 1336], [770, 1209], [852, 1209]].forEach((p, i) => p.forEach(f => tone(a, f, t0 + i * 0.1, 0.07, 'sine', 0.035)));
    const t1 = t0 + 0.85; tone(a, 2100, t1, 0.3, 'sine', 0.03); sweep(a, 1200, 2400, t1 + 0.32, 0.35, 0.03); noise(a, t1 + 0.7, 0.55, 0.025); sweep(a, 980, 1650, t1 + 0.75, 0.4, 0.02);
  }

  function buzz() { const a = ac(); if (!a || !settings.sound || a.state !== 'running') return; const t = a.currentTime + 0.02; tone(a, 150, t, 0.12, 'square', 0.03); tone(a, 150, t + 0.18, 0.12, 'square', 0.03); }

  function kaching() { const a = ac(); if (!a || !settings.sound || a.state !== 'running') return; const t = a.currentTime + 0.02; tone(a, 1318, t, 0.08, 'triangle', 0.035); tone(a, 1760, t + 0.09, 0.16, 'triangle', 0.035); }
})();
