/* Önizleme için ÖRNEK veriler. Gerçek veriler bağlandıkça bu dosya küçülecek ve sonunda silinecek. */
'use strict';
const SULAMA = [
  { id: 'kuru', ad: 'Kuru tarım (sulama yok)' },
  { id: 'salma', ad: 'Salma / karık' },
  { id: 'yagmurlama', ad: 'Yağmurlama' },
  { id: 'damla', ad: 'Damla' },
  { id: 'toprakalti', ad: 'Toprak altı damla' },
  { id: 'pivot', ad: 'Pivot / lineer' }
];
const sulamaAd = id => (SULAMA.find(s => s.id === id) || {}).ad || '—';

// Toprak analizi alanları: [anahtar, ad, birim, düşük sınır, yüksek sınır]
const TOPRAK = [
  ['Temel', [['ph', 'pH', '', 6.0, 8.0], ['om', 'Organik madde', '%', 2, 4], ['kirec', 'Kireç (CaCO₃)', '%', 1, 15], ['ec', 'Tuzluluk (EC)', 'dS/m', null, 2]]],
  ['Bünye', [['kum', 'Kum', '%'], ['silt', 'Silt', '%'], ['kil', 'Kil', '%']]],
  ['Ana besinler', [['n', 'Toplam azot (N)', '%', 0.1, 0.2], ['p', 'Fosfor (P)', 'ppm', 8, 25], ['k', 'Potasyum (K)', 'ppm', 150, 400]]],
  ['İkincil besinler', [['ca', 'Kalsiyum (Ca)', 'ppm', 1000, 5000], ['mg', 'Magnezyum (Mg)', 'ppm', 100, 500], ['na', 'Sodyum (Na)', 'ppm', null, 200]]],
  ['Mikro besinler', [['fe', 'Demir (Fe)', 'ppm', 4.5, 20], ['zn', 'Çinko (Zn)', 'ppm', 0.7, 5], ['mn', 'Mangan (Mn)', 'ppm', 1, 15], ['cu', 'Bakır (Cu)', 'ppm', 0.2, 5], ['b', 'Bor (B)', 'ppm', 0.5, 2]]]
];

// ---------- Seracılık ----------
const SERA = {
  tip: [
    ['plastik', 'Plastik örtülü sera'], ['cam', 'Cam sera'], ['polikarbonat', 'Polikarbonat sera'],
    ['yuksektunel', 'Yüksek tünel'], ['alcaktunel', 'Alçak tünel'], ['dikey', 'Dikey / kapalı ortam (bitki fabrikası)']
  ],
  ortam: [
    ['toprak', 'Topraklı'], ['torf', 'Topraksız · torf'], ['kokopit', 'Topraksız · kokopit (hindistan cevizi lifi)'], ['perlit', 'Topraksız · perlit'],
    ['kayayunu', 'Topraksız · kaya yünü'], ['nft', 'Hidroponik · NFT (besin filmi)'], ['dwc', 'Hidroponik · derin su (DWC)'], ['aeroponik', 'Aeroponik'], ['akuaponik', 'Akuaponik (balık + bitki)']
  ],
  isitma: [
    ['yok', 'Isıtma yok'], ['dogalgaz', 'Doğal gaz'], ['komur', 'Kömür'], ['odun', 'Odun / biyokütle'], ['fueloil', 'Fuel-oil / motorin'],
    ['jeotermal', 'Jeotermal'], ['elektrik', 'Elektrik / ısı pompası'], ['gunes', 'Güneş enerjisi destekli']
  ],
  sulama: [['damla', 'Damla'], ['fertigasyon', 'Damla + gübreli sulama (fertigasyon)'], ['kapalidevre', 'Kapalı devre (drenaj suyu geri kazanılır)'],
    ['nft', 'Besin filmi (NFT) / hidroponik'], ['ustten', 'Üstten yağmurlama / sisleme'], ['elle', 'Hortumla / elle']],
  havalandirma: [['dogal', 'Doğal (yan ve çatı pencereleri)'], ['fanped', 'Fan + ped serinletme'], ['sis', 'Sisleme'], ['karma', 'Karma']],
  donem: [['sonbahar', 'Sonbahar dikimi (Ağustos–Eylül → Ocak–Şubat hasat)'], ['ilkbahar', 'İlkbahar dikimi (Ocak–Şubat → Haziran–Temmuz hasat)'],
    ['tek', 'Tek uzun dönem (Ağustos → Haziran)'], ['yaz', 'Yaz / yayla seracılığı (Nisan → Ekim)']],
  urunler: ['Domates', 'Hıyar', 'Sivri biber', 'Dolmalık biber', 'Kapya biber', 'Patlıcan', 'Sakız kabak', 'Fasulye (taze)', 'Çilek', 'Marul', 'Roka', 'Kavun', 'Karpuz',
    'Kesme çiçek · gül', 'Kesme çiçek · karanfil', 'Kesme çiçek · krizantem', 'Saksı süs bitkisi', 'Fide üretimi', 'Mantar', 'Mikro filiz']
};
const seraAd = (liste, id) => ((SERA[liste] || []).find(x => x[0] === id) || [, '—'])[1];

