window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   LİMAN 1995 · GENEL AYARLAR
   Değiştirdikten sonra sayfayı yenilemen yeterli.
   ============================================================

   GLOBAL SAAT
   Oyunun saati herkes için aynıdır. Her tarayıcı, aşağıdaki
   "sezonBaslangic" anından bu yana geçen gerçek süreyi oyun
   saatine çevirir. Bu yüzden iki kişi aynı anda oyunu açtığında
   aynı tarihi görür (Salı 14:20, 3 Ocak 1995 gibi).

   Hız: sezonGun gerçek günde yilSayisi oyun yılı geçer.
   91 gün ve 8 yıl ile:
     1 oyun saati  ≈ 1 dakika 52 saniye
     1 oyun günü   = 45 dakika
     1 oyun haftası = 5 saat 15 dakika
     1 gerçek gün  ≈ 1 oyun ayı
   Sezon bitince bir sonraki sezon hemen başlar (ekonomi sıfırlanır,
   madalyalar ve kişisel gelişim kalır).
*/

LIMAN.ayarlar = {
  sezonBaslangic: '2026-12-08T09:00:00+03:00', // 1. sezonun başladığı an (Türkiye saati)
  sezonGun: 91,           // bir sezon kaç gerçek gün sürer (91 gün = 13 hafta ≈ 3 ay)
  baslangicYili: 1995,    // oyun takvimi bu yılın 1 Ocak'ında başlar
  yilSayisi: 8,           // bir sezon kaç oyun yılı sürer (1995-2002)

  dunyaTohumu: 1995,      // NPC dünyasının başlangıç düzeni (herkeste aynı)
  ciraklikTohumu: 1995,   // eğitim şehrinin başlangıç düzeni

  baslangicParasi: 2000,  // oyuncu cebinde bu parayla başlar (₺)
  faiz: 0.24,             // yıllık banka faizi; olaylar dosyası değiştirebilir
  krediTabani: 5000,      // dükkân sahibine açılan kredinin tabanı (₺)
  icatHakki: 2            // sezon başına AI ile yeni sektör icat hakkı
};
