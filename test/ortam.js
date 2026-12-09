// Node test ortamı: veri dosyalarını ve motor parçalarını index.html'deki sırayla yükler.
// Yeni bir veri dosyası ya da motor parçası eklenince index.html'e yazmak yeter.
globalThis.window = globalThis;
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const srcs = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]).filter(f => f.startsWith('veri/') || f === 'oyun/motor.js' || f.startsWith('oyun/motor/'));
srcs.forEach(f => {
  if (f.startsWith('veri/')) new Function(fs.readFileSync(path.join(root, f), 'utf8'))();
  else require(path.join(root, f));
});
const M = globalThis.LimanMotor;
const r = M.init();
module.exports = { M, errors: r.errors, files: srcs };
