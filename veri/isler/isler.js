window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   SÖZLEŞMELİ İŞLER
   Herkes şehre sözleşmeli çalışan olarak girer: rakip dükkânlarda
   çalışıp sektörleri içeriden görür, maaşını biriktirip kendi
   dükkânını açar. Dükkân sahibi olunca yeni iş ilanı görünmez.

   tabanMaas  : haftalık maaşın tabanı (₺); semt ücreti ve sektör
                çarpanıyla ayarlanır
   sureler    : asıl şehirde bir iş sözleşmesi kaç hafta sürebilir
   ilanSayisi : her hafta açılan ilan sayısı
   unvanlar   : sektöre göre iş unvanı
   carpanlar  : sektöre göre maaş çarpanı
   ilanTavani : birikimin (kasa + altın) bu tutarı geçerse yeni ilan gelmez;
                sözleşmeli iş bir başlangıçtır, kalıcı geçim yolu değil (₺)
   ============================================================ */

LIMAN.isler = {
  tabanMaas: 760,
  sureler: [2, 4],
  ilanSayisi: 5,
  unvanlar: { kahve: 'Barista', bufe: 'Tezgâhtar', video: 'Kasa görevlisi', atari: 'Salon görevlisi', netkafe: 'Teknik görevli', gsm: 'Satış danışmanı' },
  carpanlar: { kahve: 0.9, bufe: 0.95, video: 1.0, atari: 1.05, netkafe: 1.15, gsm: 1.1 },
  ilanTavani: 20000
};
