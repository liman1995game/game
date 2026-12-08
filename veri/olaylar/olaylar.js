window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   GERÇEK OLAYLAR
   Her satır bir olay. Sütunları dikey çizgiyle ( | ) ayır:

     TARİH | ADI | ETKİSİ | GAZETE MANŞETİ

   TARİH  oyun takvimine göre:  1999-12  (ayın başı)
                                1999-12-31  (belirli gün)
          Gerçek hayatta hangi güne denk geldiğini görmek için
          takvim.html sayfasını aç.

   ETKİSİ birden fazlaysa noktalı virgülle ayır. Örnekler:
     talep %72 30 hafta          bütün şehirde talep %72'ye düşer, 30 hafta sürer
     atari talep %150 6 hafta    sadece atari salonlarında talep %150 olur
     sahil talep %130 8 hafta    sadece Sahil'de talep %130 olur
     atari sahil talep %150 4 hafta   ikisi birden
     atari dalga %160 10 hafta   moda dalgası: hızla yükselir, yavaş söner
     faiz %48                    banka faizi yıllık %48 olur (sonraki faiz olayına kadar)
     kriz                        "Krizden sağ çıkan" madalyası için bu dönem kriz sayılır
     -                           etkisi yok, sadece gazete haberi

   Süre "hafta", "ay" ya da "yıl" olabilir (3 ay, 1 yıl gibi).
   Sektör adları: bufe, kahve, video, atari, netkafe, gsm
   Semt adları:   kampus, carsi, yeni, sanayi, sahil
   # ile başlayan satırlar not sayılır, oyun okumaz.

   Not: Geçmiş bir tarihe olay eklersen, o tarihi geçmiş
   oyuncularda çalışmaz; sadece henüz oraya varmamış dünyalarda olur.
   ============================================================ */

LIMAN.olaylarMetni = `
# TARİH     | ADI                          | ETKİSİ                                         | GAZETE MANŞETİ
1995-03     | Dövüş oyunu çılgınlığı       | atari dalga %150 10 hafta                      | Yeni dövüş oyunu çılgınlığı: atari salonlarında kuyruk!
1995-07     | Sıcak hava dalgası           | sahil talep %115 4 hafta; kahve talep %90 4 hafta | Termometre 40'ı gördü: herkes sahilde, sıcak kahveye kimse bakmıyor
1996-07     | Gişe rekortmeni kasette      | video dalga %150 6 hafta                       | Gişe rekortmeni film kasete çıktı: video kulüplerinde sıra var
1997-05     | Kanal sayısı arttı           | video talep %92 1 yıl                          | Evlere yeni kanallar geldi: video kulüplerinde hafif durgunluk
1998-10     | Dijital evcil hayvan modası  | gsm dalga %140 8 hafta                         | Dijital evcil hayvan modası: GSM bayilerinde kapış kapış
1999-12-20  | Y2K korkusu                  | netkafe talep %70 3 hafta                      | Y2K korkusu: bilgisayarlar çökecek mi? Net kafeler tedirgin
2000-03     | Online oyun çılgınlığı       | netkafe dalga %140 12 hafta                    | Online oyun çılgınlığı: net kafeler sabaha kadar açık
2001-02-21  | Kara Çarşamba krizi          | talep %72 30 hafta; faiz %48; kriz             | Kara Çarşamba: faizler uçtu, talep çöktü!
2001-09     | Faiz iniyor                  | faiz %30                                       | Merkez bankası faizi indirdi: kredi yeniden nefes aldı
2002-03     | Toparlanma                   | -                                              | Toparlanma başladı: esnaf yeniden kepenk açıyor
2002-06     | Futbol ateşi                 | kahve talep %125 4 hafta; bufe talep %115 4 hafta | Milli maç günü: kahvelerde ve büfelerde ayakta yer yok!
`;
