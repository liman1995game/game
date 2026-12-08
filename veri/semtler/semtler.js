window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   SEMTLER
   Haritadaki beş semt. Harita yerleşimi sabit olduğu için semt
   ekleyip çıkarma; sayıları ve yazıları rahatça değiştirebilirsin.

   id         : değiştirme (kayıtlar ve diğer dosyalar bu adı kullanır)
   ad         : ekranda görünen ad
   bulunma    : "-de / -da" hâli (Kampüs'te, Çarşı'da)
   aciklama   : semt seçilince görünen kısa tanım
   kira       : bir dükkânın haftalık kirası (₺)
   maas       : bir çalışanın haftalık ücreti (₺)
   isgucu     : semtteki işçi havuzu; çok çalışan olunca ücretler artar
   trafik     : talep çarpanı (1 = normal, 1.25 = %25 daha kalabalık)
   mevsim     : 'okul' (yazın boşalır), 'yaz' (yazın patlar), 'sabit'
   haftaSonu  : cumartesi-pazar kalabalığı (1 = hafta içiyle aynı)
   ============================================================ */

LIMAN.semtler = [
  { id: 'kampus', ad: 'Kampüs', bulunma: "Kampüs'te", aciklama: 'Öğrenciler: az para, bol vakit. Yazın boşalır.',
    kira: 600, maas: 320, isgucu: 50, trafik: 1.0, mevsim: 'okul', haftaSonu: 0.7 },
  { id: 'carsi', ad: 'Çarşı', bulunma: "Çarşı'da", aciklama: 'Şehrin kalbi: kalabalık, kira yüksek.',
    kira: 1200, maas: 380, isgucu: 70, trafik: 1.25, mevsim: 'sabit', haftaSonu: 1.15 },
  { id: 'yeni', ad: 'Yeni Mahalle', bulunma: "Yeni Mahalle'de", aciklama: 'Aileler: akşamları evde film, hafta sonu çarşı pazar.',
    kira: 750, maas: 350, isgucu: 50, trafik: 1.0, mevsim: 'sabit', haftaSonu: 1.2 },
  { id: 'sanayi', ad: 'Sanayi', bulunma: "Sanayi'de", aciklama: 'Fabrikalar: işçiler acıkır, kira ucuz, pazar günü ölü.',
    kira: 450, maas: 330, isgucu: 60, trafik: 0.95, mevsim: 'sabit', haftaSonu: 0.5 },
  { id: 'sahil', ad: 'Sahil', bulunma: "Sahil'de", aciklama: 'Turistler: yazın patlar, kışın uyur.',
    kira: 900, maas: 340, isgucu: 45, trafik: 1.0, mevsim: 'yaz', haftaSonu: 1.3 }
];
