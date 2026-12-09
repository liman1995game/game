// Sürüm çıkar: oyun/surum.js, index.html ve takvim.html'deki bütün ?v= değerleri, SURUMLER.md başlığı.
//   node arac/surum.js 0.4.2 "Kısa başlık" "Madde 1" "Madde 2" ...
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const [v, title, ...items] = process.argv.slice(2);
if (!/^\d+\.\d+\.\d+$/.test(v || '')) { console.log('Kullanım: node arac/surum.js 0.4.2 "Başlık" "Madde"...'); process.exit(1); }
const sp = path.join(root, 'oyun/surum.js');
fs.writeFileSync(sp, fs.readFileSync(sp, 'utf8').replace(/LIMAN_SURUM = '[^']*'/, "LIMAN_SURUM = '" + v + "'"));
['index.html', 'takvim.html'].forEach(f => { const p = path.join(root, f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/\?v=[0-9.]+/g, '?v=' + v)); });
const rp = path.join(root, 'SURUMLER.md'), notes = fs.readFileSync(rp, 'utf8');
if (title && !notes.includes('## ' + v + ' ')) {
  const d = new Date(), ay = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][d.getMonth()];
  const block = '## ' + v + ' · ' + title + ' (' + d.getDate() + ' ' + ay + ' ' + d.getFullYear() + ')\n\n' + items.map(x => '- ' + x).join('\n') + '\n\n';
  const i = notes.indexOf('\n## '); fs.writeFileSync(rp, i < 0 ? notes + '\n' + block : notes.slice(0, i + 1) + block + notes.slice(i + 1));
}
console.log('Sürüm ' + v + ': surum.js, ?v= değerleri' + (title ? ', SURUMLER.md' : '') + ' güncellendi.');
