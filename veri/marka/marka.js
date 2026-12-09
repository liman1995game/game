window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   MARKA LOGOLARI
   Oyuncu menüde şirketine bir logo seçer. Logo 3D şehirde
   dükkânlarının bayrağında, sıralamada, gazetede ve profil
   kartında görünür. Renk seçilmez: oyuncuya ait her şey
   domates kırmızısıdır.

   Her logo: id, ad ve 20x20'lik bir çizgi çizimi (SVG yolu).
   Yeni logo eklemek için bir satır ekle; id benzersiz olmalı.
   ============================================================ */

LIMAN.logolar = [
  { id: 'capa',   ad: 'Çapa',    yol: 'M8.4 4a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M10 5.6V17.5M6.5 8.5h7M3.5 12.5c.8 3.2 3.4 5 6.5 5s5.7-1.8 6.5-5M2.4 14.2l1.1-1.7 1.9.6M17.6 14.2l-1.1-1.7-1.9.6' },
  { id: 'yildiz', ad: 'Yıldız',  yol: 'M10 2.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.8l5-.7z' },
  { id: 'gunes',  ad: 'Güneş',   yol: 'M6.5 10a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0M10 1.8v2.4M10 15.8v2.4M1.8 10h2.4M15.8 10h2.4M4.2 4.2l1.7 1.7M14.1 14.1l1.7 1.7M15.8 4.2l-1.7 1.7M5.9 14.1l-1.7 1.7' },
  { id: 'marti',  ad: 'Martı',   yol: 'M2 9.5c2.6-2.8 5.4-2.8 8 .8c2.6-3.6 5.4-3.6 8-.8M6 14.5c1.2-1.2 2.7-1.2 4 .4c1.3-1.6 2.8-1.6 4-.4' },
  { id: 'dalga',  ad: 'Dalga',   yol: 'M2 6.5c2-2 4-2 6 0s4 2 6 0c1.2-1.2 2.6-1.4 4-.8M2 11c2-2 4-2 6 0s4 2 6 0c1.2-1.2 2.6-1.4 4-.8M2 15.5c2-2 4-2 6 0s4 2 6 0c1.2-1.2 2.6-1.4 4-.8' },
  { id: 'fener',  ad: 'Fener',   yol: 'M7.3 18l1.4-10h2.6l1.4 10zM8.5 8V5.5h3V8M8 5.5l2-2.6 2 2.6M5 18h10M13.6 6.2l3.6-1.6M6.4 6.2L2.8 4.6M8.1 12.5h3.8' },
  { id: 'tac',    ad: 'Taç',     yol: 'M3.5 15L2.5 6l4.3 3.6L10 3.8l3.2 5.8L17.5 6l-1 9zM3.5 17.6h13' },
  { id: 'simsek', ad: 'Şimşek',  yol: 'M11.8 2L5 11.2h4.6L8 18l7-9.6h-4.6z' },
  { id: 'nazar',  ad: 'Nazar',   yol: 'M2.5 10a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0M5.6 10a4.4 4.4 0 1 0 8.8 0a4.4 4.4 0 1 0 -8.8 0M8.4 10a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0' },
  { id: 'elmas',  ad: 'Elmas',   yol: 'M5.5 3.5h9L18 7.8 10 17.5 2 7.8zM2 7.8h16M7.6 7.8L10 17.5l2.4-9.7M5.5 3.5l2.1 4.3L10 3.5l2.4 4.3 2.1-4.3' },
  { id: 'lale',   ad: 'Lale',    yol: 'M10 12.2c-3.4 0-5-2.6-5-6.6l2.6 2.1L10 3.3l2.4 4.4L15 5.6c0 4-1.6 6.6-5 6.6zM10 12.2v6.3M10 16.6c-2.6 0-4.2-1.4-4.8-3.6 2.6 0 4.2 1 4.8 3.6zM10 16.6c2.6 0 4.2-1.4 4.8-3.6-2.6 0-4.2 1-4.8 3.6z' },
  { id: 'gemi',   ad: 'Gemi',    yol: 'M2.8 14.2h14.4l-2.6 3.6H5.4zM10 14.2V2.6M10 3.6l6 9.2h-6zM9 5.8l-4.6 7h4.6z' }
];
