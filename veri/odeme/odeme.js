window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   NAKİT, KART VE SOYGUN
   Müşteri ya nakit ya kartla öder.

   NAKİT anında gelir ama dükkânın çekmecesinde birikir. Biriken
   nakit soyguncuları çeker. Bankaya yatırmak bedavadır (Banka
   sekmesi); para nakliyesi tutarsan nakit her gün toplanır;
   müdürün varsa hafta kapanışında bankaya taşır.

   KART parası komisyonu kesilip bir hafta sonra bankaya yatar.
   Kart kabul etmek için dükkânda POS cihazı olmalı (haftalık kira).
   POS'u olmayan dükkân, kartla ödemek isteyen müşterilerin bir
   kısmını kaybeder ("Kart geçmez" tabelası).

   Bütün oranlar yüzde olarak yazılır (10 = %10).
   Yıllara göre yazılan değerler arada doğrusal değişir.
   Semt adları: kampus, carsi, yeni, sanayi, sahil
   ============================================================ */

LIMAN.odeme = {
  // Kartla ödemek isteyen müşterilerin payı, semte göre (%)
  kartOrani: {
    1995: { kampus: 10, carsi: 35, yeni: 15, sanayi: 5,  sahil: 25 },
    2002: { kampus: 30, carsi: 60, yeni: 40, sanayi: 20, sahil: 50 }
  },
  kaliteEtkisi: { ekonomik: -10, standart: 0, luks: 15 },  // kart payına eklenir (puan)
  sektorEtkisi: { gsm: 20 },                               // GSM bayiinde taksitli alım çok

  komisyon: { 1995: 4, 2002: 2 },  // kart komisyonu (%), banka keser
  posKirasi: 100,                   // POS cihazının dükkân başına haftalık kirası (₺); kartlı müşteri azsa kurmaya değmez
  posYoksaKayip: 60,                // POS yoksa kartlı müşterilerin yüzde kaçı vazgeçer
  posVarsayilan: 18,                // yeni dükkân, semtte kart payı bu yüzdenin üstündeyse POS'la açılır

  // SOYGUN: hafta kapanışında dükkânda duran korumasız nakde göre
  soygunRiski: { kampus: 2, carsi: 1.5, yeni: 1.5, sanayi: 4, sahil: 2 }, // haftalık %, 30.000 ₺ korumasız nakitte
  soygunEsigi: 5000,      // dükkânda bu kadar nakde kadar soygun riski yok (₺)
  soygunOlcek: 25000,     // eşiğin bu kadar üstünde risk tablodaki değere ulaşır, en çok 1,5 katına çıkar
  soygunKaybi: [50, 90],  // soyguncular korumasız nakdin yüzde kaçını götürür (en az, en çok)
  soygunTavan: 8000,      // bir soygunda en çok bu kadar gider (₺): soyguncu çantası

  celikKasa: { fiyat: 3000, koruma: 15000 },  // bir kez alınır; dükkândaki nakdin ilk 15.000 ₺'si güvende
  nakliyeUcreti: 60,      // para nakliyesi: dükkân başına haftalık (₺); nakit her gün bankaya gider

  rakipSoygunu: 8         // bir rakip dükkânın soyulma ihtimali, şehir geneli haftalık (%); gazete için
};
