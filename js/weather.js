// Open-Meteo hava kodlarının Türkçesi ve ikonları
(function () {
  const KOD = [
    [[0], 'Açık', 'w_gunes'], [[1], 'Az bulutlu', 'w_parcali'], [[2], 'Parçalı bulutlu', 'w_parcali'], [[3], 'Kapalı', 'w_bulut'],
    [[45, 48], 'Sisli', 'w_sis'], [[51, 53, 55, 56, 57], 'Çiseleme', 'w_yagmur'],
    [[61, 80], 'Hafif yağmurlu', 'w_yagmur'], [[63, 81], 'Yağmurlu', 'w_yagmur'], [[65, 82], 'Kuvvetli yağmur', 'w_yagmur'],
    [[66, 67], 'Dondurucu yağmur', 'w_yagmur'], [[71, 85], 'Hafif kar', 'w_kar'], [[73, 75, 77, 86], 'Karlı', 'w_kar'],
    [[95], 'Gök gürültülü sağanak', 'w_firtina'], [[96, 99], 'Dolu ihtimali, fırtına', 'w_firtina']
  ];
  function kod(c, isDay) {
    for (const [ks, ad, ic] of KOD) if (ks.includes(c)) return { ad, icon: (ic === 'w_gunes' && isDay === 0) ? 'w_ay' : ic };
    return { ad: '—', icon: 'w_bulut' };
  }
  window.Hava = { kod, ilBul: ad => (window.ILLER || []).find(i => i.ad === ad) || null };
})();
