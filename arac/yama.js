// Yama zip'i: yayındaki main'e göre değişen ve yeni dosyaları klasör yapısıyla paketler,
// main'de olup artık olmayan dosyaları (GitHub'dan silinmesi gerekenleri) listeler.
//   node arac/yama.js            → yama/liman1995-v<sürüm>-yama.zip
const { execSync } = require('child_process'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), sh = c => execSync(c, { cwd: root, encoding: 'utf8' }).trim();
sh('git fetch -q origin');
const v = fs.readFileSync(path.join(root, 'oyun/surum.js'), 'utf8').match(/'([0-9.]+)'/)[1];
const list = c => sh(c).split('\n').filter(Boolean);
const changed = [...new Set([...list('git diff --name-only --diff-filter=ACMR origin/main'), ...list('git ls-files --others --exclude-standard')])].filter(f => !f.startsWith('yama/')).sort();
const deleted = list('git diff --name-only --diff-filter=D origin/main');
fs.mkdirSync(path.join(root, 'yama'), { recursive: true });
const zip = 'yama/liman1995-v' + v + '-yama.zip';
if (fs.existsSync(path.join(root, zip))) fs.unlinkSync(path.join(root, zip));
execSync('zip -q -X ' + zip + ' ' + changed.map(f => JSON.stringify(f)).join(' '), { cwd: root });
console.log(zip + ' (' + changed.length + ' dosya)\n' + changed.join('\n'));
if (deleted.length) console.log('\nGitHub\'dan SİLİNECEK:\n' + deleted.join('\n'));
