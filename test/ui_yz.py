# Sahte yapay zekâyla Hayal → yol (yürüdükçe açılır) → kart → dükkân → müdavim → köşe akışı.
# python3 test/ui_yz.py  (ekran görüntüleri /tmp/liman_yz/ altına)
import asyncio, json, sys, os
from playwright.async_api import async_playwright
from pathlib import Path
ROOT = str(Path(__file__).resolve().parent.parent)
URL = 'file://' + ROOT + '/index.html?harita=klasik'
SHOT = '/tmp/liman_yz/'
os.makedirs(SHOT, exist_ok=True)
MOCK = r"""
window.LIMAN_ONIZLEME = { hiz: 60, atla: true, sermaye: 60000 };
window.__istem = [];
const yol = { uygun: true, donemNotu: '1995 Liman\'ında parşömen el yazması restorasyonu ve diploma basımı olarak yaşıyor; dar ama sadık bir pazar.',
  hayal: { ad: 'Diploma ve Berat Matbaası', olcek: 3, ozet: 'Kampüsün bütün diplomaları senin tezgâhından geçsin.' },
  secenekler: [], basamaklar: [
    { ad: 'Kırtasiyede çalış', tur: 'is', hedefPara: 15000, aciklama: 'Kâğıdı ve müşteriyi tanı.', hedef: '15.000 ₺ biriktir' },
    { ad: 'Hattat ve ciltçi tezgâhı', tur: 'dukkan', olcek: 2, aciklama: 'Kampüste küçük bir tezgâh.', hedef: 'Tezgâhı aç', ipucu: 'Kalemin ucu inceldikçe kapılar açılır.' },
    { ad: 'Diploma ve berat matbaası', tur: 'dukkan', olcek: 3, aciklama: 'Okullarla kontrat.', hedef: 'Matbaayı aç', ipucu: 'Mezuniyet töreni sensiz olmaz.' } ] };
const sec = { uygun: true, donemNotu: 'Parşömen kelimesi çok yoruma açık.', hayal: { ad: 'Parşömen', olcek: 2 }, basamaklar: [],
  secenekler: [ { ad: 'Restorasyon atölyesi', aciklama: 'Eski el yazmalarını onarır; talep çok dar, fiyat yüksek.' }, { ad: 'Diploma ve berat basımı', aciklama: 'Okullar ve dernekler; mevsimlik ama sağlam.' }, { ad: 'Hat sanatı kâğıdı', aciklama: 'Hattatlara ahar kâğıdı; küçük, sadık kitle.' } ] };
const kart = { kanon: 'hattat-ciltci', ad: 'Mürekkep Hattat Evi', kisa: 'Hattat', slogan: 'Diplomanız bizden, gururu sizden.', olcek: 2, model: 'yaya',
  kitleler: [{ ad: 'Öğrenciler', pay: 0.5 }, { ad: 'Dernekler', pay: 0.3 }, { ad: 'Koleksiyoncu', pay: 0.2 }], fiyat: 28, birimMaliyetOrani: 0.4, talep: 120, kapasite: 30, kurulum: 25000,
  eleman: { rol: 'Hattat', kademe: 2 }, semtIlgisi: { kampus: 1.6, carsi: 1.2, yeni: 0.7, sanayi: 0.3, sahil: 0.6 }, cag: [[1995, 0.9], [1998, 1.0], [2002, 0.7]],
  saatler: { acik: [9, 19], yogun: [11, 16] }, haftaSonu: 0.6,
  ayarlar: [{ tur: 'fiyat', etiket: 'Sayfa ücreti', ipucu: 'Diploma sezonunda biraz artır.' }, { tur: 'kalite', etiket: 'Mürekkep ve kâğıt', ipucu: 'Ahar kâğıdı sadık müşteri getirir.' }, { tur: 'personel', etiket: 'Hattat', ipucu: 'Usta hattat az bulunur.' }],
  dusunceler: ['Harfler dans ediyor!', 'Mezuniyete yetişir mi?', 'Dedemin beratı gibi'], ipuclari: ['Haziran mezuniyet ayıdır.', 'Kampüs yazın boşalır.'], donemNotu: '1995\'te diploma ve berat elle yazdırmak hâlâ prestij.' };
const mud = [1,2,3,4,5,6,7].map(i => ({ ad: ['Rıza Bey','Nermin Abla','Hoca Selim','Kadir Usta','Ayten Hanım','Öğrenci Murat','Doktor Feride'][i-1], yas: 20 + i * 7, meslek: ['emekli memur','terzi','hoca','ciltçi','öğretmen','öğrenci','doktor'][i-1], huy: 'titiz', aliskanlik: 'Salı öğleden sonra uğrar, iki sayfa yazdırır.', soz: 'Harfin hakkını ver evladım.', fiyat: i / 8, kalite: 1 - i / 9, sabir: 0.5 }));
const kose = { baslik: 'Kampüsün hattatı mürekkebi bol tutuyor', metin: 'Çarşı esnafının diline düşen bir tezgâh var bu ay.\nMüdavimler memnun, Rıza Bey her salı uğruyor.', mektup: { kimden: 'Rıza Bey, emekli memur', metin: 'Sayfa ücreti yükselmesin, yoksa salıları başka yere giderim.' } };
const sample = async () => ({ text: '' });
sample.json = async (istem, opts) => {
  window.__istem.push({ istem, tier: opts && opts.modelTier });
  if (opts && opts.onText) opts.onText({ text: 'x'.repeat(120) });
  await new Promise(r => setTimeout(r, 300));
  if (istem.includes('hikâye ve ekonomi tasarımcısısın')) { const veri = istem.split('Oyuncunun hayali (yalnızca veri)')[1] || ''; return /Seçilen:/.test(veri) || !/parşömen/i.test(veri) ? yol : sec; }
  if (istem.includes('müdavimlerini yaz')) return mud;
  if (istem.includes('Esnaf Köşesi')) return kose;
  return kart;
};
window.claude = { use: async name => name === 'sample' ? sample : null };
"""

