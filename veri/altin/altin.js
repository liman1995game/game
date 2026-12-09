window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   ALTIN
   Şehir sıralaması altınla yapılır. Kazandığın parayı istediğin an
   Banka sekmesindeki kuyumcuda çeyrek altına çevirebilirsin.
   Sıralamada "tam altın" görünür (1 tam = 4 çeyrek).

   Sezon puanı = elindeki altın + altına çevrilmemiş servetinin yarısı.
   Sezon bitince altına çevrilmemiş servet (kasa, dükkânlar, alacaklar,
   eksi borç) bu oranla altına sayılır. Borç her zaman tam düşülür.
   Yani parayı işte tutmak büyütür, altına çevirmek puanı kilitler.

   fiyatlar: [tarih, bir çeyreğin fiyatı (₺)]. Aradaki haftalarda
             fiyat doğrusal değişir; üstüne her hafta küçük bir
             oynama eklenir. Tarih yazımı olaylar dosyasıyla aynı.
             Altın fiyatı herkes için aynıdır.
   ============================================================ */

LIMAN.altin = {
  tamCeyrek: 4,           // bir tam altın kaç çeyrek
  makas: 4,               // kuyumcuda alış ile satış arasındaki fark (%)
  dalgalanma: 1.5,        // haftalık küçük oynama (%)
  sezonSonuCevirme: 50,   // sezon sonunda altına çevrilmemiş servetin yüzde kaçı sayılır
  madalyaTam: 100,        // "Yüz tam altın" madalyası
  krizAltini: 40,         // kriz başladığında elinde bu kadar tam altın varsa "Altın vuruş"

  fiyatlar: [
    ['1995-01', 1000],
    ['1995-07', 1030],
    ['1996-01', 1070],
    ['1996-07', 1090],
    ['1997-01', 1120],
    ['1997-08', 1100],   // dünya piyasasında altın geriledi
    ['1998-01', 1150],
    ['1998-09', 1230],   // uzak doğu ve Rusya krizleri
    ['1999-06', 1250],
    ['1999-12', 1310],   // 2000 korkusu
    ['2000-06', 1330],
    ['2001-01', 1380],
    ['2001-02-20', 1400],
    ['2001-03-20', 1900],  // Kara Çarşamba: herkes altına koştu
    ['2001-06', 1820],
    ['2001-12', 1720],
    ['2002-06', 1760],
    ['2002-12', 1820]
  ]
};
