# Liman 1995

Tarayıcıda oynanan, saati herkes için aynı akan bir esnaf oyunu. Kurulum yok, sunucu yok: klasördeki dosyalar bir web sitesine yüklendiği anda oyun çalışır.

## Bilgisayarında denemek

Klasördeki `index.html` dosyasına çift tıkla. İnternet bağlantısı gerekmez; yazı tipleri ve 3D kütüphanesi de klasörün içinde.

Harita 3D açılır. Ekran kartı zayıf ya da tarayıcı 3D desteklemiyorsa oyun kendiliğinden klasik haritayla açılır. Elle seçmek için menüdeki "Harita" düğmelerini ya da haritadaki 2D düğmesini kullan. Adresin sonuna `?harita=klasik` eklemek de klasik haritayı açar.

Zamanı hızlı görmek için adresin sonuna `?test=600` ekle (örnek: `.../index.html?test=600`). Bu ayrı bir test dünyası açar ve 600 kat hızlı akar; gerçek oyunu bozmaz. Menüdeki "Test dünyasını sıfırla" düğmesi test dünyasını baştan başlatır.

## Klasörler

| Klasör ya da dosya | Ne işe yarar | Dokunmalı mısın? |
|---|---|---|
| `veri/ayarlar.js` | Sezonun başladığı an, sezon süresi, başlangıç parası, faiz | Evet |
| `veri/olaylar/olaylar.js` | Gerçek olaylar: tarih, ad, etki, gazete manşeti | Evet, en sık burayı güncellersin |
| `veri/sektorler/sektorler.js` | Dükkân türleri: fiyat, maliyet, açılış tarihi, müşteri cümleleri | Evet |
| `veri/semtler/semtler.js` | Beş semtin kirası, maaşı, mevsimi | Sayıları evet, semt sayısını hayır |
| `veri/isler/isler.js` | Sözleşmeli iş maaşları ve süreleri | Evet |
| `veri/gelisim/gelisim.js` | Beceriler, puanlar, unvanlar | Evet |
| `veri/rakipler/rakipler.js` | Sezon başındaki rakip şirketler | Evet |
| `veri/odeme/odeme.js` | Nakit ve kart payı, kart komisyonu, POS kirası, soygun riski, çelik kasa, para nakliyesi | Evet |
| `veri/altin/altin.js` | Altının yıllara göre fiyatı, kuyumcu makası, sezon sonunda servetin altına sayılma oranı | Evet |
| `veri/gazete/gazete.js` | Liman Postası'nın adı, aylık hava durumu ve seri ilanlar | Evet |
| `veri/marka/marka.js` | Oyuncunun seçebileceği şirket logoları | Evet, yeni logo eklenebilir |
| `takvim.html` | Olayların gerçek hayatta hangi güne denk geldiğini ve dosyalardaki hataları gösterir | Sadece aç ve bak |
| `oyun/` | Oyunun kuralları, harita ve ekran (`sehir3d.js` 3D şehir, `harita.js` klasik harita, `3d/` 3D kütüphanesi) | Hayır |
| `oyun/surum.js` | Sürüm numarası; menüde görünür | Sadece yeni sürüm hazırlarken |
| `SURUMLER.md` | Hangi sürümde ne değişti | Yeni sürümde bir satır ekle |

Her dosyanın başında Türkçe açıklama var. Bir dosyayı değiştirince sayfayı yenilemen yeterli. Yazım hatası yaparsan oyun yine açılır; üstte kırmızı bir şerit hangi satırda sorun olduğunu söyler.

## Gerçek olay eklemek

`veri/olaylar/olaylar.js` dosyasında her satır bir olaydır. Dört sütunu dikey çizgiyle ayır:

```
TARİH   | ADI          | ETKİSİ                    | GAZETE MANŞETİ
1997-08 | Yaz konseri  | sahil talep %140 3 hafta  | Sahilde dev konser: büfelerde kuyruk!
```

- Tarih oyun takvimindedir: `1997-08` ayın başı, `1997-08-15` belirli bir gün.
- Etki örnekleri: `talep %72 30 hafta` (bütün şehir), `atari talep %150 6 hafta` (bir sektör), `sahil talep %130 8 hafta` (bir semt), `atari dalga %160 10 hafta` (moda dalgası), `faiz %48`, `kriz`, `-` (sadece haber). Birden fazlaysa noktalı virgülle ayır.
- Kaydettikten sonra `takvim.html` sayfasını aç: olay listede görünüyorsa ve kırmızı kutu yoksa tamamdır.

