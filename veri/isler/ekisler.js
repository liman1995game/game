window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   EK İŞLER (gündelik işler)
   Kendi dükkânını açana kadar sözleşmeli işin yanında yapılan kısa
   işler. Her oyun günü panoya üç iş çıkar: biri sabah, biri gündüz,
   biri akşam ya da gece başlar. Pano herkes için aynıdır.
   İşi seçince süre dolar, parası kasana yatar.
   Dükkân açınca ya da birikim iş ilanı tavanını geçince pano kapanır.

   gundeEnFazla : bir oyun gününde en fazla kaç ek iş yapılabilir
   panoda       : panoda kaç iş görünür
   isler        : işlerin listesi
     id        : kısa ve benzersiz ad (sonradan değiştirme, kayıtlar buna bakar)
     ad        : panoda görünen ad
     yer       : nerede yapıldığı
     aciklama  : panoda görünen kısa açıklama
     saat      : [ilk, son] bu saatler arasında başlanabilir (0-24)
     sure      : kaç oyun saati sürer (1 oyun saati yaklaşık 2 dakika)
     ucret     : 1995 fiyatıyla ödeme (₺); her yıl %2 artar
     bahsis    : en fazla bu kadar bahşiş çıkabilir (₺, isteğe bağlı)
     beceri    : gelişen beceri: satis, pazarlik ya da yonetim
     puan      : gelişim puanı
     gunler    : yalnız bu günlerde (isteğe bağlı), ör. ['Cumartesi', 'Pazar']
     aylar     : yalnız bu aylarda (isteğe bağlı), ör. ['Haziran', 'Temmuz']
     sektor    : bu sektör şehre geldikten sonra (isteğe bağlı), ör. 'netkafe'
     bitince   : iş bitince çıkan cümle

   Denge: bir yevmiye yaklaşık 100-115 ₺. Günde iki ek iş en fazla
   yevmiye kadar ekler; dükkâna giden yolu kısaltır ama işin yerini tutmaz.
   ============================================================ */

