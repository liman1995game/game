// Kod haritası: her JS dosyasındaki üst düzey tanımları satır numarasıyla yazar.
// Claude bir işe başlarken bütün dosyayı okumak yerine buradan yerini bulur, yalnız o aralığı okur.
//   node arac/harita.js            bütün dosyalar
//   node arac/harita.js altin gold  adında ya da dosya yolunda bu sözcüklerden biri geçenler
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="(oyun\/[^"?]+)/g)].map(m => m[1]).filter(f => !f.includes('three.min'));
const want = process.argv.slice(2).map(s => s.toLowerCase());
const hit = s => !want.length || want.some(w => s.toLowerCase().includes(w));
files.forEach(f => {
  const src = fs.readFileSync(path.join(root, f), 'utf8'), lines = src.split('\n');
  const defs = [];
  lines.forEach((l, i) => {
    const m = l.match(/^  (?:async\s+)?function\s+([\w$]+)/) || l.match(/^  (?:const|let|var)\s+([\w$]+)\s*=/);
    if (m && !/^(LM|U)$/.test(m[1])) defs.push(m[1] + ':' + (i + 1));
  });
  const shown = hit(f) ? defs : defs.filter(d => hit(d.split(':')[0]));
  if (!shown.length) return;
  console.log(f + ' (' + (src.length / 1024).toFixed(1) + ' KB, ' + lines.length + ' satır)\n  ' + shown.join(' '));
});