Not: Oyunun saati o tarihi çoktan geçtiyse eklediğin olay bu sezon çalışmaz, sonraki sezonda çalışır.

## Altın fiyatı ve gazete ilanları

`veri/altin/altin.js` içindeki `fiyatlar` listesi bir çeyrek altının tarihlere göre fiyatıdır. Aradaki haftalarda fiyat doğrusal değişir; her hafta küçük bir oynama eklenir. Fiyat herkes için aynıdır. Şehir sıralaması altınla yapıldığı için bu listeyi sezon ortasında değiştirmek oyuncuların puanını etkiler; değişikliği sezon başlamadan yap.

`veri/gazete/gazete.js` içindeki `ilanlar` metninde her satır bir seri ilandır: `1998 | CEP TELEFONU tamir edilir...` Yıl, ilanın hangi yıldan itibaren çıkacağıdır; `1995-1999 | ...` yazarsan yalnızca o yıllar arasında çıkar.

## Sezonun başlangıç anı

`veri/ayarlar.js` içindeki `sezonBaslangic` satırı 1. sezonun başladığı andır. Herkesin saati buradan hesaplanır. Yayına çıkmadan önce bunu açılış anına ayarla, örneğin:

```
sezonBaslangic: '2027-01-15T20:00:00+03:00',
```

Bu an gelmeden oyunu açanlar "Liman henüz uyuyor" yazısını ve geri sayımı görür; o sırada çıraklığı oynayabilirler. Sezon bittiğinde bir sonraki hemen başlar. Yayındaki bir sezonun başlangıcını değiştirirsen herkesin şehri yeni saate göre baştan kurulur.

## Sürüm çıkarmak ve geri almak

Fikir basit: yeni sürümü yüklemeden önce yayındaki hâlin bir kopyasını dal (branch) olarak sakla. Yeni sürümde sorun çıkarsa GitHub Pages'e o dalı yayınlamasını söylersin; birkaç dakikada eski sürüm geri gelir. Kayıtlar etkilenmez.

**Yeni sürüm çıkarmak**

1. Deponun Code sekmesinde sol üstteki dal düğmesine (`main` yazan) tıkla. Kutuya yayındaki sürümün adını yaz, örneğin `v0.2`, ve "Create branch v0.2 from main" satırına tıkla. Bu, şu anki hâlin dondurulmuş kopyası.
2. Dal düğmesinin yine `main` gösterdiğinden emin ol.
3. **Add file → Upload files** ile yeni zip'in içindekileri sürükle. Aynı adlı dosyalar güncellenir, yeniler eklenir. Alttaki kutuya "Sürüm 0.3.0: 3D şehir" gibi bir not yaz ve **Commit changes**.
4. Sağdaki Deployments'ta yeşil tik çıkınca oyunu aç. Menünün altında "Sürüm 0.3.0" yazmalı. Eski sürümü görüyorsan sayfayı Ctrl+F5 (Mac'te Cmd+Shift+R) ile yenile.
5. İstersen kayıt için **Releases → Draft a new release** ile `v0.3.0` adında bir sürüm notu oluştur ve SURUMLER.md'deki satırları yapıştır.

**Geri almak**

1. **Settings → Pages** bölümünde Branch kutusunu `main` yerine `v0.2` yap ve **Save**.
2. 1-2 dakika sonra oyun eski sürümle açılır. Oyuncuların kayıtları aynen çalışır.
3. Sorunu düzelttikten sonra aynı yerden Branch'i tekrar `main` yap.

Her sürümde aynı düzen: yüklemeden önce yayındakinin dalını aç (`v0.3`, `v0.4`...), sonra yeni dosyaları `main`'e yükle.

## Ücretsiz yayınlamak: GitHub Pages

Sonuç: `https://liman1995.github.io` gibi ücretsiz bir adres. Kredi kartı gerekmez.

