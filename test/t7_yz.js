// Yapay zekâ deneyimi motoru (motor/yz.js): sahte yapay zekâ çıktılarıyla duman testi. Geçti/kaldı verir.
// node test/t7_yz.js
const { M } = require('./ortam.js');
let fail = 0; const ok = (ad, kos, ek) => { console.log((kos ? 'tamam ' : 'KALDI ') + ad + (ek ? '  (' + ek + ')' : '')); if (!kos) fail++; };
const cip = { kanon: 'cip-fabrikasi', ad: 'Liman Silikon', kisa: 'Çip', slogan: 'Kum değil, gelecek', olcek: 6, model: 'sozlesme',
  kitleler: [{ ad: 'Beyaz eşya', pay: 0.5 }, { ad: 'Savunma', pay: 0.3 }, { ad: 'Telekom', pay: 0.2 }], fiyat: 9000, birimMaliyetOrani: 0.45, talep: 60, kapasite: 12, kurulum: 6000000,
  eleman: { rol: 'Litografi mühendisi', kademe: 5 }, semtIlgisi: { kampus: 1.2, carsi: 0.6, yeni: 0.5, sanayi: 1.8, sahil: 0.4 }, cag: [[1995, 0.5], [1998, 0.9], [2001, 0.7], [2002, 1.3]],
  ayarlar: [{ tur: 'fiyat', etiket: 'Plaka fiyatı', ipucu: 'Kontratlar pazarlıkla' }, { tur: 'kalite', etiket: 'Verim', ipucu: 'Temiz oda verimi' }, { tur: 'personel', etiket: 'Mühendis', ipucu: 'Az ama pahalı' }],
  dusunceler: ['Teslim tarihi ne?'], ipuclari: ['Kontrat kaçarsa tesis boşta yanar.'], donemNotu: '1995 Türkiye\'sinde çip üretimi yok denecek kadar az.' };
const parsomen = { kanon: 'parsomen-atolyesi', ad: 'Parşömen Atölyesi', kisa: 'Parşömen', olcek: 2, model: 'yaya', fiyat: 35, birimMaliyetOrani: 0.5, talep: 40, kapasite: 20, kurulum: 20000,
  eleman: { rol: 'Usta', kademe: 2 }, semtIlgisi: { kampus: 1.3, carsi: 1, yeni: 0.4, sanayi: 0.3, sahil: 0.8 }, cag: [[1995, 0.6], [2002, 0.4]], saatler: { acik: [10, 18], yogun: [12, 16] }, haftaSonu: 0.6 };
const cay = { kanon: 'cay-ocagi', ad: 'Çay Ocağı', kisa: 'Çay', olcek: 1, fiyat: 1.5, birimMaliyetOrani: 0.25, talep: 3000, kapasite: 900, kurulum: 5000, eleman: { rol: 'Çaycı', kademe: 1 },
  semtIlgisi: { kampus: 1, carsi: 1.6, yeni: 0.8, sanayi: 1.8, sahil: 0.9 }, cag: [[1995, 1.9], [2002, 2]], saatler: { acik: [6, 20], yogun: [8, 13, 16] }, haftaSonu: 0.7 };

const g = M.createWorld({ seed: 11 }); M.player(g).cash = 80000;
const h = M.hayalKur(g, { uygun: true, hayal: { ad: 'Çip fabrikası', olcek: 6, ozet: 'Liman\'dan dünyaya çip' },
  basamaklar: [{ ad: 'Elektronik tamircide çalış', tur: 'is', hedefPara: 20000 }, { ad: 'Montaj atölyesi', tur: 'dukkan', olcek: 3 }, { ad: 'Devre kartı üretimi', tur: 'dukkan', olcek: 5 }, { ad: 'Çip fabrikası', tur: 'dukkan', olcek: 6 }] }, 'çip fabrikası kuracağım');
