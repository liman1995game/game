#!/usr/bin/env python3
"""Liman 1995 arayüz testleri (Playwright + Chrome). Depo kökünden çalıştır:

  python3 test/ui_test.py ciraklik [--harita 3d|2d] [--cihaz masaustu|telefon] [--ekran]
  python3 test/ui_test.py ciraklik --harita 2d         # aynısı klasik haritada (daha hızlı)
  python3 test/ui_test.py canli      # test modu: iş, maaş, kahve dükkânı, sözleşme, altın, gazete, "Sen yokken"
  python3 test/ui_test.py sezon      # sezon sonu ekranı ve yeni sezona geçiş
  python3 test/ui_test.py yedek      # WebGL kapalıyken oyun klasik haritayla açılıyor mu
  python3 test/ui_test.py ekran --saat 11 --ay 7 --kamera 0,20,600,0.785,0.72 --cikti sehir.png

Kurulum: pip install playwright (Chrome yoksa: python3 -m playwright install chromium).
3D, yazılım WebGL'i (SwiftShader) ile çizilir; yavaştır ama güvenilirdir.
"GPU stall due to ReadPixels" uyarıları ekran görüntüsü kaynaklıdır, hata sayılmaz.
Hata ya da başarısızlıkta çıkış kodu 1 olur.
"""
import argparse, asyncio, json, os, sys
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / 'index.html').as_uri()
GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
NOGL = ['--no-sandbox', '--disable-webgl', '--disable-3d-apis']
CIHAZ = {'masaustu': dict(viewport={'width': 1366, 'height': 800}),
         'telefon': dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)}


async def tarayici(p, args):
    for exe in ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']:
        if os.path.exists(exe):
            return await p.chromium.launch(executable_path=exe, args=args)
    return await p.chromium.launch(args=args)


def dinle(pg, errs):
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)


async def hazirla(pg, url, ayar):
    await pg.goto(url)
    await pg.wait_for_timeout(200)
    await pg.evaluate("(a) => { localStorage.clear(); for (const k in a) localStorage.setItem(k, a[k]); }", ayar)
    await pg.goto(url)
    if '?harita=klasik' not in url:
        try:
            await pg.wait_for_function(
                "() => !(window.LimanSehir3D && LimanSehir3D.supported()) || LimanSehir3D.mounted() || LimanSehir3D.failed()",
                timeout=90000)
        except Exception:
            pass
    await pg.wait_for_timeout(800)


def sonuc(errs, ok, mesaj=''):
    errs = [e for e in errs if 'GL Driver' not in e]
    if errs:
        print('HATALAR:', *errs[:10], sep='\n  ')
    print(('BAŞARILI' if ok and not errs else 'BAŞARISIZ') + (' · ' + mesaj if mesaj else ''))
    sys.exit(0 if ok and not errs else 1)


async def ciraklik(a):
    async with async_playwright() as p:
        b = await tarayici(p, GL)
        pg = await (await b.new_context(**CIHAZ[a.cihaz])).new_page(); errs = []; dinle(pg, errs)
        await hazirla(pg, URL + ('?harita=klasik' if a.harita == '2d' else ''), {'liman.v2.ayar': json.dumps({'sound': False})})
        await pg.fill('#stName', 'Test Kahve'); await pg.click('#goTut'); await pg.wait_for_timeout(400)
        son, tik, toplam = -1, 0, 0
        for _ in range(160):
            if await pg.locator('#coach').get_attribute('hidden') is not None:
                break
            info = await pg.evaluate("() => { const c = document.querySelector('#coach'); return { s: c.querySelector('.who span').textContent, t: c.querySelector('p').textContent }; }")
            idx, toplam = int(info['s'].split()[1]), int(info['s'].split()[3])
            if idx != son:
                print(f"{idx:2d}/{toplam}  {info['t'][:120]}")
                if a.ekran:
                    await pg.screenshot(path=f'ciraklik_{a.harita}_{a.cihaz}_{idx:02d}.png')
                son = idx
            btn = pg.locator('#coach [data-coach]')
            if await btn.count():
                await btn.first.click()
            else:
                hl = pg.locator('.tut-hl:visible')
                if not await hl.count():
                    print('HEDEF BULUNAMADI:', info['s']); break
                await hl.first.scroll_into_view_if_needed(); await hl.first.click()
            tik += 1
            await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(900)
        d = await pg.evaluate("() => ({ bitti: localStorage.getItem('liman.v2.ciraklik'), gelisim: localStorage.getItem('liman.v2.gelisim') })")
        if a.ekran:
            await pg.screenshot(path=f'ciraklik_{a.harita}_{a.cihaz}_sehir.png')
        await b.close()
        sonuc(errs, d['bitti'] == '1' and toplam > 0 and son == toplam, f"{son}/{toplam} adım, {tik} tıklama, gelişim {d['gelisim']}")