// Analiz türleri: toprak, sulama suyu, besin çözeltisi (topraksız / gübreli sulama)
const ANALIZ_TUR = { toprak: 'Toprak', su: 'Sulama suyu', cozelti: 'Besin çözeltisi' };
const SU = [
  ['Temel', [['ph', 'pH', '', 6.5, 8.4], ['ec', 'Tuzluluk (EC)', 'dS/m', null, 0.75], ['tds', 'Toplam çözünmüş madde', 'mg/L', null, 450]]],
  ['Katyonlar', [['ca', 'Kalsiyum (Ca)', 'mg/L', null, 400], ['mg', 'Magnezyum (Mg)', 'mg/L', null, 60], ['na', 'Sodyum (Na)', 'mg/L', null, 70], ['k', 'Potasyum (K)', 'mg/L']]],
  ['Anyonlar', [['cl', 'Klorür (Cl)', 'mg/L', null, 140], ['so4', 'Sülfat (SO₄)', 'mg/L', null, 400], ['hco3', 'Bikarbonat (HCO₃)', 'mg/L', null, 500], ['no3', 'Nitrat (NO₃)', 'mg/L', null, 50]]],
  ['Diğer', [['b', 'Bor (B)', 'mg/L', null, 0.7], ['sar', 'Sodyum adsorpsiyon oranı (SAR)', '', null, 3]]]
];
const COZELTI = [
  ['Temel', [['ph', 'pH', '', 5.5, 6.5], ['ec', 'EC', 'dS/m', 2.0, 3.5]]],
  ['Ana besinler', [['no3', 'Nitrat azotu (NO₃-N)', 'ppm', 150, 250], ['nh4', 'Amonyum azotu (NH₄-N)', 'ppm', null, 20], ['p', 'Fosfor (P)', 'ppm', 40, 60], ['k', 'Potasyum (K)', 'ppm', 250, 400]]],
  ['İkincil besinler', [['ca', 'Kalsiyum (Ca)', 'ppm', 150, 250], ['mg', 'Magnezyum (Mg)', 'ppm', 40, 60], ['s', 'Kükürt (S)', 'ppm', 50, 120]]],
  ['Mikro besinler', [['fe', 'Demir (Fe)', 'ppm', 1, 3], ['mn', 'Mangan (Mn)', 'ppm', 0.5, 1], ['zn', 'Çinko (Zn)', 'ppm', 0.2, 0.5], ['cu', 'Bakır (Cu)', 'ppm', 0.05, 0.1], ['b', 'Bor (B)', 'ppm', 0.3, 0.6], ['mo', 'Molibden (Mo)', 'ppm', 0.03, 0.07]]]
];
const analizAlanlari = tur => tur === 'su' ? SU : tur === 'cozelti' ? COZELTI : TOPRAK;

// ---------- Hayvancılık ----------
// Hayvan grupları ve türler. Katsayılar ÖRNEK; gerçek değerler hayvan besleme kaynaklarından (ör. NRC tabloları, TAGEM) alınacak.
//   km: günlük kuru madde tüketimi (canlı ağırlığın %'si) · sut: litre süt başına ek kuru madde (kg)
//   kaba: yemin kaba yem payı · gubre: günlük taze gübre (canlı ağırlığın %'si) · olgun: ergin ağırlık (kg)
const HAYVAN = {
  gruplar: [['buyukbas', 'Büyükbaş'], ['kucukbas', 'Küçükbaş'], ['kanatli', 'Kanatlılar'], ['ari', 'Arıcılık'], ['diger', 'Diğer']],
  turler: {
    'Sığır': { grup: 'buyukbas', km: 2.4, sut: 0.33, kaba: 0.6, gubre: 7, olgun: 650, birim: 'baş' },
    'Manda': { grup: 'buyukbas', km: 2.3, sut: 0.4, kaba: 0.7, gubre: 7, olgun: 600, birim: 'baş' },
    'Koyun': { grup: 'kucukbas', km: 3.5, sut: 0.5, kaba: 0.7, gubre: 4, olgun: 65, birim: 'baş' },
    'Keçi': { grup: 'kucukbas', km: 4.0, sut: 0.5, kaba: 0.65, gubre: 4, olgun: 60, birim: 'baş' },
    'Tavuk (yumurtacı)': { grup: 'kanatli', sabit: 0.115, kaba: 0, gubreSabit: 0.12, olgun: 1.9, birim: 'adet' },
    'Tavuk (etlik)': { grup: 'kanatli', km: 7, kaba: 0, gubre: 5, olgun: 2.8, birim: 'adet' },
    'Hindi': { grup: 'kanatli', km: 5, kaba: 0, gubre: 4, olgun: 14, birim: 'adet' },
    'Kaz / ördek': { grup: 'kanatli', km: 5, kaba: 0.2, gubre: 4, olgun: 5, birim: 'adet' },
    'Bıldırcın': { grup: 'kanatli', sabit: 0.025, kaba: 0, gubreSabit: 0.02, olgun: 0.25, birim: 'adet' },
    'Arı': { grup: 'ari', kovan: true, birim: 'kovan' },
    'At / eşek': { grup: 'diger', km: 2.0, kaba: 0.8, gubre: 5, olgun: 400, birim: 'baş' },
    'Tavşan': { grup: 'diger', km: 5, kaba: 0.5, gubre: 4, olgun: 4, birim: 'baş' }
  },
  amac: ['Süt', 'Et (besi)', 'Damızlık', 'Yumurta', 'Bal', 'Yapağı / tiftik', 'İş / binek', 'Karma'],
  fiyat: { kaba: 4.5, kesif: 12.5, surup: 18 }, // TL / kg, örnek
  // Kategorilerin simgesi (kullanıcı değiştirebilir); grubun kendi simgesi yoksa bu kullanılır
  grupIkon: { buyukbas: 'inek', kucukbas: 'koyun', kanatli: 'tavuk', ari: 'ari', diger: 'at' }
};