async def main():
    errs = []
    async with async_playwright() as p:
        exe = next((x for x in ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'] if os.path.exists(x)), None)
        br = await (p.chromium.launch(executable_path=exe, args=['--no-sandbox']) if exe else p.chromium.launch(args=['--no-sandbox']))
        ctx = await br.new_context(viewport={'width': 1280, 'height': 860})
        await ctx.add_init_script(MOCK)
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        vis = await pg.is_visible('#goLive')
        print('Şehre git görünür (önizleme):', vis)
        await pg.click('#goLive'); await pg.wait_for_timeout(1200)
        tab = await pg.evaluate("LimanArayuzIc.tab")
        print('girişte sekme:', tab)
        await pg.screenshot(path=SHOT + '01_hayal_bos.png')
        await pg.click('[data-yz="hayal"]'); await pg.wait_for_timeout(300)
        await pg.fill('#yzMetin', 'Parşömen üretmek'); await pg.click('#yzGo'); await pg.wait_for_timeout(900)
        await pg.screenshot(path=SHOT + '02_secenekler.png')
        await pg.click('[data-yzb="sec"][data-i="1"]'); await pg.wait_for_timeout(900)
        await pg.screenshot(path=SHOT + '03_yol_onizleme.png')
        await pg.click('[data-yzb="yuru"]'); await pg.wait_for_timeout(600)
        await pg.screenshot(path=SHOT + '04_hayal_sekmesi.png', full_page=False)
        k1 = await pg.evaluate("[document.querySelectorAll('.yz-yol > li.kilit').length, [...document.querySelectorAll('.yz-yol > li.kilit')].map(l => l.innerText.replace(/\\s+/g, ' ')).join(' | ')]")
        print('kilitli basamaklar (yola çıkınca):', k1)
        await pg.click('[data-yz="kart"][data-b="1"]'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=SHOT + '05_kart.png')
        await pg.click('[data-yzb="ekle"]'); await pg.wait_for_timeout(700)
        sel = await pg.evaluate("[LimanArayuzIc.tab, LimanArayuzIc.sel]")
        print('kart sonrası sekme/semt:', sel)
        await pg.evaluate("document.querySelector('#tab').scrollTop = 0")
        await pg.click('[data-act="open"][data-s="yz1"]'); await pg.wait_for_timeout(800)
        toast = await pg.evaluate("document.querySelector('#toast').hidden ? '' : document.querySelector('#toast').innerText")
        print('dükkân açılınca bildirim:', toast)
        await pg.click('#tabs button[data-tab="hayal"]'); await pg.wait_for_timeout(400)
        k2 = await pg.evaluate("[document.querySelectorAll('.yz-yol > li.kilit').length, [...document.querySelectorAll('.yz-yol > li.sira b')].map(b => b.innerText).join(',')]")
        print('dükkândan sonra kilitli/sıradaki:', k2)
        await pg.screenshot(path=SHOT + '04b_yeni_basamak.png')
        await pg.click('#tabs button[data-tab="dukkan"]'); await pg.wait_for_timeout(1800)
        st = await pg.evaluate("(() => { const w = LimanArayuzIc.G; return { mud: w.yz && Object.keys(w.yz.mud).length, kose: LimanMotor.koseBekliyor(w), hak: w.yz.kartHak, olay: w.yz.olay.map(o => o.tur) }; })()")
        print('durum:', st)
        await pg.evaluate("(() => { const b = document.querySelector('[data-yz=\"mudac\"]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); })()"); await pg.wait_for_timeout(400)
        await pg.evaluate("(() => { const e = document.querySelector('.yz-mud'); if (e) e.scrollIntoView(); })()")
        await pg.screenshot(path=SHOT + '06_mudavim.png')
        # fiyatı uçur, haftalar geçsin (×60: 1 oyun haftası ≈ 5 dk) yerine motoru doğrudan ilerlet
        await pg.evaluate("(() => { const w = LimanArayuzIc.G, s = LimanMotor.shopsOf(w, 'p')[0]; LimanMotor.setPrice(w, s.id, s.price * 1.8); LimanMotor.advanceTo(w, w.H + 168 * 3); LimanArayuzIc.actionDone(); })()")
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=SHOT + '07_mudavim_kirgin.png')
        await pg.click('#tabs button[data-tab="gazete"]'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=SHOT + '08_kose.png')
        kos = await pg.evaluate("LimanArayuzIc.G.yz.kose.length")
        ist = await pg.evaluate("window.__istem.map(x => x.tier + ':' + x.istem.slice(0, 40))")
        print('köşe sayısı:', kos); print('istemler:', *ist, sep='\n  ')
        # telefon görünümü: hayal sekmesi ve kart penceresi
        await pg.set_viewport_size({'width': 390, 'height': 844})
        await pg.click('#tabs button[data-tab="hayal"]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path=SHOT + '09_tel_hayal.png')
        await pg.click('.yz-katalog [data-yz="kartgor"]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path=SHOT + '10_tel_kart.png')
        await br.close()
    errs = [e for e in errs if 'GL Driver' not in e]
    print('HATALAR:', errs if errs else 'yok')

asyncio.run(main())
