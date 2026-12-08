window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   RAKİPLER (NPC ŞİRKETLER)
   Sezon başında şehirde olan şirketler ve sonradan gelen
   rakiplerin isim havuzu.

   baslangic : ad, renk, nakit, marka bilinirliği (0-0.5),
               tarz ('holding' büyür, 'esnaf' küçük kalır),
               reklam (haftalık ₺), dukkanlar [sektör, semt, çalışan]
   isimler   : yeni gelen rakiplerin ilk kelimesi (sonu sektöre göre)
   renkler   : yeni rakiplere sırayla verilen renkler
   ============================================================ */

LIMAN.rakipler = {
  baslangic: [
    { ad: 'Anadolu Holding', renk: '#3d5a80', nakit: 350000, marka: 0.35, tarz: 'holding', reklam: 1500,
      dukkanlar: [['bufe', 'carsi', 4], ['bufe', 'sahil', 3], ['video', 'yeni', 3], ['video', 'carsi', 3], ['atari', 'kampus', 4]] },
    { ad: 'Kardeşler Büfe', renk: '#8a6f5a', nakit: 30000, marka: 0.2, tarz: 'esnaf', reklam: 0, dukkanlar: [['bufe', 'sanayi', 3]] },
    { ad: 'Sahil Tost', renk: '#b8892f', nakit: 25000, marka: 0.15, tarz: 'esnaf', reklam: 0, dukkanlar: [['bufe', 'sahil', 2]] },
    { ad: 'Yıldız Video', renk: '#5f8f62', nakit: 40000, marka: 0.2, tarz: 'esnaf', reklam: 300, dukkanlar: [['video', 'yeni', 3]] },
    { ad: 'Galaksi Atari', renk: '#8d5f95', nakit: 60000, marka: 0.25, tarz: 'esnaf', reklam: 300, dukkanlar: [['atari', 'carsi', 4], ['atari', 'kampus', 3]] },
    { ad: 'Kampüs Video', renk: '#3f8486', nakit: 20000, marka: 0.1, tarz: 'esnaf', reklam: 0, dukkanlar: [['video', 'kampus', 2]] },
    { ad: 'Martı Büfe', renk: '#a65a42', nakit: 20000, marka: 0.1, tarz: 'esnaf', reklam: 0, dukkanlar: [['bufe', 'carsi', 2]] },
    { ad: 'Liman Kahvesi', renk: '#6b4f3a', nakit: 12000, marka: 0.2, tarz: 'esnaf', reklam: 0, dukkanlar: [['kahve', 'carsi', 3]] }
  ],
  isimler: ['Yıldız', 'Deniz', 'Güneş', 'Mavi', 'Altın', 'Kristal', 'Hilal', 'Çınar', 'Lale', 'Kervan', 'Doruk', 'Atlas', 'Poyraz', 'Nokta', 'Ekol', 'Pınar', 'Kuzey', 'Ufuk', 'Kardelen', 'Rüzgar', 'Fener', 'Kıyı', 'Martı', 'Lodos', 'Mercan'],
  renkler: ['#5b7c99', '#8a6f5a', '#6f8f6a', '#9a6b9e', '#b0894f', '#4f8a8b', '#7d6b91', '#a1665e', '#5f7f5f', '#8c7a4f', '#4d6d8a', '#97724f', '#6a7f8f', '#8f6a7a']
};