DUNYA = "() => { const w = JSON.parse(localStorage.getItem('liman.v2.test.dunya') || 'null'); if (!w) return null; const p = w.firms[0]; return { H: w.H, t: w.t, kasa: Math.round(p.cash), maas: p.salaries, is: p.job ? p.job.firmName : null, dukkan: w.shops.filter(s => s.firm === 'p').map(s => s.district + ':' + s.sector + ':' + (s.lw ? Math.round(s.lw.profit) : '-')) }; }"


async def canli(a):
    url = URL + '?test=2000'
    async with async_playwright() as p:
        b = await tarayici(p, GL)
        pg = await (await b.new_context(**CIHAZ['masaustu'])).new_page(); errs = []; dinle(pg, errs)
        await hazirla(pg, url, {'liman.v2.test.ciraklik': '1', 'liman.v2.test.ayar': json.dumps({'sound': False}), 'liman.v2.test.isim': json.dumps('Test Kahve')})
        await pg.click('#goLive'); await pg.wait_for_timeout(600)
        # test hızında panel her saniye yeniden çizilir; düğmelere DOM üzerinden basılır
        tikla = lambda sec: pg.evaluate("(s) => { const b = document.querySelector(s); if (b) b.click(); return !!b; }", sec)
        await tikla('button[data-act="job"]'); await pg.wait_for_timeout(400)
        d = None
        for i in range(14):
            await pg.wait_for_timeout(5000); d = await pg.evaluate(DUNYA); print('maaş bekleniyor', d)
            if d and d['kasa'] >= 4300:
                break
        await pg.locator('.plate[data-d="kampus"]:visible').last.click(); await pg.wait_for_timeout(400)
        await tikla('button[data-act="open"][data-s="kahve"]'); await pg.wait_for_timeout(300)
        await pg.click('#tabs button[data-tab="soz"]'); await tikla('button[data-act="ctr"][data-s="kahve"][data-v="long"]')
        await pg.click('#tabs button[data-tab="banka"]'); await pg.wait_for_timeout(300)
        await tikla('button[data-act="gbuy"][data-v="1"]'); await pg.wait_for_timeout(300)
        altin = await pg.evaluate("() => document.querySelector('#hGold').textContent")
        print('altın alındı mı:', altin)
        await pg.click('#tabs button[data-tab="gazete"]'); await pg.wait_for_timeout(300)
        gazete = await pg.evaluate("() => !!document.querySelector('.paper .phead')")
        await pg.click('#tabs button[data-tab="dukkan"]')
        await pg.wait_for_timeout(15000); d = await pg.evaluate(DUNYA); print('dükkân sonrası', d)
        dukkan_ok = bool(d and any(x.startswith('kampus:kahve') for x in d['dukkan']))
        await pg.goto('about:blank'); await pg.wait_for_timeout(21000)
        await pg.goto(url); await pg.wait_for_timeout(1200); await pg.click('#goLive'); await pg.wait_for_timeout(1200)
        yok = await pg.evaluate("() => !document.querySelector('#awayOv').hidden")
        print('"Sen yokken" göründü mü:', yok)
        await b.close()
        sonuc(errs, dukkan_ok and yok and d['maas'] >= 3 and gazete and altin != '0 tam')


