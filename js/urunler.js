/* Tarla ürünleri: uygulamadaki ad ↔ TÜİK adı (verim modeli bu adı kullanır) ve grup.
   Defter, öneriler ve fiyat kayıtları aynı adları kullanır. */
'use strict';
// İzmir hal fiyatlarına göre (2016–2025, enflasyondan arındırılmış) fiyatı yıldan yıla ortalama %20'den fazla değişenler
const OYNAK = new Set(['Sarımsak', 'Kuru soğan', 'Beyaz lahana', 'Havuç', 'Patates']);
const URUNLER = [
  // [görünen ad, TÜİK adı, grup]
  ['Buğday (ekmeklik)', 'Buğday, Durum Buğdayı Hariç', 'tarla'],
  ['Buğday (makarnalık)', 'Durum Buğdayı', 'tarla'],
  ['Arpa', 'Arpa (Diğer)', 'tarla'],
  ['Yulaf', 'Yulaf', 'tarla'],
  ['Çavdar', 'Çavdar', 'tarla'],
  ['Tritikale', 'Triticale', 'tarla'],
  ['Dane mısır', 'Mısır', 'tarla'],
  ['Çeltik', 'Çeltik', 'tarla'],
  ['Ayçiçeği (yağlık)', 'Ayçiçeği Tohumu (Yağlık)', 'tarla'],
  ['Ayçiçeği (çerezlik)', 'Ayçiçeği Tohumu (Çerezlik)', 'tarla'],
  ['Aspir', 'Aspir Tohumu', 'tarla'],
  ['Kanola', 'Kanola Veya Kolza Tohumu', 'tarla'],
  ['Soya', 'Soya Fasulyesi', 'tarla'],
  ['Nohut', 'Nohut, Kuru', 'tarla'],
  ['Kırmızı mercimek', 'Mercimek, Kuru (Kırmızı)', 'tarla'],
  ['Yeşil mercimek', 'Mercimek, Kuru (Yeşil)', 'tarla'],
  ['Kuru fasulye', 'Fasulye, Kuru', 'tarla'],
  ['Şeker pancarı', 'Şeker Pancarı', 'tarla'],
  ['Pamuk (kütlü)', 'Pamuk, Çırçırlanmamış (Kütlü)', 'tarla'],
  ['Patates', 'Patates (Tatlı Patates Hariç)', 'sebze'],
  ['Kuru soğan', 'Soğan (Kuru)', 'sebze'],
  ['Sarımsak', 'Sarımsak (Kuru)', 'sebze'],
  ['Sofralık domates', 'Domates (Sofralık)', 'sebze'],
  ['Salçalık domates', 'Domates (Salçalık)', 'sebze'],
  ['Sivri biber', 'Biber (Sivri)', 'sebze'],
  ['Dolmalık biber', 'Biber (Dolmalık)', 'sebze'],
  ['Salçalık biber', 'Biber (Salçalık, Kapya)', 'sebze'],
  ['Patlıcan', 'Patlıcan', 'sebze'],
  ['Hıyar', 'Hıyar (Sofralık)', 'sebze'],
  ['Sakız kabağı', 'Kabak (Sakız)', 'sebze'],
  ['Taze fasulye', 'Fasulye, Taze', 'sebze'],
  ['Karpuz', 'Karpuz', 'sebze'],
  ['Kavun', 'Kavun', 'sebze'],
  ['Beyaz lahana', 'Lahana (Beyaz)', 'sebze'],
  ['Kıvırcık marul', 'Marul (Kıvırcık)', 'sebze'],
  ['Ispanak', 'Ispanak', 'sebze'],
  ['Havuç', 'Havuç', 'sebze'],
  ['Çilek', 'Çilek', 'sebze'],
  ['Kimyon', 'Kimyon, İşlenmemiş', 'nis'],
  ['Anason', 'Anason, İşlenmemiş', 'nis'],
  ['Çörek otu', 'Çörek Otu Tohumu', 'nis'],
  ['Lavanta', 'Lavanta', 'nis'],
  ['Silajlık mısır', 'Mısır (Slaj)', 'yem'],
  ['Yonca', 'Yonca (Yeşilot)', 'yem']
].map(([ad, tuik, grup]) => ({ ad, tuik, grup, oynak: OYNAK.has(ad) }));
// Eski ya da kısa adlar (defterde serbest yazılmış olabilir)
const URUN_ESKI = { 'buğday': 'Buğday (ekmeklik)', 'ayçiçeği': 'Ayçiçeği (yağlık)', 'mercimek': 'Kırmızı mercimek', 'soğan': 'Kuru soğan', 'domates': 'Sofralık domates',
  'biber': 'Sivri biber', 'marul': 'Kıvırcık marul', 'lahana': 'Beyaz lahana', 'mısır': 'Dane mısır', 'silaj': 'Silajlık mısır', 'kabak': 'Sakız kabağı', 'pamuk': 'Pamuk (kütlü)', 'fasulye': 'Kuru fasulye' };
function urunBul(ad) {
  const k = String(ad || '').trim().toLocaleLowerCase('tr');
  if (!k) return null;
  return URUNLER.find(u => u.ad.toLocaleLowerCase('tr') === k || u.tuik.toLocaleLowerCase('tr') === k) ||
    URUNLER.find(u => u.ad === URUN_ESKI[k]) || null;
}
