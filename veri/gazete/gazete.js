window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   LİMAN POSTASI (HAFTALIK GAZETE)
   Her pazar sabahı, hafta kapanınca yeni sayı çıkar. Haberleri oyun
   kendisi yazar: olaylar, altın fiyatı, soygunlar, ihaleler, yeni
   rakipler ve şehrin en zenginleri. Buradan değişenler:

   hava    : her ay için bir hava durumu satırı (Ocak'tan Aralık'a 12 satır)
   ilanlar : "Seri ilanlar" köşesi. Her satır:  YIL | METİN
             ya da  YIL-YIL | METİN  (yalnızca o yıllar arasında çıkar).
             Her sayıda üç ilan seçilir. # ile başlayan satır not sayılır.
   ============================================================ */

LIMAN.gazete = {
  ad: 'Liman Postası',
  slogan: 'Liman\'ın sesi, her pazar sabahı kapınızda',
  fiyat: '25 kuruş',

  hava: [
    'Poyraz sert esiyor; vapur seferleri aksayabilir. 6°C',
    'Lodos kapıda, şemsiyeni unutma. 8°C',
    'Cemre düştü, havalar ısınıyor. 12°C',
    'Erguvanlar açtı, Sahil\'de ilk yürüyüşçüler. 16°C',
    'Güneşli; çay bahçeleri doldu taştı. 21°C',
    'Kumsal açıldı, deniz suyu 22°C. Hava 27°C',
    'Sıcak hava dalgası; dondurmacılar sevinçli. 32°C',
    'Bunaltıcı nem, akşamları imbat serinletiyor. 31°C',
    'Okullar açıldı, Kampüs yeniden canlandı. 25°C',
    'Pastırma yazı: ceketsiz son günler. 19°C',
    'Yağmurlu; kestaneciler köşe başında. 13°C',
    'Soğuk ve kapalı, sobalar yandı. 8°C'
  ],

  ilanlar: `
    1995 | SATILIK OTOMOBİL: 1991 model sedan, kapalı garajda durdu. Sahibinden, pazarlık payı var.
    1995 | KAYIP KEDİ: Sarı tekir, adı Paşa. Sahil çay bahçesi civarında kayboldu. Bulana ödül.
    1995 | DAKTİLO KURSU: On parmak, on derste. Akşam grupları başlıyor.
    1995 | ELEMAN ARANIYOR: Atari salonuna jeton sayabilen, güler yüzlü genç.
    1995 | UYDU ANTENİ kurulur, 40 kanal garantili. Çanak dahil, taksit imkânı.
    1995 | ÖZEL DERS: Üniversite sınavına birebir matematik. Kampüs'e yakın.
    1995 | KİRALIK DAİRE: Yeni Mahalle, 3+1, kaloriferli, otoparklı.
    1995-1999 | BOŞ VİDEO KASETİ toptan. Video kulüplerine özel fiyat.
    1995 | ÇİFTE KAVRUK LOKUM: Çarşı'da, kutusu hediye.
    1995 | EMLAKÇI: Sahil'de arsa, deniz manzaralı, imar durumu temiz.
    1995-1998 | ÇAĞRI CİHAZI aboneliği: ilk ay bedava. Sizi kaybetmeyelim.
    1996 | SATILIK WALKMAN: Az kullanılmış, kulaklığı ve pil şarj aleti dahil.
    1996 | MÜZİK SETİ: Üç kasetçalarlı, CD'li, uzaktan kumandalı.
    1996 | DÜĞÜN SALONU: Sahil'de deniz manzarası, orkestra dahil.
    1997 | BİLGİSAYAR KURSU: DOS, Windows, kelime işlemci. Sertifikalı.
    1997 | İNTERNET: Modem stokta, kurulum ücretsiz. Şehirlerarası ücret ödemeyin.
    1998 | CEP TELEFONU tamir edilir, kontör satılır, kılıf çeşitleri.
    1998 | YAZICI KARTUŞU dolumu: yazıcınız yeniden konuşsun.
    1999 | 2000'E HAZIR MISINIZ? Bilgisayarınızı tarih hatasına karşı kontrol ettirin.
    1999 | ÇEYİZ: Dantel ve el işi, Çarşı'da ikinci katta.
    2000 | İNTERNET KAFE: Saatlik 1 ₺, gece paketi indirimli.
    2000 | DVD OYNATICI: Yeni teknoloji, video kasetlerinizi emekliye ayırın.
    2001 | KRİZE İNAT büyük indirim! Çarşı'da bütün mağazalarda.
    2001 | DÖVİZ BÜROSU: Güncel kurlar her sabah camda.
    2002 | BÜYÜK EKRAN: Maç günleri kahve bizden, çay bizden.
    1995 | KUYUMCU: Çeyrek, yarım, tam. Düğün setleri, uygun fiyat.
    1995 | ÇELİK KASA: Yangına ve hırsıza dayanıklı. Kurulum aynı gün.
    1995 | POS CİHAZI: Dükkânınız kart kabul etsin, müşteri kaçmasın.
  `
};