LIMAN.ekisler = {
  gundeEnFazla: 2,
  panoda: 3,
  isler: [
    /* ---------- sabah ---------- */
    { id: 'gemi', ad: 'Gemi boşaltma', yer: 'Liman rıhtımı', aciklama: 'Sabah yanaşan şilepten çuval indir.',
      saat: [5, 11], sure: 5, ucret: 60, beceri: 'yonetim', puan: 4,
      bitince: 'Rıhtımda yüz çuval taşıdın. Sırtın ağrıyor ama cebin dolu.' },
    { id: 'hal', ad: 'Halde kasa taşıma', yer: 'Sanayi, sebze hali', aciklama: 'Sabahın köründe kasa indir, tezgâh kur.',
      saat: [3, 8], sure: 4, ucret: 45, beceri: 'pazarlik', puan: 4,
      bitince: 'Hal esnafı pazarlığın kuralını öğretti: önce kasanın dibine bak.' },
    { id: 'gazete', ad: 'Gazete dağıtımı', yer: 'Yeni Mahalle', aciklama: 'Liman Postası\'nı kapı kapı bırak.',
      saat: [4, 8], sure: 3, ucret: 30, bahsis: 10, beceri: 'satis', puan: 3, gunler: ['Pazar'],
      bitince: 'Manşeti herkesten önce okudun. Bakkal bir simit ısmarladı.' },
    { id: 'simit', ad: 'Simit tablası', yer: 'Çarşı, vapur iskelesi', aciklama: 'İşe gidenlere sıcak simit sat.',
      saat: [6, 10], sure: 3, ucret: 30, bahsis: 10, beceri: 'satis', puan: 3,
      bitince: 'Tabla iskelede boşaldı. Vapur düdüğü senin için çaldı sanki.' },
    { id: 'balik', ad: 'Balıkçı teknesi', yer: 'Liman, balıkçı barınağı', aciklama: 'Gece atılan ağları topla, kasalara diz.',
      saat: [4, 9], sure: 4, ucret: 50, beceri: 'yonetim', puan: 4,
      aylar: ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak', 'Şubat', 'Mart'],
      bitince: 'Ağlar bereketliydi. Reis bir torba balık verdi; akşam yemeği hazır.' },
    { id: 'firin', ad: 'Fırında hamur', yer: 'Çarşı, mahalle fırını', aciklama: 'Sabah ekmeği için gece hamur yoğur.',
      saat: [0, 4], sure: 4, ucret: 45, beceri: 'yonetim', puan: 4,
      bitince: 'İlk ekmek çıktı; mahallenin ilk müşterisi sendin.' },

    /* ---------- gündüz ---------- */
    { id: 'ilan', ad: 'El ilanı dağıtma', yer: 'Çarşı', aciklama: 'Yeni açılan dershanenin ilanlarını dağıt.',
      saat: [9, 16], sure: 3, ucret: 28, beceri: 'satis', puan: 3,
      bitince: 'Yüz ilan dağıttın, üç kişi gerçekten okudu. Reklam sabır işi.' },
    { id: 'fotokopi', ad: 'Fotokopici', yer: 'Kampüs', aciklama: 'Sınav haftası: ders notlarını çoğalt.',
      saat: [9, 17], sure: 4, ucret: 36, beceri: 'pazarlik', puan: 3,
      aylar: ['Kasım', 'Aralık', 'Ocak', 'Nisan', 'Mayıs', 'Haziran'],
      bitince: 'Makine iki kez kâğıt sıkıştırdı, üçüncüde sen ona sıkıştırdın. Öğrenciler sana borçlu.' },
    { id: 'kurye', ad: 'Kuryelik', yer: 'Çarşı, büro hanı', aciklama: 'Avukat bürosundan dosya taşı.',
      saat: [9, 15], sure: 3, ucret: 34, beceri: 'yonetim', puan: 3,
      bitince: 'Tapu, noter, banka: şehrin bütün kısayollarını öğrendin.' },
    { id: 'anten', ad: 'Anten tamiri', yer: 'Yeni Mahalle', aciklama: 'Çatıya çık, anteni maç saatine yetiştir.',
      saat: [10, 18], sure: 2, ucret: 30, bahsis: 10, beceri: 'yonetim', puan: 3,
      bitince: 'Görüntü karlıydı, şimdi pırıl pırıl. Ev sahibi çay ve kek ikram etti.' },
    { id: 'dondurma', ad: 'Kumsalda dondurma', yer: 'Sahil', aciklama: 'Sıcakta soğuk sat: kutu omzunda.',
      saat: [11, 16], sure: 5, ucret: 55, bahsis: 15, beceri: 'satis', puan: 4,
      aylar: ['Haziran', 'Temmuz', 'Ağustos'],
      bitince: 'Kutu boşaldı, kumsal doldu. Yazın Sahil\'de para var, aklında olsun.' },
    { id: 'rehber', ad: 'Turist rehberliği', yer: 'Sahil, deniz feneri', aciklama: 'Turistlere feneri ve çarşıyı gezdir.',
      saat: [10, 14], sure: 5, ucret: 65, bahsis: 20, beceri: 'pazarlik', puan: 5,
      aylar: ['Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül'],
      bitince: 'Üç kelime İngilizce, bol el kol hareketi. Turistler memnun, sen daha memnun.' },
    { id: 'kablo', ad: 'Kablo çekme', yer: 'Kampüs', aciklama: 'Yeni internet kafeye ağ kablosu döşe.',
      saat: [10, 18], sure: 4, ucret: 50, beceri: 'pazarlik', puan: 4, sektor: 'netkafe',
      bitince: 'Bilgisayarlar birbirini gördü, modem öttü. Bu işin geleceği var.' },
    { id: 'hat', ad: 'Hat kampanyası', yer: 'Çarşı', aciklama: 'GSM standına müşteri çek, broşür dağıt.',
      saat: [10, 17], sure: 4, ucret: 55, beceri: 'satis', puan: 4, sektor: 'gsm',
      bitince: 'Cep telefonunu ilk kez görenler kuyruk oldu. Kontör kartı diye bir şey var artık.' },

    /* ---------- akşam ve gece ---------- */
    { id: 'stadyum', ad: 'Stadyumda çekirdek', yer: 'Stadyum', aciklama: 'Maç günü tribünde çekirdek ve su sat.',
      saat: [13, 18], sure: 4, ucret: 45, bahsis: 15, beceri: 'satis', puan: 4, gunler: ['Çarşamba', 'Cumartesi', 'Pazar'],
      bitince: 'Ev sahibi kazandı, tribün coştu, çekirdekler bitti.' },
    { id: 'jeton', ad: 'Jeton bozma', yer: 'Kampüs, atari salonu', aciklama: 'Okul çıkışı kalabalığına jeton ver.',
      saat: [16, 20], sure: 3, ucret: 30, beceri: 'yonetim', puan: 3,
      bitince: 'Bir çocuk rekor kırdı, salon ayağa kalktı. Jetonlar tükendi.' },
    { id: 'dugun', ad: 'Düğün salonunda garson', yer: 'Yeni Mahalle, düğün salonu', aciklama: 'Pasta servisi, çay, bol bol "hoş geldiniz".',
      saat: [17, 21], sure: 5, ucret: 55, bahsis: 20, beceri: 'satis', puan: 4, gunler: ['Cuma', 'Cumartesi', 'Pazar'],
      bitince: 'Halayın ortasında tepsiyle döndün, tek bardak kırmadın.' },
    { id: 'kaset', ad: 'Kaset sarma', yer: 'Video kulübü', aciklama: 'Geri sarılmadan dönen kasetleri başa sar.',
      saat: [16, 23], sure: 3, ucret: 26, beceri: 'yonetim', puan: 3,
      bitince: 'Kırk kaset sardın. "Lütfen geri sarınız" yazısını sen astın.' },
    { id: 'lokanta', ad: 'Balık lokantası', yer: 'Sahil', aciklama: 'Akşam servisinde bulaşık ve masa.',
      saat: [18, 22], sure: 4, ucret: 40, bahsis: 10, beceri: 'yonetim', puan: 3,
      bitince: 'Şef tavanın sırrını fısıldadı: tava kızgın, balık kuru.' },
    { id: 'bekci', ad: 'Gece bekçiliği', yer: 'Sanayi, depolar', aciklama: 'Depoların önünde fener ve düdükle nöbet.',
      saat: [20, 24], sure: 6, ucret: 55, beceri: 'yonetim', puan: 4,
      bitince: 'Gece sakin geçti. Şafakla birlikte nöbeti devrettin.' },
    { id: 'taksi', ad: 'Durakta telsiz', yer: 'Çarşı, taksi durağı', aciklama: 'Gece telsizine bak, çağrıları dağıt.',
      saat: [19, 24], sure: 5, ucret: 45, beceri: 'pazarlik', puan: 4,
      bitince: 'Bütün gece "Merkez dinliyor" dedin. Şehrin gece haritası artık kafanda.' }
  ]
};
