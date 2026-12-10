# Sürümler

Oyun menüsünün altında hangi sürümün açık olduğu yazar ("Sürüm 0.3.0"). Yayındaki sürümü buradan kontrol edebilirsin.

## 0.4.4 · Hayal yolu altyapısı (10 Aralık 2026)

- Yapay zekâ deneyimi altyapısı: hayal yolu (basamaklar yürüdükçe açılır), yapay zekâ kartları, müdavimler, kişisel gazete köşesi. Şimdilik yalnız Claude önizlemesinde açık; canlı sitede gizli.
- Büyük fiyatlar binlik ayraçla yazılır.

## 0.4.3 · Sezon 1 açılışı (10 Aralık 2026)

- Sezon 10 Aralık 2026 15:00'te (Türkiye saati) başlıyor

## 0.4.2 · Yevmiye, ek işler, okunur gece, Çarşı'da ultra detay (9 Aralık 2026)

- Sözleşmeli işte maaş artık yevmiye olarak her oyun günü 00:00'da yatıyor (gerçek saatle yaklaşık 45 dakikada bir).
- İş sekmesinde ek iş panosu: her gün herkes için aynı üç kısa iş (gemi boşaltma, simit tablası, düğün garsonluğu gibi). Günde en fazla iki; kendi dükkânını açınca pano kapanıyor.
- Çalıştığın dükkânda her gün bir durum çıkıyor; cevabın gelişim puanı, prim ya da zam getiriyor. Cevap vermezsen bir şey kaybetmezsin.
- İlk dükkân kartı kalan süreyi gösteriyor; üst çubuktaki 'Bu hafta' çalışanın kazancını da gösteriyor.
- Gece okunur oldu: ay ışığı gölge veriyor, şehir mavi tonda görünüyor, pencereler ve fenerler yanıyor. LCD saat gece maviye dönüyor, yanında güneş ya da ay var.
- Çarşı'da ultra detay denemesi: yakınlaşınca Arnavut kaldırımı, kiremit, perdeli ve saksılı pencereler, çay bahçesi, gazete bayii, güvercinler ve kolu bacağı olan insanlar. Çarşı'da kamera sokak hizasına kadar iniyor.
- Çıraklıkta küçük düğmelerdeki sarı çerçeve artık düzgün görünüyor.
- Kayıt biçimi aynı (v: 2); 0.4.1 kayıtları açılıyor.

## 0.4.1 · Kod düzeni (oyun aynı) (8 Aralık 2026)

- Oyunda değişiklik yok; bütün testler 0.4.0 ile birebir aynı sonucu veriyor.
- Motor 12, arayüz 13 dosyaya bölündü (oyun/motor/, oyun/arayuz/). Bir işte yalnız ilgili dosya okunur.
- arac/ klasörü: kod haritası (harita.js), sürüm (surum.js), yama zip'i (yama.js).
- Test ortamı dosya sırasını index.html'den okuyor.

## 0.4.0 · Altın, nakit ve Liman Postası (8 Aralık 2026)

- Şehir sıralaması artık altınla yapılıyor. Kazanılan para Banka sekmesindeki kuyumcuda çeyrek altına çevrilebiliyor; sıralamada tam altın görünüyor (1 tam = 4 çeyrek).
- Sezon puanı: elindeki altın + altına çevrilmemiş servetin yarısı. Sezon bitince bu hesap kesinleşiyor, borç tam düşülüyor. Altın fiyatı herkes için aynı; 2001 krizinde sıçrıyor.
- Nakit ve kart: kartla ödeyen müşterinin payı semte ve yıla göre artıyor. Kart parası komisyonu kesilip bir hafta sonra yatıyor; POS cihazı olmayan dükkân kartlı müşterinin bir kısmını kaybediyor.
- Nakit dükkânın çekmecesinde birikiyor ve soyguncuları çekiyor. Bankaya yatırmak bedava; çelik kasa, para nakliyesi ve müdür nakdi koruyor. Rakipler de soyulabiliyor.
- Liman Postası: her pazar sabahı yeni sayı. Manşet, altın fiyatı, asayiş, ihaleler, şehirden haberler, şehrin en zenginleri, hava durumu ve seri ilanlar. Yeni Gazete sekmesinde.
- Marka: menüden şirketine logo seçebiliyorsun. Logo 3D şehirde dükkân bayrağında, sıralamada, gazetede ve profil kartında görünüyor.
- Kazanç dengesi: tek bir kahve dükkânı bile maaşın yaklaşık 1,5 katı kazandırıyor. Kahvenin fiyatı 3,50 ₺ oldu; rakipler ancak pazarda daha yüksek kâr görünce geliyor.
- Sözleşmeli iş bir başlangıç: birikimin (kasa + altın) 20.000 ₺'yi geçince yeni ilan gelmiyor.
- Rakipler kasalarındaki fazlanın bir kısmını artık altına çeviriyor; Anadolu Holding'in bir kısmı temettü olarak şehirden çıkıyor.
- Çıraklık 24 adım oldu: nakdi bankaya yatırmak ve altın eklendi.
- Kayıt biçimi aynı (`v: 2`). 0.3 kayıtları açılıyor; eksik alanlar varsayılanla doluyor. 0.3'e geri dönülürse kayıt açılır ama altın ve çekmecedeki nakit görünmez olur.

## 0.3.0 · 3D şehir (8 Aralık 2026)

- Harita üç boyutlu liman şehrine dönüştü: limanda vinçler ve yük gemisi, deniz feneri, marina, kumsal, stadyum, tepeler.
- Güneş global saatle doğup batıyor; yazın günler uzun, kışın gölgeler uzun. Gece pencereler, vitrinler ve tabelalar yanıyor.
- Dükkânlar kapanış saatinde kepenk indiriyor; boş dükkânlarda "Kiralık" tabelası var.
- Çarşı'daki saat kulesi oyun saatini gösteriyor; herkes aynı saati görüyor.
- Müşteriler gerçek satış sayısıyla orantılı olarak dükkânlara yürüyor; yollarda arabalar, denizde tekneler ve vapur var.
- Ağaçlar mevsime göre değişiyor; yazın kumsalda şemsiyeler açılıyor.
- Klasik harita yedek olarak duruyor: menüden ya da haritadaki 2D düğmesinden geçilebiliyor. 3D açılamayan cihazlarda oyun kendiliğinden klasik haritayla açılıyor.
- Oyun kuralları, kayıtlar ve veri dosyaları değişmedi. 0.2.0'a geri dönülürse kayıtlar aynen çalışır.

## 0.2.0 · Global saat (8 Aralık 2026)

- Asıl şehirde herkes için aynı global saat; eğitim şehri tur bazlı.
- Sözleşmeli işle başlangıç, 3-4 maaşta kahve dükkânı.
- Kişisel gelişim ve bilgi defteri, sezonlar arasında kalıyor.
- Veri klasörleri ve olay takvimi.