ok('hayal kuruldu, is basamağı kasa yüzünden tamam', h.hayal && h.hayal.basamaklar.length === 4 && h.hayal.basamaklar[0].tamam);
const a = M.kartKur(g, cip, { olcek: 6, basamak: 3, fikir: 'çip fabrikası', ilk: true });
const s6 = a.sector;
ok('çip kartı ölçek 6, kurulum aralıkta', s6.yz.olcek === 6 && s6.setup >= 3e6 && s6.setup <= 1e7, M.yzOlcek[6].ad + ' ' + s6.setup);
ok('uzman ücreti ×7', s6.wageF === 7);
const t6 = M.kartTahmin(g, s6.id);
ok('çip tahmini: yüksek kâr, uzun geri dönüş', t6.kar > 50000 && t6.donus >= 30 && t6.donus <= 90, 'kâr ' + t6.kar + '/hf, dönüş ' + t6.donus + ' hf, semt ' + t6.semt + ', ücret ' + t6.ucret);
const b = M.kartKur(g, parsomen, { fikir: 'parşömen' }); const tp = M.kartTahmin(g, b.sector.id);
ok('parşömen: talep düşük, motor notu var', /düşük/.test(b.sector.note), b.sector.note + ' | kâr ' + tp.kar + ', dönüş ' + tp.donus);
const c = M.kartKur(g, cay, { fikir: 'çay ocağı' }); const tc = M.kartTahmin(g, c.sector.id);
ok('çay: iyimser talep kırpıldı, çağ eğrisi normalize', /kıstı/.test(c.sector.note) && /Çağ/.test(c.sector.note), c.sector.note + ' | kâr ' + tc.kar + ', dönüş ' + tc.donus);
ok('kanon ile kart bulunur, hazır kart eşleşir', M.kartBul(g, 'Çay Ocağı') === c.sector.id && M.kartBul(g, 'kahve-dukkani') === 'kahve');
ok('kart hakkı azaldı', g.yz.kartHak === 5, g.yz.kartHak);
// dükkân aç, müdavim kur, haftalar geçsin
const sh = M.openShop(g, 'sanayi', c.sector.id);
ok('çay ocağı açıldı', sh && sh.id != null);
M.yzKontrol(g);
ok('ilk dükkân olayı', g.yz.ilkDukkan != null && g.yz.olay.some(o => o.tur === 'ilkdukkan'));
const mk = M.mudKur(g, sh.id, [1, 2, 3, 4, 5, 6, 7].map(i => ({ ad: 'Müdavim ' + i, yas: 30 + i * 5, meslek: 'işçi', huy: 'sessiz', aliskanlik: 'sabah 8\'de', soz: 'Bir çay!', fiyat: i / 7, kalite: 1 - i / 7, sabir: 0.5 })));
ok('7 müdavim, 5 aktif', mk.list.length === 7 && mk.list.filter(m => m.durum === 'aktif').length === 5);
M.signContract(g, c.sector.id, 'long');
M.advanceTo(g, 168 * 3);
const fiyatOnce = sh.price; M.setPrice(g, sh.id, sh.price * 1.75);
M.advanceTo(g, g.H + 168 * 4);
const L = g.yz.mud[sh.id].list;
ok('fiyat artınca fiyata duyarlı müdavim kırgın ya da gitti', ['kirgin', 'gitti'].includes(L[6].durum), L.map(m => m.ad.slice(-1) + ':' + m.durum + '/' + m.memnun).join(' '));
ok('köşe bekliyor', M.koseBekliyor(g));
const v = M.koseVeri(g);
ok('köşe verisi', v.dukkanlar.length === 1 && v.mudavimler.length >= 5 && v.sonOlaylar.length > 0, JSON.stringify(v).length + ' karakter');
const kk = M.koseKaydet(g, { baslik: 'Sanayi\'nin çaycısı', metin: 'Deneme metni.', mektup: { kimden: 'Müdavim 7', metin: 'Çay pahalandı.' } });
ok('köşe kaydedildi, bekleme bitti', kk.kose && !M.koseBekliyor(g));
// kayıt ve yükleme
const y2 = M.reconcile(JSON.parse(JSON.stringify(g)));
M.advanceTo(g, g.H + 168 * 6); M.advanceTo(y2, y2.H + 168 * 6);
ok('kayıt-yükle: aynı devam (yz sektörü ve müdavimlerle)', Math.round(M.player(g).cash) === Math.round(M.player(y2).cash) && JSON.stringify(g.yz) === JSON.stringify(y2.yz));
// saatlik = haftalık, yz sektörüyle
const mk2 = () => { const w = M.createWorld({ seed: 4 }); M.player(w).cash = 400000; const r = M.kartKur(w, cip, { olcek: 3, bedava: true }); M.openShop(w, 'sanayi', r.sector.id); M.signContract(w, r.sector.id, 'long'); return w; };
const hs = mk2(), hw = mk2(); M.advanceTo(hw, 168 * 8); for (let i = 0; i < 168 * 8; i++) M.advanceTo(hs, hs.H + 1);
ok('saatlik = haftalık (yz sektörü, ücret katsayısı)', Math.round(M.player(hs).cash) === Math.round(M.player(hw).cash), Math.round(M.player(hs).cash) + ' / ' + Math.round(M.player(hw).cash));
// basamak tamamlanması
const g2 = M.createWorld({ seed: 2 }); M.player(g2).cash = 9e6;
M.hayalKur(g2, { hayal: { ad: 'Çip', olcek: 6 }, basamaklar: [{ ad: 'Montaj', tur: 'dukkan', olcek: 3 }, { ad: 'Çip', tur: 'dukkan', olcek: 6 }] }, 'çip');
const r2 = M.kartKur(g2, cip, { olcek: 6, basamak: 1 }); M.openShop(g2, 'sanayi', r2.sector.id); M.yzKontrol(g2);
ok('son basamak açılınca hayal gerçekleşti', g2.yz.hayal.gerceklesti != null && g2.news.some(n => /hayalini gerçekleştirdi/.test(n.text)));
process.exit(fail ? 1 : 0);