const ORNEK = {
  tarlalar: [
    { id: 1, tur: 'tarla', ad: 'Ova tarlası', il: 'Konya', ilce: 'Çumra', dekar: 42, sulama: 'yagmurlama', merkez: [37.585, 32.785], aci: 12, urun: 'Ayçiçeği (2026)', toprakSet: 1,
      toprak: { tarih: '2025-09-14', lab: 'Konya Ticaret Borsası Toprak Lab.', ph: 7.9, om: 1.6, kirec: 12.4, ec: 0.9, kum: 28, silt: 34, kil: 38, n: 0.09, p: 6.2, k: 310, ca: 4200, mg: 380, na: 45, fe: 3.1, zn: 0.4, mn: 6.5, cu: 1.2, b: 0.9 } },
    { id: 2, tur: 'tarla', ad: 'Pınar yanı', il: 'Konya', ilce: 'Çumra', dekar: 18, sulama: 'damla', merkez: [37.571, 32.802], aci: -8, urun: 'Şeker pancarı (2026)', toprakSet: 2,
      toprak: { tarih: '2024-10-02', lab: 'İl Tarım Müdürlüğü', ph: 7.6, om: 2.2, kirec: 8.1, ec: 0.6, kum: 35, silt: 38, kil: 27, n: 0.12, p: 11.5, k: 280, ca: 3600, mg: 310, na: 30, fe: 4.8, zn: 0.9, mn: 7.2, cu: 1.5, b: 1.1 } },
    { id: 3, tur: 'tarla', ad: 'Tepe tarla', il: 'Konya', ilce: 'Çumra', dekar: 65, sulama: 'kuru', merkez: [37.603, 32.758], aci: 25, urun: 'Buğday (2026)', toprakSet: 3,
      toprak: { tarih: '2023-08-20', lab: '', ph: 8.1, om: 1.1, kirec: 18.5, ec: 1.4, kum: 22, silt: 36, kil: 42, n: 0.07, p: 4.8, k: 360, ca: 5600, mg: 420, na: 90, fe: 2.6, zn: 0.3, mn: 4.1, cu: 0.9, b: null } },
    { id: 4, tur: 'sera', ad: 'Cam sera', il: 'Konya', ilce: 'Çumra', dekar: 4, sulama: 'damla', merkez: [37.579, 32.771], aci: 0, urun: 'Domates (sonbahar 2026)', toprakSet: 5,
      sera: { tip: 'cam', ortam: 'kokopit', isitma: 'dogalgaz', havalandirma: 'karma', perde: true, co2: true, golge: true, bombus: true, donem: 'sonbahar' } },
    { id: 5, tur: 'sera', ad: 'Tünel sera', il: 'Konya', ilce: 'Çumra', dekar: 1.2, sulama: 'damla', merkez: [37.566, 32.79], aci: 5, urun: 'Hıyar (yaz 2026)', toprakSet: 4,
      sera: { tip: 'yuksektunel', ortam: 'toprak', isitma: 'yok', havalandirma: 'dogal', perde: false, co2: false, golge: false, bombus: false, donem: 'yaz' } }
  ],

  // İsimli toprak analizi setleri. null = girilmedi (hesaplara katılmaz).
  toprakSetleri: [
    { id: 1, tur: 'toprak', ad: 'Ova tarlası · Eylül 2025', tarih: '2025-09-14', lab: 'Konya Ticaret Borsası Toprak Lab.', tarla: 1, ortalama: false,
      d: { ph: 7.9, om: 1.6, kirec: 12.4, ec: 0.9, kum: 28, silt: 34, kil: 38, n: 0.09, p: 6.2, k: 310, ca: 4200, mg: 380, na: 45, fe: 3.1, zn: 0.4, mn: 6.5, cu: 1.2, b: 0.9 } },
    { id: 2, tur: 'toprak', ad: 'Pınar yanı · 2024', tarih: '2024-10-02', lab: 'İl Tarım Müdürlüğü', tarla: 2, ortalama: false,
      d: { ph: 7.6, om: 2.2, kirec: 8.1, ec: 0.6, kum: 35, silt: 38, kil: 27, n: 0.12, p: 11.5, k: 280, ca: 3600, mg: 310, na: 30, fe: 4.8, zn: 0.9, mn: 7.2, cu: 1.5, b: 1.1 } },
    { id: 3, tur: 'toprak', ad: 'Tepe tarla · eski analiz', tarih: '2023-08-20', lab: '', tarla: 3, ortalama: true,
      d: { ph: 8.1, om: 1.1, kirec: 18.5, ec: null, kum: null, silt: null, kil: null, n: null, p: 4.8, k: 360, ca: null, mg: null, na: null, fe: 2.6, zn: 0.3, mn: null, cu: null, b: null } },
    { id: 4, tur: 'su', ad: 'Kuyu suyu · Mayıs 2025', tarih: '2025-05-06', lab: 'DSİ Bölge Lab.', tarla: 5, ortalama: false,
      d: { ph: 7.8, ec: 1.1, tds: 700, ca: 95, mg: 38, na: 88, k: 6, cl: 150, so4: 120, hco3: 320, no3: 22, b: 0.4, sar: 2.1 } },
    { id: 5, tur: 'cozelti', ad: 'Domates besin çözeltisi · Kasım', tarih: '2026-11-15', lab: 'Kendi ölçümüm (EC/pH metre)', tarla: 4, ortalama: false,
      d: { ph: 6.1, ec: 2.8, no3: 190, nh4: 12, p: 45, k: 330, ca: 170, mg: 35, s: 80, fe: 1.8, mn: 0.6, zn: 0.3, cu: 0.07, b: 0.4, mo: null } }
  ],
  // İl ortalaması (toprak haritası, 0-30 cm). Yalnızca haritada bulunan değerler var.
  ilOrtalama: { il: 'Konya', d: { ph: 7.8, om: 1.4, kum: 30, silt: 37, kil: 33, n: 0.08 } },

  hatirlaticilar: [
    { id: 1, baslik: 'Don riski: Ova tarlası', zaman: 'Çarşamba 18:00', tekrar: 'Bir kez', tarla: 1, not: 'Gece −2° bekleniyor. Fideleri kontrol et.', acik: true, tur: 'don' },
    { id: 2, baslik: 'İlaçlama: Pınar yanı', zaman: 'Pazartesi 07:00', tekrar: 'Bir kez', tarla: 2, not: 'Rüzgâr düşük, yağış yok.', acik: true, tur: 'ilac' },
    { id: 3, baslik: 'Damla hattı filtresini temizle', zaman: 'Her pazar 09:00', tekrar: 'Her hafta', tarla: 2, not: '', acik: true, tur: 'genel' },
    { id: 5, baslik: 'Cam sera: gece ısıtma kontrolü', zaman: 'Her gün 21:00', tekrar: 'Her gün', tarla: 4, not: 'İç sıcaklık 12°\'nin altına inmesin.', acik: true, tur: 'don' },
    { id: 6, baslik: 'Cam sera: bombus kovanını değiştir', zaman: '28 Kasım 09:00', tekrar: 'Her 6 hafta', tarla: 4, not: '', acik: true, tur: 'genel' },
    { id: 7, baslik: 'Cam sera: besin çözeltisi EC/pH ölç', zaman: 'Her gün 08:00', tekrar: 'Her gün', tarla: 4, not: 'Hedef EC 2,5–3,0 · pH 5,8–6,2', acik: true, tur: 'sulama' },
    { id: 4, baslik: 'Toprak analizi yaptır', zaman: '1 Ağustos 2026 10:00', tekrar: 'Her yıl', tarla: 3, not: 'Tepe tarlanın analizi eski ve eksik.', acik: false, tur: 'genel' }
  ],

  oneriler: {
    tarla: 1,
    hedefNot: 'Yem bitkilerinde en yüksek verim, diğer ürünlerde en yüksek kâr hedeflenir.',
    top: [
      { urun: 'Şeker pancarı', verim: 6800, fiyat: 3.10, maliyet: 12400, neden: 'Tarlan sulanıyor ve killi-tınlı toprak pancarı seviyor. Bu fiyatla dekar başına en yüksek kâr bunda.' },
      { urun: 'Dane mısır', verim: 1150, fiyat: 11.50, maliyet: 7900, neden: 'Yağmurlama sulamayla Çumra\'da yüksek verim alınıyor. Pancar kotan yoksa en iyi seçenek.' },
      { urun: 'Nohut', verim: 230, fiyat: 38.00, maliyet: 5200, neden: 'Maliyeti düşük, geçen yıl ayçiçeği ekildiği için ekim nöbetine de uygun. Toprağına azot bırakır.' }
    ],
    digerleri: [
      { urun: 'Ayçiçeği', verim: 380, fiyat: 24.00, maliyet: 4600, not: 'Geçen yıl ekildi, üst üste ekmek önerilmez' },
      { urun: 'Buğday', verim: 620, fiyat: 13.20, maliyet: 4300, not: 'Çinko düşük: çinkolu gübre gerekir' },
      { urun: 'Arpa', verim: 560, fiyat: 11.40, maliyet: 3800 },
      { urun: 'Patates', verim: 4100, fiyat: 7.50, maliyet: 24500, not: 'Yüksek maliyet ve pazar riski' },
      { urun: 'Kuru fasulye', verim: 290, fiyat: 62.00, maliyet: 11800 }
    ],
    yem: [
      { urun: 'Silajlık mısır', verim: 6400, birim: 'kg yeşil ot/da' },
      { urun: 'Yonca', verim: 1600, birim: 'kg kuru ot/da (yıllık)' },
      { urun: 'Fiğ + arpa', verim: 2900, birim: 'kg yeşil ot/da' }
    ],
    uyarilar: [
      'Toprakta çinko düşük (0,4 ppm). Tahıllarda çinkolu gübre kullanılmalı.',
      'Kireç yüksek (%12,4): demir eksikliği sararmasına dikkat.'
    ]
  },

  hayvanlar: [
    { id: 1, ad: 'Süt inekleri', ikon: 'sut', tur: 'Sığır', irk: 'Holstein', sayi: 18, yas: '3–6 yıl', agirlik: 620, amac: 'Süt', sut: 24, artis: 0, hedef: null },
    { id: 2, ad: 'Buzağılar', tur: 'Sığır', irk: 'Holstein', sayi: 9, yas: '2–5 aylık', agirlik: 110, amac: 'Damızlık', artis: 0.75, hedef: 450 },
    { id: 3, ad: 'Besi danaları', ikon: 'et', tur: 'Sığır', irk: 'Simental', sayi: 12, yas: '10–14 aylık', agirlik: 380, amac: 'Et (besi)', artis: 1.3, hedef: 620, not: 'Hedef ağırlıkta satılacak' },
    { id: 4, ad: 'Koyunlar', tur: 'Koyun', irk: 'Akkaraman', sayi: 60, yas: '2–5 yıl', agirlik: 58, amac: 'Karma', artis: 0, hedef: null },
    { id: 5, ad: 'Kuzular', tur: 'Koyun', irk: 'Akkaraman', sayi: 38, yas: '1–3 aylık', agirlik: 18, amac: 'Et (besi)', artis: 0.25, hedef: 45, not: 'Hedef ağırlıkta satılacak' },
    { id: 6, ad: 'Süt keçileri', tur: 'Keçi', irk: 'Saanen', sayi: 14, yas: '2–6 yıl', agirlik: 60, amac: 'Süt', sut: 2.5, artis: 0, hedef: null },
    { id: 7, ad: 'Yumurta tavukları', ikon: 'yumurta', tur: 'Tavuk (yumurtacı)', irk: 'Atak-S', sayi: 250, yas: '30–60 haftalık', agirlik: 1.8, amac: 'Yumurta', artis: 0, hedef: null, yumurta: 0.85 },
    { id: 8, ad: 'Hindiler', ikon: 'hindi', tur: 'Hindi', irk: 'Bronz', sayi: 20, yas: '8–12 haftalık', agirlik: 4.5, amac: 'Et (besi)', artis: 0.09, hedef: 12 },
    { id: 9, ad: 'Arılık', tur: 'Arı', irk: 'Kafkas', sayi: 30, yas: '', agirlik: null, amac: 'Bal', artis: 0, hedef: null, besleme: false, bal: 15 },
    { id: 10, ad: 'Atlar', tur: 'At / eşek', irk: '', sayi: 2, yas: '8–12 yıl', agirlik: 420, amac: 'İş / binek', artis: 0, hedef: null }
  ],

  // Hayvansal ürün kayıtları (aylık toplam ya da tek satış). En yeni en üstte.
  hayvansal: [
    { ay: '2026-11', grup: 1, urun: 'Süt', miktar: 12960, birim: 'L', fiyat: 16.5, nereye: 'Süt toplama merkezi' },
    { ay: '2026-11', grup: 7, urun: 'Yumurta', miktar: 6400, birim: 'adet', fiyat: 4.2, nereye: 'Pazar / doğrudan' },
    { ay: '2026-11', grup: 6, urun: 'Süt', miktar: 1050, birim: 'L', fiyat: 22, nereye: 'Peynirci' },
    { ay: '2026-10', grup: 1, urun: 'Süt', miktar: 13200, birim: 'L', fiyat: 16.0, nereye: 'Süt toplama merkezi' },
    { ay: '2026-10', grup: 7, urun: 'Yumurta', miktar: 6550, birim: 'adet', fiyat: 4.0, nereye: 'Pazar / doğrudan' },
    { ay: '2026-09', grup: 1, urun: 'Süt', miktar: 13650, birim: 'L', fiyat: 15.5, nereye: 'Süt toplama merkezi' },
    { ay: '2026-09', grup: 5, urun: 'Canlı hayvan satışı', miktar: 1710, birim: 'kg', fiyat: 210, nereye: 'Hayvan pazarı', not: '38 kuzu' },
    { ay: '2026-08', grup: 9, urun: 'Bal', miktar: 450, birim: 'kg', fiyat: 420, nereye: 'Doğrudan', not: 'Süzme çiçek balı' },
    { ay: '2026-08', grup: 1, urun: 'Süt', miktar: 14100, birim: 'L', fiyat: 15.0, nereye: 'Süt toplama merkezi' },
    { ay: '2026-07', grup: 1, urun: 'Süt', miktar: 14400, birim: 'L', fiyat: 15.0, nereye: 'Süt toplama merkezi' },
    { ay: '2026-06', grup: 4, urun: 'Yapağı', miktar: 180, birim: 'kg', fiyat: 35, nereye: 'Tüccar' },
    { ay: '2026-06', grup: 1, urun: 'Süt', miktar: 14250, birim: 'L', fiyat: 14.5, nereye: 'Süt toplama merkezi' }
  ],

  seraOnerileri: {
    isitmaNot: 'Çumra\'da sonbahar dikiminde (Ekim–Mart) gece en düşük ortalama −2°. Serayı 12°\'de tutmak için dekar başına yaklaşık 85.000 TL doğal gaz gerekir.',
    top: [
      { urun: 'Domates', verim: 14000, fiyat: 18.0, maliyet: 120000, isitma: 85000, neden: 'Kış hasadında hal fiyatı yüksek; cam seran ve kokopit ortamın domates için uygun.' },
      { urun: 'Sivri biber', verim: 7500, fiyat: 28.0, maliyet: 110000, isitma: 75000, neden: 'Domatesten daha az ısıtma ister; fiyatı kışın yüksek seyreder.' },
      { urun: 'Patlıcan', verim: 9000, fiyat: 16.0, maliyet: 95000, isitma: 80000, neden: 'Sıcak sever; ısıtma maliyeti kârı daraltıyor ama pazar riski düşük.' }
    ],
    digerleri: [
      { urun: 'Hıyar', verim: 12000, fiyat: 14.0, maliyet: 90000, isitma: 70000, not: 'Kısa sürede iki ürün alınabilir' },
      { urun: 'Çilek', verim: 3500, fiyat: 70.0, maliyet: 150000, isitma: 55000, not: 'Topraksız askılı sisteme uygun', neden: 'Kokopitli askılı sistemde iyi verir; kış çileğinin fiyatı yüksek, ama işçilik çok.' },
      { urun: 'Marul', verim: 4500, fiyat: 12.0, maliyet: 40000, isitma: 30000, not: 'Az ısıtma ister, yılda 3–4 hasat' },
      { urun: 'Kesme çiçek · krizantem', verim: 35, fiyat: 4500, maliyet: 110000, isitma: 60000, not: 'Verim bin dal/da, fiyat TL/bin dal' }
    ]
  },

  fiyatlar: [
    { urun: 'Buğday', internet: 13.20, kaynak: 'Konya Ticaret Borsası', tarih: '21 Kas', benim: null },
    { urun: 'Arpa', internet: 11.40, kaynak: 'Konya Ticaret Borsası', tarih: '21 Kas', benim: null },
    { urun: 'Dane mısır', internet: 11.50, kaynak: 'TMO alım fiyatı', tarih: '15 Kas', benim: 11.20 },
    { urun: 'Ayçiçeği', internet: 24.00, kaynak: 'Konya Ticaret Borsası', tarih: '21 Kas', benim: null },
    { urun: 'Şeker pancarı', internet: 3.10, kaynak: 'Türkşeker', tarih: 'Eyl', benim: null },
    { urun: 'Nohut', internet: 38.00, kaynak: 'Konya Ticaret Borsası', tarih: '20 Kas', benim: 36.50 },
    { urun: 'Kuru fasulye', internet: 62.00, kaynak: 'Hal fiyatı (ortalama)', tarih: '20 Kas', benim: null },
    { urun: 'Patates', internet: 7.50, kaynak: 'Hal fiyatı (ortalama)', tarih: '21 Kas', benim: null }
  ],

  gecmis: [
    { yil: 2026, tarla: 4, urun: 'Domates', donem: 'İlkbahar dikimi', dekar: 4, verim: 14250, beklenen: 14000, sulama: 'damla', gubre: 'Gübreli sulama (çözelti)', fiyat: 15.71,
      hasatlar: [['2026-04-08', 3800, 26.5], ['2026-04-22', 6900, 22.0], ['2026-05-06', 8400, 18.5], ['2026-05-20', 9100, 15.0], ['2026-06-03', 8700, 14.0], ['2026-06-17', 7600, 12.5], ['2026-07-01', 6200, 11.0], ['2026-07-15', 6300, 10.5]] },
    { yil: 2026, tarla: 5, urun: 'Hıyar', donem: 'Yaz', dekar: 1.2, verim: 11790, beklenen: 12000, sulama: 'damla', gubre: '15-15-15 + gübreli sulama', fiyat: 12.49,
      hasatlar: [['2026-05-12', 1100, 19.0], ['2026-05-26', 2300, 15.5], ['2026-06-09', 2700, 12.0], ['2026-06-23', 2600, 10.5], ['2026-07-07', 2400, 10.0], ['2026-07-21', 2100, 11.5], ['2026-08-04', 950, 13.0]] },
    { yil: 2025, tarla: 1, urun: 'Ayçiçeği', dekar: 42, verim: 365, beklenen: 380, sulama: 'yagmurlama', gubre: 'DAP 20 kg/da, Üre 15 kg/da', fiyat: 23.10 },
    { yil: 2025, tarla: 2, urun: 'Dane mısır', dekar: 18, verim: 1210, beklenen: 1150, sulama: 'damla', gubre: '20-20-0 30 kg/da, Üre 35 kg/da', fiyat: 10.40 },
    { yil: 2025, tarla: 3, urun: 'Arpa', dekar: 65, verim: 310, beklenen: 290, sulama: 'kuru', gubre: 'DAP 12 kg/da', fiyat: 10.10 },
    { yil: 2024, tarla: 1, urun: 'Buğday', dekar: 42, verim: 590, beklenen: 620, sulama: 'yagmurlama', gubre: 'DAP 20 kg/da, Üre 25 kg/da', fiyat: 11.30 },
    { yil: 2024, tarla: 2, urun: 'Şeker pancarı', dekar: 18, verim: 6350, beklenen: 6800, sulama: 'damla', gubre: '15-15-15 40 kg/da', fiyat: 2.60 },
    { yil: 2024, tarla: 3, urun: 'Buğday', dekar: 65, verim: 280, beklenen: 300, sulama: 'kuru', gubre: 'DAP 10 kg/da, AN 15 kg/da', fiyat: 11.30 },
    { yil: 2023, tarla: 1, urun: 'Şeker pancarı', dekar: 42, verim: 6100, beklenen: 6500, sulama: 'salma', gubre: '15-15-15 40 kg/da', fiyat: 2.10 },
    { yil: 2023, tarla: 3, urun: 'Nadas', dekar: 65, verim: null, sulama: 'kuru', gubre: '', fiyat: null }
  ],

  maliyet: [
    ['2026-01-12', 'gider', 'Gübre', 18400, 'Genel'], ['2026-02-03', 'gider', 'Mazot', 9600, 'Genel'], ['2026-03-18', 'gider', 'Tohum', 21000, 'Ova tarlası'],
    ['2026-03-22', 'gider', 'İşçilik', 6000, 'Ova tarlası'], ['2026-04-10', 'gider', 'Gübre', 12600, 'Pınar yanı'], ['2026-04-28', 'gider', 'İlaç', 7400, 'Ova tarlası'],
    ['2026-05-15', 'gider', 'Elektrik', 8200, 'Pınar yanı'], ['2026-06-09', 'gider', 'Su ve sulama', 5400, 'Ova tarlası'], ['2026-06-30', 'gider', 'Elektrik', 11300, 'Ova tarlası'],
    ['2026-07-14', 'gider', 'Makine bakım ve onarım', 14500, 'Genel'], ['2026-07-25', 'gelir', 'Hasat satışı', 61800, 'Tepe tarla'], ['2026-08-20', 'gider', 'Mazot', 13200, 'Genel'],
    ['2026-09-28', 'gelir', 'Hasat satışı', 154000, 'Ova tarlası'], ['2026-10-16', 'gelir', 'Hasat satışı', 172500, 'Pınar yanı'], ['2026-10-30', 'gider', 'Arazi kirası', 30000, 'Tepe tarla'],
    ['2026-11-08', 'gider', 'Tohum', 16900, 'Tepe tarla'],
    ['2026-01-20', 'gider', 'Isıtma yakıtı', 42000, 'Cam sera'], ['2026-02-18', 'gider', 'Isıtma yakıtı', 36500, 'Cam sera'], ['2026-02-05', 'gider', 'Fide', 30000, 'Cam sera'],
    ['2026-02-10', 'gider', 'Bombus arısı', 4800, 'Cam sera'], ['2026-03-01', 'gider', 'İpleme ve askı', 3600, 'Cam sera'], ['2026-04-12', 'gider', 'Örtü malzemesi', 18500, 'Tünel sera'],
    ['2026-07-20', 'gelir', 'Hasat satışı', 895550, 'Cam sera'], ['2026-08-10', 'gelir', 'Hasat satışı', 176750, 'Tünel sera']
  ].map(([tarih, tur, kat, tutar, yer], i) => ({ id: i + 1, tarih, tur, kat, tutar, yer })),

  hava: (() => {
    const today = new Date(); const g = [];
    const tmx = [12, 13, 9, 6, 4, 8, 11], tmn = [3, 4, 1, -2, -4, -1, 2], r = [0, 0, 4.5, 1.2, 0, 0, 0], k = [1, 2, 63, 61, 0, 1, 2], w = [8, 11, 22, 15, 6, 9, 12];
    for (let i = 0; i < 7; i++) { const d = new Date(today); d.setDate(d.getDate() + i); g.push({ tarih: d, max: tmx[i], min: tmn[i], yagis: r[i], kod: k[i], ruzgar: w[i] }); }
    const s30 = []; for (let i = 29; i >= 0; i--) { const d = new Date(today); d.setDate(d.getDate() - i); const base = 14 - (29 - i) * 0.2;
      s30.push({ tarih: d, max: Math.round(base + 4 * Math.sin(i / 2.3)), min: Math.round(base - 9 + 3 * Math.sin(i / 3.1)), yagis: [3, 9, 14, 21, 22, 27].includes(i) ? [2.4, 6.8, 1.1, 12.5, 3.2, 0.8][[3, 9, 14, 21, 22, 27].indexOf(i)] : 0 }); }
    // Son 5 yılın günlük örnek serisi (Konya benzeri mevsim döngüsü, sabit tohumlu rastgelelik)
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const RAIN_P = [.30, .28, .30, .30, .25, .15, .05, .04, .08, .18, .22, .30];
    const gecmis = [];
    for (let i = 5 * 365; i >= 1; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
      const ort = 11.5 - 12 * Math.cos(2 * Math.PI * (doy - 15) / 365) + (rnd() - .5) * 6;
      const yag = rnd() < RAIN_P[d.getMonth()] ? Math.round((0.5 + rnd() * rnd() * 14) * 10) / 10 : 0;
      gecmis.push({ tarih: d, max: Math.round(ort + 6.5 + rnd() * 2), min: Math.round(ort - 7 - rnd() * 2), yagis: yag });
    }
    return { gunler: g, son30: gecmis.slice(-30), gecmis };
  })()
};

// Kullanıcının kendi verisi olan bölümler. "Örnek verileri göster" kapalıyken boş gelir
// (yeni kullanıcı uygulamayı böyle görür). Gerçek kayıt gelince bu bölümler veritabanından dolacak.
const KULLANICI_VERISI = ['tarlalar', 'toprakSetleri', 'hatirlaticilar', 'gecmis', 'hayvansal', 'maliyet', 'hayvanlar', 'oneriler', 'seraOnerileri'];
const ORNEK_DOLU = JSON.parse(JSON.stringify(Object.fromEntries(KULLANICI_VERISI.map(k => [k, ORNEK[k]]))));
let ORNEK_ACIK = true;
function ornekVeri(acik) {
  ORNEK_ACIK = !!acik;
  for (const k of KULLANICI_VERISI) {
    if (acik) ORNEK[k] = JSON.parse(JSON.stringify(ORNEK_DOLU[k]));
    // Kapalıyken: gerçek kayıtlar (veri.js). Öneriler model bağlanınca hesaplanacak; şimdilik boş.
    else ORNEK[k] = typeof VERI !== 'undefined' && VERI[k] ? VERI[k] : (Array.isArray(ORNEK_DOLU[k]) ? [] : {});
  }
}
