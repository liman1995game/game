window.LIMAN = window.LIMAN || {};   // bu satıra dokunma

/* ============================================================
   KİŞİSEL GELİŞİM
   Kasıtlı olarak yüzeysel tutuldu. Puanlar ve bilgi defteri bu
   tarayıcıda saklanır ve sezonlar boyunca seninle gelir.
   Etkiler küçük tutuldu: en üst seviyede bile %5 civarı. Yeni
   sezona herkes eşite yakın başlar.

   esikler     : seviye 1, 2, 3, 4, 5 için gereken toplam puan
   beceriler   : üç beceri ve ne işe yaradıkları
   puanlar     : hangi davranış kaç puan verir
   isBecerisi  : sözleşmeli çalışılan sektörün geliştirdiği beceri
   unvanlar    : [toplam seviye, unvan]; profil kartında görünür
   ============================================================ */

LIMAN.gelisim = {
  esikler: [100, 250, 450, 700, 1000],
  beceriler: [
    { id: 'satis', ad: 'Satış', aciklama: 'Her seviye: dükkânların müşteriye %1 daha ucuz gelir.' },
    { id: 'pazarlik', ad: 'Pazarlık', aciklama: 'Her seviye: tedarik maliyetin %1 düşer.' },
    { id: 'yonetim', ad: 'Yönetim', aciklama: 'Her seviye: ölçek giderin %4 düşer, sözleşmeli maaşın %2 artar.' }
  ],
  puanlar: {
    isHaftasi: 25,     // sözleşmeli çalışılan her tam hafta
    yeniSektor: 50,    // ilk kez çalışılan sektör (bilgi defterine yeni sayfa)
    karliSube: 8,      // kâr eden her dükkân, her hafta (Satış)
    subeYonetimi: 4,   // yönetilen her dükkân, her hafta (Yönetim)
    sozlesme: 15,      // imzalanan tedarik sözleşmesi (Pazarlık)
    ihale: 30          // alınan ihale (Pazarlık)
  },
  isBecerisi: { kahve: 'satis', bufe: 'satis', video: 'yonetim', atari: 'yonetim', netkafe: 'pazarlik', gsm: 'pazarlik' },
  unvanlar: [[0, 'Çırak'], [2, 'Kalfa'], [5, 'Usta'], [8, 'Esnaf'], [11, 'Patron'], [14, 'Holding Baba']]
};