1. github.com'da ücretsiz hesap aç (varsa atla).
2. Sağ üstteki **+** menüsünden **New organization**, sonra **Free** planı seç. Kuruluşa oyunun adını ver: `liman1995`. Adres bu addan çıkar. Ad alınmışsa `liman1995oyun` gibi bir varyasyon dene.
3. Kuruluşun sayfasında **New repository**. Depo adı tam olarak `liman1995.github.io` olmalı (kuruluş adı + `.github.io`, küçük harf). **Public** seç, **Create repository**.
4. Boş deponun sayfasında **uploading an existing file** bağlantısına tıkla. Bilgisayarında zip'i aç; açılan klasörün **içindeki her şeyi** (index.html, takvim.html, oyun, veri...) sürükleyip bırak. Klasörün kendisini değil, içindekileri. Alttaki **Commit changes** düğmesine bas.
5. Deponun **Settings** sekmesi, sol menüde **Pages**. "Build and deployment" altında Source: **Deploy from a branch**, Branch: **main** ve **/(root)**. **Save**.
6. 1-10 dakika bekle. Aynı sayfanın üstünde "Your site is live at ..." yazınca adresi aç.

### Sonradan güncellemek

Depoda dosyayı aç (örneğin `veri/olaylar/olaylar.js`), sağ üstteki kalem simgesine bas, değiştir, **Commit changes**. Bir iki dakika içinde sitede görünür. Oyunu açık tutanlar sayfayı yenileyince yeni hâli alır.

## Alternatif: Cloudflare Pages

1. dash.cloudflare.com'da ücretsiz hesap aç.
2. **Workers & Pages** bölümünde **Create**, sonra **Pages** sekmesinde yükleyerek oluşturma (Upload assets / Direct Upload) seçeneği.
3. Proje adı `liman1995`. Zip dosyasını olduğu gibi sürükle bırak, **Deploy**.
4. Adres: `https://liman1995.pages.dev` (ad alınmışsa sonuna birkaç harf eklenir).

Güncellemek için aynı projede yeni bir yükleme (Create new deployment) yap ve güncel zip'i bırak. Dosyayı tarayıcıda düzenleyemezsin; GitHub bu yüzden daha pratik.

## Kendi alan adın

`liman1995.github.io` ve `liman1995.pages.dev` zaten ücretsiz adreslerdir. `liman1995.com` gibi bir ad ücretlidir (yaygın uzantılarda yılda yaklaşık 10-15 dolar). Aldığında GitHub'da Settings, Pages, **Custom domain** alanına yazıp alan adı firmasındaki DNS ayarını GitHub'ın gösterdiği gibi yaparsın. Tamamen ücretsiz alan adı veren servisler ya kapandı ya da onay süreci haftalar sürüyor; başlangıç için github.io adresi yeterli.

## Bu sürümde olmayanlar

- **Ortak ekonomi ve hesaplar.** Saat herkes için aynı, ama şehir her tarayıcıda ayrı hesaplanıyor; kayıtlar o tarayıcıda duruyor. Herkesin aynı şehirde rekabet etmesi için bir sunucu ve hesap sistemi gerekecek; sıradaki büyük adım bu.
- **Dil desteği.** Metinler şimdilik Türkçe.
- **Oyuncu soygunu ve tatil modu.** Oyuncuların birbirini soyması ve şirketi askıya almak hesap sistemiyle gelecek; şimdilik yalnızca rakip soygunları var.
- **Güvenlik önlemleri.** Hile koruması sunucuyla birlikte gelecek; şu an her şey oyuncunun kendi tarayıcısında.

## Lisanslar

Yazı tipleri (Bungee, Rubik, VT323) SIL Open Font License 1.1 ile dağıtılır; lisans metinleri `oyun/yazi/` klasöründe. 3D kütüphanesi three.js MIT lisanslıdır; lisans metni `oyun/3d/` klasöründe.

## Kod düzeni (geliştirenler için)

Oyunun kodu `oyun/` klasöründe parçalar hâlinde durur: motor `oyun/motor.js` + `oyun/motor/`, arayüz `oyun/arayuz.js` + `oyun/arayuz/`. Dosyaların yükleme sırası `index.html`'dedir. `arac/` klasöründeki küçük Node araçları geliştirme içindir: `node arac/harita.js <sözcük>` bir fonksiyonun hangi dosyada olduğunu gösterir.
