window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   MESAİ: İŞ YERİNDE BİR DURUM
   Sözleşmeli çalışırken her oyun günü çalıştığın dükkânda bir durum
   çıkar. Gün bitene kadar cevap verebilirsin; cevap vermezsen bir şey
   kaybetmezsin. Son altı durum tekrar etmez.

   olaylar     : durumların listesi
     id         : kısa ve benzersiz ad (sonradan değiştirme)
     sektor     : hangi sektörün dükkânında çıkar: kahve, bufe, video,
                  atari, netkafe, gsm ya da her yerde çıkması için 'hepsi'
     metin      : durum
     secenekler : iki ya da üç seçenek
       ad       : düğmede yazan
       para     : kasana eklenen ₺ (isteğe bağlı)
       beceri   : gelişen beceri: satis, pazarlik ya da yonetim (isteğe bağlı)
       puan     : gelişim puanı (isteğe bağlı)
       zam      : bu işteki maaşına yüzde kaç zam (isteğe bağlı)
       sonuc    : seçince çıkan cümle

   Denge: para küçük kalır (en çok 25 ₺); asıl ödül puan ve öğrenilen ders.
   ============================================================ */

LIMAN.mesai = {
  olaylar: [
    /* ---------- her yerde ---------- */
    { id: 'anahtar', sektor: 'hepsi', metin: 'Patron: "Yarın sabah dükkânı sen açar mısın? Anahtar sende kalsın."',
      secenekler: [
        { ad: 'Açarım', para: 20, beceri: 'yonetim', puan: 6, sonuc: 'Kepengi sen kaldırdın. Patron zarfa 20 ₺ koydu: "Güvenilir adamsın."' },
        { ad: 'Kusura bakma, olmaz', sonuc: 'Patron başını salladı: "Peki, başkasına sorarım."' } ] },
    { id: 'fazlapara', sektor: 'hepsi', metin: 'Bir müşteri 10 ₺ yerine 50 ₺ verdi, farkına varmadan çıkıp gidiyor.',
      secenekler: [
        { ad: 'Arkasından koş', beceri: 'satis', puan: 8, sonuc: 'Tam vapura binecekti. Teşekkür etti; ertesi gün iki arkadaşıyla geldi.' },
        { ad: 'Kasaya koy, patrona söyle', beceri: 'yonetim', puan: 4, sonuc: 'Patron parayı ayrı bir zarfa koydu: "Sahibi döner." Döndü de.' } ] },
    { id: 'cift', sektor: 'hepsi', metin: 'Vardiya arkadaşın gelemedi. Akşamı da sen çıkarır mısın?',
      secenekler: [
        { ad: 'Kalırım', para: 25, beceri: 'yonetim', puan: 5, sonuc: 'Çift vardiya yorucuydu ama mesai parası iyiydi.' },
        { ad: 'Bugün olmaz', sonuc: 'Dükkân bir saat erken kapandı. Kimse bir şey demedi.' } ] },
    { id: 'elektrik', sektor: 'hepsi', metin: 'Elektrikler kesildi! Akşam kalabalığı kapıda bekliyor.',
      secenekler: [
        { ad: 'Mum yak, devam et', para: 10, beceri: 'satis', puan: 6, sonuc: 'Mum ışığında servis müşterilerin hoşuna gitti. Biri bahşiş bıraktı.' },
        { ad: 'Kepengi indir', sonuc: 'Kayıp bir akşam. Elektrik gece yarısı geldi.' } ] },
    { id: 'zam', sektor: 'hepsi', metin: 'Patron bugün keyifli, hesaplar da iyi gitmiş. Zam konuşmanın tam zamanı olabilir.',
      secenekler: [
        { ad: 'Zam iste', zam: 3, beceri: 'pazarlik', puan: 6, sonuc: 'Patron hesap makinesine, sonra sana baktı: "Yüzde üç. Ama aramızda."' },
        { ad: 'Riske girme', sonuc: 'Sabır da bir yatırımdır, dedin kendine.' } ] },
    { id: 'denetim', sektor: 'hepsi', metin: 'Belediyeden denetim gelecekmiş. Patron telaşlı.',
      secenekler: [
        { ad: 'Dükkânı baştan temizle', beceri: 'yonetim', puan: 6, sonuc: 'Müfettiş parmağını rafta gezdirdi: tertemiz. Patron gururlu.' },
        { ad: 'Belgeleri düzenle', beceri: 'pazarlik', puan: 5, sonuc: 'Ruhsat, fatura, sigorta: hepsi dosyada. Denetim beş dakika sürdü.' } ] },
    { id: 'rakip', sektor: 'hepsi', metin: 'Karşıdaki rakip dükkânın sahibi seni çaya çağırdı.',
      secenekler: [
        { ad: 'Git, dinle', beceri: 'pazarlik', puan: 6, sonuc: 'Kirasını, cirosunu, derdini anlattı. Rakip de senin gibi biriymiş.' },
        { ad: 'Patronuna söyle', para: 10, beceri: 'yonetim', puan: 3, sonuc: 'Patron sevindi: "Sadık adamsın." Akşam bir tost ısmarladı.' } ] },
    { id: 'fis', sektor: 'hepsi', metin: 'Mali müşavir ay sonu fişleri için yardım istiyor.',
      secenekler: [
        { ad: 'Fişleri ayıkla', beceri: 'yonetim', puan: 7, sonuc: 'KDV\'nin nasıl işlediğini ilk kez anladın. Kendi dükkânında lazım olacak.' },
        { ad: 'Tezgâha dön', beceri: 'satis', puan: 4, sonuc: 'Müşteriler seni sordu. Tezgâh senin yerin.' } ] },

    /* ---------- kahve ---------- */
    { id: 'makine', sektor: 'kahve', metin: 'Kahve makinesi tıslıyor, buhar sızdırıyor.',
      secenekler: [
        { ad: 'Kendin bak', beceri: 'yonetim', puan: 7, sonuc: 'Contayı değiştirdin. Makine sana minnettar, patron da.' },
        { ad: 'Tamirciyi çağır', beceri: 'pazarlik', puan: 4, sonuc: 'Tamirci "yarın" dedi, sen "bugün" dedin. Bugün geldi.' } ] },
    { id: 'ogrenci', sektor: 'kahve', metin: 'Öğrenciler tek çayla dört saattir ders çalışıyor; masa boşalmıyor.',
      secenekler: [
        { ad: 'Bir şey deme', beceri: 'satis', puan: 6, sonuc: 'Ertesi hafta bütün sınıf geldi. Sadık müşteri böyle doğar.' },
        { ad: 'İkinci çayı getir', para: 8, beceri: 'satis', puan: 3, sonuc: 'İkinci çay hep içilir. Kasa da bunu sever.' } ] },
    { id: 'fal', sektor: 'kahve', metin: 'Bir müşteri fincanını kapattı: "Falıma bakar mısın?"',
      secenekler: [
        { ad: 'Bakarım', para: 10, beceri: 'satis', puan: 7, sonuc: 'Yol, para ve bir kısmet gördün. Müşteri her hafta gelmeye söz verdi.' },
        { ad: 'Ben bilmem', sonuc: 'Müşteri güldü: "Kimse bilmez zaten."' } ] },

    /* ---------- büfe ---------- */
    { id: 'ekmek', sektor: 'bufe', metin: 'Tost ekmeği öğlen bitti, kuyruk kapıya kadar.',
      secenekler: [
        { ad: 'Fırına koş', para: 10, beceri: 'yonetim', puan: 6, sonuc: 'İki çuval ekmekle döndün. Kuyruk alkışladı.' },
        { ad: '"Bitti" de', sonuc: 'Müşteriler karşı büfeye gitti. Stok, satışın yarısıdır.' } ] },
    { id: 'ayran', sektor: 'bufe', metin: 'Toptancı son kullanma tarihi yaklaşan ayranları yarı fiyatına vermek istiyor.',
      secenekler: [
        { ad: 'Taze olanı iste', beceri: 'pazarlik', puan: 7, sonuc: 'Taze ayranı aynı fiyata aldın. Toptancı söylendi ama verdi.' },
        { ad: 'Hiç alma', beceri: 'satis', puan: 4, sonuc: '"Müşteri sağlığı her şeyden önce," dedi patron. Haklıydı.' } ] },
    { id: 'derbi', sektor: 'bufe', metin: 'Akşam derbi var. Büfeye televizyon koyalım mı?',
      secenekler: [
        { ad: 'Koyalım', para: 15, beceri: 'satis', puan: 6, sonuc: 'Tostlar maç boyunca bitmedi. Gol sevinci bedava reklam.' },
        { ad: 'Gerek yok', sonuc: 'Herkes maçı karşıdaki kahvehanede izledi.' } ] },

    /* ---------- video ---------- */
    { id: 'gerisar', sektor: 'video', metin: 'Müşteri kaseti geri sarmadan getirdi. Kural: sarmayana 1 ₺ ceza.',
      secenekler: [
        { ad: 'Cezayı kes', beceri: 'yonetim', puan: 5, sonuc: 'Kural kuraldır. Müşteri homurdandı ama ödedi.' },
        { ad: 'Bu seferlik geç', beceri: 'satis', puan: 6, sonuc: 'Müşteri bir dahakine iki film birden kiraladı.' } ] },
    { id: 'gise', sektor: 'video', metin: 'Gişe filmi geldi, tek kaset var; bekleme listesi uzun.',
      secenekler: [
        { ad: 'Sırayla ver', beceri: 'yonetim', puan: 6, sonuc: 'Liste adil işledi, şikâyet çıkmadı.' },
        { ad: 'İkinci kaseti iste', beceri: 'pazarlik', puan: 6, sonuc: 'Dağıtımcıyla pazarlık ettin; ikinci kaset yarın geliyor.' } ] },
    { id: 'raf', sektor: 'video', metin: 'Raflar karışmış: korku, dram, çizgi film iç içe.',
      secenekler: [
        { ad: 'Hepsini düzenle', beceri: 'yonetim', puan: 7, sonuc: 'Türlere göre, yeni gelenler önde. Müşteriler aradığını buluyor.' },
        { ad: 'Müşterilere sor', beceri: 'satis', puan: 5, sonuc: 'Herkes favorisini söyledi; raflar artık mahallenin zevkine göre.' } ] },

    /* ---------- atari ---------- */
    { id: 'jetonmak', sektor: 'atari', metin: 'Jeton makinesi bozuldu, çocuklar sırada bekliyor.',
      secenekler: [
        { ad: 'Makineyi aç, bak', beceri: 'yonetim', puan: 7, sonuc: 'Sıkışan parayı çıkardın. Makine öksürdü, sonra çalıştı.' },
        { ad: 'Elle jeton ver', beceri: 'satis', puan: 5, sonuc: 'Bir saat boyunca insan jeton makinesi oldun.' } ] },
    { id: 'rekor', sektor: 'atari', metin: 'Bir çocuk rekor kırdı, adını ekrana yazmak istiyor.',
      secenekler: [
        { ad: 'Tebrik et, duvara as', beceri: 'satis', puan: 7, sonuc: 'Rekor kâğıdı duvara asıldı. Ertesi gün bütün okul rekor kırmaya geldi.' },
        { ad: 'İşine bak', sonuc: 'Çocuk adını üç harfle yazıp gitti.' } ] },
    { id: 'okul', sektor: 'atari', metin: 'Okul saatinde salonda önlüklü çocuklar var.',
      secenekler: [
        { ad: 'Okula gönder', beceri: 'yonetim', puan: 6, sonuc: 'Bir veli teşekküre geldi. Salonun adı mahallede temize çıktı.' },
        { ad: 'Görmezden gel', para: 10, sonuc: 'Kasa doldu ama müdür yardımcısı kapıdan baktı...' } ] },

    /* ---------- internet kafe ---------- */
    { id: 'sabaha', sektor: 'netkafe', metin: 'Bir müşteri sabaha kadar oyun oynadı, şimdi klavyenin üstünde uyuyor.',
      secenekler: [
        { ad: 'Uyandır, hesabı kapat', para: 10, beceri: 'yonetim', puan: 5, sonuc: 'On iki saatin hesabı tuttu. Müşteri gözlerini ovuşturarak ödedi.' },
        { ad: 'Üstüne ceket ört', beceri: 'satis', puan: 6, sonuc: 'Uyanınca bir saat daha yazdırdı. Sadakat paha biçilmez.' } ] },
    { id: 'virus', sektor: 'netkafe', metin: 'Bir bilgisayar virüs uyarısı veriyor; içinde yabancı bir disket var.',
      secenekler: [
        { ad: 'Format at', beceri: 'yonetim', puan: 7, sonuc: 'Bütün gece kurulum yaptın. Sabah makine tertemizdi.' },
        { ad: 'Kapıya uyarı as', beceri: 'pazarlik', puan: 4, sonuc: '"Disket takmak yasaktır" yazısı kapıda.' } ] },

    /* ---------- GSM ---------- */
    { id: 'kontor', sektor: 'gsm', metin: 'Kontör kartları bitti, müşteri ısrarlı.',
      secenekler: [
        { ad: 'Merkezden getir', para: 10, beceri: 'yonetim', puan: 6, sonuc: 'Koşarak getirdin; müşteri iki kart birden aldı.' },
        { ad: '"Yarın gel" de', sonuc: 'Müşteri karşıdaki bayiye gitti.' } ] },
    { id: 'stant', sektor: 'gsm', metin: 'Patron yeni hat kampanyası için sokakta stant açmak istiyor.',
      secenekler: [
        { ad: 'Standda dur', para: 15, beceri: 'satis', puan: 8, sonuc: 'Yirmi hat sattın. Herkes cebinde telefon istiyor.' },
        { ad: 'İçeride kal', sonuc: 'Stant boş kaldı, broşürler rüzgârda uçuştu.' } ] }
  ]
};