async def sezon(a):
    url = URL + '?test=2000'
    async with async_playwright() as p:
        b = await tarayici(p, GL)
        pg = await (await b.new_context(**CIHAZ['masaustu'])).new_page(); errs = []; dinle(pg, errs)
        await pg.goto(url); await pg.wait_for_timeout(200)
        await pg.evaluate("() => { localStorage.clear(); const ms = 91 * 86400000 / 2000; localStorage.setItem('liman.v2.test.baslangic', String(Date.now() - ms + 9000)); localStorage.setItem('liman.v2.test.ciraklik', '1'); localStorage.setItem('liman.v2.test.ayar', JSON.stringify({sound: false})); }")
        await pg.goto(url); await pg.wait_for_timeout(1500); await pg.click('#goLive')
        gorundu = False
        for _ in range(40):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate("() => !document.querySelector('#endOv').hidden"):
                gorundu = True; break
        kariyer = await pg.evaluate("() => localStorage.getItem('liman.v2.test.kariyer')")
        print('sezon sonu ekranı:', gorundu, 'kariyer:', kariyer)
        if gorundu:
            await pg.click('#endBody [data-end="new"]'); await pg.wait_for_timeout(1000)
        yeni = await pg.evaluate("() => document.querySelector('#brandSub').textContent")
        print('yeni sezon:', yeni)
        await b.close()
        sonuc(errs, gorundu and bool(kariyer) and 'Sezon 2' in yeni)


async def yedek(a):
    async with async_playwright() as p:
        b = await tarayici(p, NOGL)
        pg = await (await b.new_context(**CIHAZ['masaustu'])).new_page(); errs = []; dinle(pg, errs)
        await hazirla(pg, URL, {'liman.v2.ciraklik': '1', 'liman.v2.ayar': json.dumps({'sound': False})})
        d = await pg.evaluate("() => ({ svg: getComputedStyle(document.querySelector('#map')).display, uc: !document.querySelector('#map3d').hidden })")
        await pg.click('#goLive'); await pg.wait_for_timeout(800)
        await pg.locator('.plate[data-d="sahil"]').last.click(); await pg.wait_for_timeout(400)
        semt = await pg.evaluate("() => document.querySelector('#tab h2').textContent")
        print('klasik harita:', d, 'seçilen semt:', semt)
        await b.close()
        sonuc(errs, d['svg'] != 'none' and not d['uc'] and semt == 'Sahil')


async def ekran(a):
    tx, tz, dist, th, ph = [float(x) for x in a.kamera.split(',')]
    async with async_playwright() as p:
        b = await tarayici(p, GL)
        pg = await (await b.new_context(**CIHAZ[a.cihaz])).new_page(); errs = []; dinle(pg, errs)
        await hazirla(pg, URL, {'liman.v2.ciraklik': '1', 'liman.v2.ayar': json.dumps({'sound': False})})
        await pg.click('#goLive'); await pg.wait_for_timeout(1500)
        H = (a.ay * 30.4 + 10) * 24 + a.saat
        await pg.evaluate("(c) => { const D = LimanSehir3D._dbg; D.setCam({tx: c[0], tz: c[1], dist: c[2], th: c[3], ph: c[4]}); D.forceH(c[5]); }", [tx, tz, dist, th, ph, H])
        await pg.wait_for_timeout(3000)
        await pg.screenshot(path=a.cikti)
        print('kaydedildi:', a.cikti, await pg.evaluate("() => LimanSehir3D.stats()"))
        await b.close()
        sonuc(errs, True)


def main():
    ap = argparse.ArgumentParser(description='Liman 1995 arayüz testleri')
    ap.add_argument('komut', choices=['ciraklik', 'canli', 'sezon', 'yedek', 'ekran'])
    ap.add_argument('--harita', choices=['3d', '2d'], default='3d')
    ap.add_argument('--cihaz', choices=['masaustu', 'telefon'], default='masaustu')
    ap.add_argument('--ekran', action='store_true', help='her çıraklık adımında ekran görüntüsü al')
    ap.add_argument('--saat', type=float, default=11, help='ekran: oyun saati (0-24)')
    ap.add_argument('--ay', type=int, default=6, help='ekran: ay (0 = Ocak)')
    ap.add_argument('--kamera', default='0,20,600,0.785,0.72', help='ekran: tx,tz,uzaklık,açı,eğim')
    ap.add_argument('--cikti', default='sehir.png')
    a = ap.parse_args()
    asyncio.run({'ciraklik': ciraklik, 'canli': canli, 'sezon': sezon, 'yedek': yedek, 'ekran': ekran}[a.komut](a))


if __name__ == '__main__':
    main()
