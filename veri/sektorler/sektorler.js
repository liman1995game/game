window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   SEKTÖRLER
   Şehirde açılabilen dükkân türleri. Yeni sektör eklemek için
   bir bloğu kopyala, id'sini değiştir. Haritada kendi ikonu yoksa
   genel bir ikonla görünür.

   id           : kısa, Türkçe karaktersiz ad (kayıtlar bunu kullanır)
   ad, kisa     : ekrandaki uzun ve kısa ad
   fiyat        : müşteri başına piyasa fiyatı (₺)
   maliyet      : müşteri başına malzeme maliyeti (₺)
   kapasite     : bir çalışanın haftada bakabildiği müşteri
   kurulum      : dükkân açma bedeli (₺)
   talep        : bir semtte haftalık temel müşteri sayısı
   kiraOrani    : semt kirasının ne kadarını öder (küçük dükkân = düşük)
   acilis       : ilk açılabildiği oyun tarihi (YYYY-AA)
   acilisHaberi : açıldığı hafta gazetede çıkan manşet
   semtIlgisi   : semtlere göre talep çarpanı
   cag          : [yıl, talep çarpanı] noktaları; arası yumuşak geçer
   saatler      : acik [açılış, kapanış] (24'ten büyükse gece yarısını geçer),
                  yogun [en kalabalık saatler]
   haftaSonu    : cumartesi-pazar kalabalığı
   dusunceler   : müşterilerin baloncuk cümleleri
   ipuclari     : burada sözleşmeli çalışan oyuncunun bilgi defterine
                  yazılan sırlar (sezonlar boyu kalır)
   ihaleler     : semtlere göre kurum ihalelerinin adı
   ekler        : yeni rakip şirket adlarının sonu
   ============================================================ */

LIMAN.sektorler = [
  {
    id: 'kahve', ad: 'Kahve Dükkânı', kisa: 'Kahve',
    fiyat: 3.5, maliyet: 0.75, kapasite: 350, kurulum: 4000, talep: 1300, kiraOrani: 0.5,
    acilis: '1995-01',
    semtIlgisi: { kampus: 1.4, carsi: 1.3, yeni: 0.9, sanayi: 0.6, sahil: 1.2 },
    cag: [[1995, 0.9], [1998, 1.0], [2000, 1.15], [2002, 1.3], [2009, 1.6]],
    saatler: { acik: [8, 23], yogun: [10, 15, 16, 21] }, haftaSonu: 1.25,
    dusunceler: ['Köpüğü tam kıvamında!', 'Telve falına bakan var mı?', 'Bir çay da alalım', 'Burada ders çalışılır mı?'],
    ipuclari: ['Kahve öğleden sonra ve akşam dolar; sabah erken boştur.', 'Kampüs ve Çarşı kahveyi sever; Sanayi çayı tercih eder.', 'Kurulumu ucuz olduğu için rakip çabuk gelir; fiyatı değil kaliteyi koru.'],
    ihaleler: { carsi: 'Plaza ofislerine sabah kahvesi', kampus: 'Kütüphane kahve köşesi', sahil: 'Marina kafesi işletmesi', yeni: 'Pazar yeri kahve standı', sanayi: 'Fabrika çay ocağına kahve' },
    ekler: ['Kahve', 'Kahve Evi', 'Köpük', 'Kahvecisi']
  },
  {
    id: 'bufe', ad: 'Tost Büfesi', kisa: 'Büfe',
    fiyat: 4, maliyet: 1.6, kapasite: 450, kurulum: 30000, talep: 2600, kiraOrani: 1,
    acilis: '1995-01',
    semtIlgisi: { kampus: 1.1, carsi: 1.2, yeni: 0.9, sanayi: 1.5, sahil: 1.3 },
    cag: [[1995, 1], [2009, 1.1]],
    saatler: { acik: [7, 22], yogun: [8, 12, 13, 18] }, haftaSonu: 0.9,
    dusunceler: ['Ayran buz gibi!', 'Tost biraz yanık', 'Kaşarı bol koymuşlar', 'Bir karışık, bol ketçap!'],
    ipuclari: ['Büfe sabah 8\'de ve öğlen 12-13 arası dolar.', 'Sanayi\'de pazar günü işçi yoktur; hafta sonu büfe sessizdir.', 'Tostun kârı kalabalıktan gelir: dolu dükkân, ucuz fiyattan iyidir.'],
    ihaleler: { sanayi: 'Fabrika yemekhanesine tost', kampus: 'Okul kantini işletmesi', sahil: 'Plaj şemsiyelerine sandviç', carsi: 'Çarşı esnafına öğle tostu', yeni: 'Mahalle düğün salonu ikramı' },
    ekler: ['Büfe', 'Tost Evi', 'Sandviç']
  },
  {
    id: 'video', ad: 'Video Kulübü', kisa: 'Video',
    fiyat: 6, maliyet: 1.8, kapasite: 300, kurulum: 50000, talep: 1400, kiraOrani: 1,
    acilis: '1995-01',
    semtIlgisi: { kampus: 0.8, carsi: 0.9, yeni: 1.5, sanayi: 0.9, sahil: 0.6 },
    cag: [[1995, 1], [1998, 1.25], [2002, 1.3], [2004, 0.9], [2006, 0.55], [2009, 0.2]],
    saatler: { acik: [10, 23], yogun: [18, 19, 20, 21] }, haftaSonu: 1.4,
    dusunceler: ['Kaset yine sarılmamış!', 'Yeni film geldi mi?', 'Gecikme cezası mı?!', 'Bu akşam ne izlesek?'],
    ipuclari: ['Video kulübü akşam 6\'dan sonra dolar, cumartesi en iyi gündür.', 'Aileler Yeni Mahalle\'de oturur: film orada kiralanır.', 'Gişe filmi kasete çıktığında kuyruk olur; personeli önceden artır.'],
    ihaleler: { yeni: 'Site sakinlerine film paketi', sahil: 'Otel odalarına kaset kiralama', carsi: 'Kahvehanelere film gecesi', kampus: 'Yurt sinema kulübü', sanayi: 'Fabrika vardiya arası film' },
    ekler: ['Video', 'Video Kulüp', 'Film Evi']
  },
  {
    id: 'atari', ad: 'Atari Salonu', kisa: 'Atari',
    fiyat: 3, maliyet: 0.6, kapasite: 600, kurulum: 65000, talep: 2000, kiraOrani: 1,
    acilis: '1995-01',
    semtIlgisi: { kampus: 1.5, carsi: 1.0, yeni: 0.8, sanayi: 0.6, sahil: 0.9 },
    cag: [[1995, 1.4], [1997, 1.1], [2000, 0.6], [2003, 0.35], [2009, 0.15]],
    saatler: { acik: [11, 24], yogun: [15, 16, 17, 18, 19] }, haftaSonu: 1.5,
    dusunceler: ['Jetonum sıkıştı!', 'Rekor tablosunda benim adım!', 'Bir jeton daha...', 'Okulu kırdık, kimseye söyleme'],
    ipuclari: ['Atari salonu okul çıkışında, 15-19 arası dolar.', 'Atarinin altın çağı bitiyor: 2000\'den sonra talep yarıya iner.', 'Kampüs atariyi en çok seven semttir.'],
    ihaleler: { kampus: 'Kampüs şenliği turnuvası', carsi: 'Bayram oyun festivali', sahil: 'Yaz kampı oyun köşesi', sanayi: 'Fabrika lokali oyun makinesi', yeni: 'Doğum günü partileri' },
    ekler: ['Atari', 'Oyun Salonu', 'Jeton']
  },
  {
    id: 'netkafe', ad: 'İnternet Kafe', kisa: 'Net Kafe',
    fiyat: 5, maliyet: 1.5, kapasite: 350, kurulum: 100000, talep: 1800, kiraOrani: 1,
    acilis: '1997-04', acilisHaberi: 'İnternet geldi! İnternet kafe ruhsatları dağıtılıyor',
    semtIlgisi: { kampus: 1.6, carsi: 1.0, yeni: 0.9, sanayi: 0.6, sahil: 0.8 },
    cag: [[1997, 0.3], [1999, 0.9], [2002, 1.5], [2004, 1.6], [2006, 1.1], [2008, 0.6], [2009, 0.45]],
    saatler: { acik: [10, 26], yogun: [17, 18, 19, 20, 21, 22, 23] }, haftaSonu: 1.3,
    dusunceler: ['Bağlantı yine koptu!', 'Bir saat daha yazar mısın?', 'Kulaklık cızırdıyor', 'Sohbet odasında kim var?'],
    ipuclari: ['İnternet kafe akşamdan gece yarısına kadar dolar.', 'Öğrenci internet kafenin en sadık müşterisidir.', 'Evlere internet gelince bu sektör söner; ölçeği ona göre kur.'],
    ihaleler: { kampus: 'Üniversite internet laboratuvarı', carsi: 'Belediye internet eğitimi', yeni: 'Okul ödev saati', sahil: 'Turist e-posta köşesi', sanayi: 'Fabrika bilgisayar kursu' },
    ekler: ['Net Kafe', 'İnternet Kafe', 'Siber']
  },
  {
    id: 'gsm', ad: 'GSM Bayii', kisa: 'GSM',
    fiyat: 12, maliyet: 8, kapasite: 250, kurulum: 60000, talep: 1300, kiraOrani: 1,
    acilis: '1998-02', acilisHaberi: 'Cep telefonu herkesin elinde: GSM bayileri açılabilir',
    semtIlgisi: { kampus: 1.0, carsi: 1.3, yeni: 1.1, sanayi: 1.0, sahil: 0.9 },
    cag: [[1998, 0.4], [2000, 1.0], [2003, 1.3], [2006, 1.4], [2008, 1.6], [2009, 1.5]],
    saatler: { acik: [9, 20], yogun: [12, 13, 17, 18] }, haftaSonu: 1.1,
    dusunceler: ['Kontör kalmamış!', 'Kapak var mı?', 'Zil sesi yükler misiniz?', 'Bu telefon kar tanesi oyunlu mu?'],
    ipuclari: ['GSM bayisinde kâr az, ciro çoktur: tedarik sözleşmesi şarttır.', 'Çarşı GSM için en iyi semttir.', 'Her yıl daha çok insan telefon alır; bu dalga uzun sürer.'],
    ihaleler: { carsi: 'Taksi durağına toplu hat', kampus: 'Öğrenci kontör kampanyası', sanayi: 'Fabrika personeline hat', yeni: 'Site yönetimine hat', sahil: 'Otel personeline hat' },
    ekler: ['İletişim', 'GSM', 'Hat Dünyası']
  }
];
