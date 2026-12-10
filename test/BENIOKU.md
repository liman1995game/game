# Testler

Hepsi depo kökünden çalıştırılır. Oyunu değiştiren her yamadan sonra en az **kontrol** ve **çıraklık** çalışmalı.

## 1. Motor kontrolü (saniyeler sürer)

```
node test/kontrol.js
```

Geçti/kaldı verir, kalırsa 1 koduyla çıkar. Kontrol ettikleri:

- veri dosyaları hatasız
- aynı tohum aynı sonucu veriyor
- saatlik ilerleme haftalık hızlı yolla aynı
- dükkân açılabiliyor
- `v:2` kayıt yüklenince aynı yerden devam ediyor
- tam sezon bitiyor ve 5 saniyenin altında sürüyor
- (0.4) oyuncu dükkânıyla da saatlik = haftalık: kart payı, POS, çekmecedeki nakit ve soygun dahil
- kart parası bir hafta sonra yatıyor, POS'suz dükkânda kart yok
- altını alıp hemen satmak tam olarak makas kadar kaybettiriyor; sıralama puanı altın + servetin yarısı
- soygun riski eşiğe, nakde ve çelik kasaya göre değişiyor
- 0.3 kaydı (yeni alanlar yok) yüklenip bozulmadan akıyor
- Liman Postası her hafta çıkıyor; birikimi tavanı geçen oyuncuya iş ilanı gelmiyor
- (0.4.2) yevmiye her gün yatıyor; iş ve ek işle de saatlik = haftalık
- (0.4.2) ek iş panosu her gün dolu, iş süresi dolunca ödüyor, günlük sınır işliyor; dükkân açınca pano kapanıyor
- (0.4.2) iş yerinde günde bir durum çıkıyor, cevaplanınca o gün kapanıyor; 0.4.1 kaydı işle birlikte açılıyor

## 1b. Yapay zekâ deneyimi (0.4.4)

```
node test/t7_yz.js        # motor/yz.js: kart kırpma, hayal yolu, müdavimler, köşe, kayıt, saatlik = haftalık
python3 test/ui_yz.py     # sahte yapay zekâyla Hayal → kart → dükkân → müdavim → köşe (ekranlar /tmp/liman_yz/)
```

Gerçek yapay zekâ yalnız Claude önizlemesinde çalışır; bu testler cevapları taklit eder.

## 2. Denge raporları (Node, sayı yazar)

Bunlar geçti/kaldı vermez, sayı basar. Denge değişikliğinden önce ve sonra çalıştırıp çıktıları karşılaştır.

| Dosya | Ne gösterir |
|---|---|
| `t1_temel.js` | Olay ve sektör takvimi, hız, sezon sonu ilk 5 |
| `t2_calisan_bot.js` | İş-maaş-kahve rotasını oynayan botun sezon boyu sıralaması |
| `t3_kafe_debug.js` | Tek kahve dükkânının haftalık kârı |
| `t4_ciraklik.js` | Çıraklık senaryosunun motor tarafı (ihale, ikinci dükkân) |
| `t5_rakip_cevap.js` | İkinci dükkân her semtte nasıl karşılanıyor |
| `t6_altin_denge.js` | Altı oyun tarzının (maaşçı, unutkan tek kahve, altınlı tek kahve, 3 kahve, büyüyen) sezon sonu sırası, puanı, kahve kârı ve soygun kaybı |

## 3. Arayüz testleri (Playwright + Chrome)

Kurulum: `pip install playwright`. Chrome yoksa `python3 -m playwright install chromium`.

```
python3 test/ui_test.py ciraklik                    # 24 adımlık çıraklık, 3D harita
python3 test/ui_test.py ciraklik --harita 2d        # aynısı klasik haritada
python3 test/ui_test.py ciraklik --cihaz telefon    # 390x844 dokunmatik
python3 test/ui_test.py canli                       # test modu: iş, maaş, kahve dükkânı, sözleşme, altın, gazete, "Sen yokken"
python3 test/ui_test.py sezon                       # sezon sonu ekranı ve Sezon 2'ye geçiş
python3 test/ui_test.py yedek                       # WebGL yokken klasik haritaya düşüş
python3 test/ui_test.py ekran --saat 19 --ay 7 --cikti aksam.png   # 3D şehirden ekran görüntüsü
```

- `--ekran`, `ciraklik` komutunda her adımın ekran görüntüsünü alır.
- `ekran` komutunun `--kamera` biçimi: `tx,tz,uzaklık,açı,eğim` (varsayılan `0,20,600,0.785,0.72`). `--ay` 0 Ocak'tır.

3D, yazılım WebGL'i (SwiftShader) ile çizilir. Yavaştır ama güvenilirdir: 3D çıraklık 3-4 dakika, canlı test yaklaşık 2 dakika sürer. "GPU stall due to ReadPixels" uyarıları ekran görüntüsünden gelir, hata değildir.

## Notlar

- `ortam.js` veri dosyalarını ve motor parçalarını `index.html`'deki sırayla yükler; yeni dosyayı yalnız `index.html`'e eklemek yeter.
- Kod haritası: `node arac/harita.js <sözcük>`.

## Son bilinen iyi sonuçlar (0.4.2)

- `kontrol.js`: 19/19 tamam.
- Çıraklık 2D: 24/24 adım, 29 tıklama, gelişim `{"satis":214,"pazarlik":45,"yonetim":107}` (0.4.0 ile aynı). `canli` ve `yedek` başarılı.
- `t2_calisan_bot.js` ve `t4_ciraklik.js` çıktısı 0.4.1 ile birebir aynı (yevmiye haftalık toplamı değiştirmiyor).
- Çarşı'ya yakınlaşınca ultra detay katmanı: yaklaşık 100–117 çizim çağrısı, 390 bin üçgen; katmanın kurulumu yazılım çizimiyle 420–590 ms.

## Önceki iyi sonuçlar (0.4.0)

- `kontrol.js`: 15/15 tamam, tam sezon yaklaşık 180–260 ms.
- Çıraklık 2D, 3D masaüstü ve 3D telefonda aynı sonucu veriyor:
  - 24/24 adım, 29 tıklama, unvan Kalfa
  - gelişim `{"satis":214,"pazarlik":45,"yonetim":107}`
- `canli`, `sezon`, `yedek` başarılı.
- `t6_altin_denge.js`, 5 tohum ortalaması: maaşçı son sırada (~5 tam); altınlı tek kahve ~3. (~85 tam, kahve kârı ~1.080 ₺/hf); 3 kahve + altın 1.–2. (~215 tam); Anadolu Holding 185–205 tam.
- 3D şehir:
  - yaklaşık 38 çizim çağrısı
  - gölge geçişi dahil yaklaşık 225–240 bin üçgen
  - kurulum yaklaşık 220–240 ms
