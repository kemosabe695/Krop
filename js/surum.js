/* Sürüm notları (Ayarlar'da son 3 sürüm gösterilir). Kullanıcının fark edeceği değişiklikler, kullanıcının diliyle yazılır.
   Kural: kullanıcı söyleyene kadar ana sürüm 0.1 kalır; her geliştirmede son sayı bir artar (0.1.1, 0.1.2 …).
   Yeni sürümde package.json "version" alanını da artır ve en üste bir kayıt ekle. */
window.SURUM_NOTLARI = [
  { surum: '0.1.21', tarih: '2026-11-26', notlar: [
    'Taşınabilir sürüm bilgisayarın kendi diskinde (ör. masaüstünde) çalışırken kapatınca arka planda kalır ve hatırlatıcılar gelir; Windows açılışında başlatma da seçilebilir',
    'USB bellekten çalışırken eskisi gibi kapatınca tamamen çıkar'
  ] },
  { surum: '0.1.20', tarih: '2026-11-26', notlar: [
    'Krop+ artık kendi logosuyla: yapraklı K ve artı',
    'Yeni logo program simgesinde, görev çubuğunda, sistem tepsisinde, giriş ekranında ve üst çubukta'
  ] },
  { surum: '0.1.19', tarih: '2026-11-26', notlar: [
    'Niş ürünlerde dekar başına kâr hesabı: safran, aspir, lavanta, çörek otu, kapari, aronya, maviyemiş ve şerbetçiotu için',
    'Çok yıllık ürünlerde kuruluş gideri, ürünsüz ilk yıllar ve masrafın kaçıncı yılda geri döneceği hesaplanır',
    'Aspir, lavanta ve çörek otunda verim, tarlanın ilçesi için TÜİK verilerinden gelir',
    'Nadir baharatların üretildiği iller artık haritada gösteriliyor'
  ] },
  { surum: '0.1.18', tarih: '2026-11-26', notlar: [
    'Ekin önerileri örnek veriler açıkken de gerçek hesapla çalışıyor; sulama ve toprak analizi seçimleri sonucu değiştiriyor',
    'Toprak analizinde organik madde, azot, fosfor, potasyum, kireç ve bünye (kil/kum) de hesaba katılıyor; değer değiştikçe tahmin kademeli değişir',
    'Sulama yöntemi ürüne göre etkiliyor (ör. sebzede damla daha çok kazandırır, yağmurlama yaprak hastalığı riskini artırır)',
    'Sayfanın üstünde seçimlerinin kaç ürünü nasıl etkilediği yazıyor'
  ] },
  { surum: '0.1.17', tarih: '2026-11-23', notlar: [
    'Ekin önerilerinde güncel fiyatlar: tarla ürünleri ticaret borsalarından, sebzeler İzmir halinden günde bir kez gelir',
    'Kendi fiyatını yazmadığın üründe kâr internet fiyatıyla hesaplanır; giderini yazman yeterli',
    'Fiyatı yıldan yıla çok değişen ürünler (sarımsak, soğan, patates, havuç, lahana) işaretlendi'
  ] },
  { surum: '0.1.16', tarih: '2026-11-23', notlar: [
    'Ekin önerileri gerçek verilerle çalışıyor: her tarla için ürünlerin beklenen verimi, olası aralığı ve tahminin güvenilirliği',
    'Kendi fiyatını ve giderini yazdığın ürünler dekar başına kâra göre sıralanır',
    'Sulama yöntemi, önceki ürün ve toprak analizin tahmini düzeltir; tarlanın hasatlarını Defter\'e yazdıkça tahmin tarlana göre düzelir',
    '"Bu ürünü ekiyorum" ile ürün, beklenen verimiyle Defter\'e eklenir'
  ] },
  { surum: '0.1.15', tarih: '2026-11-23', notlar: [
    'Krop+ güncellendiğinde, tepside çalışan eski sürüm yeniden açılırken kendiliğinden yenisiyle değiştirilir'
  ] },
  { surum: '0.1.14', tarih: '2026-11-23', notlar: [
    'Genel bakışta örnek verileri tek tıkla açıp kapatabilirsin',
    'Tarlalara eğim ve yamacın baktığı yön eklendi; sınırı çizilmiş tarlada eğim haritadan hesaplanabiliyor',
    'Niş ürünler yenilendi: lavanta, çörek otu, kapari, aronya, maviyemiş ve şerbetçiotu eklendi, yaygın ürünler çıkarıldı'
  ] },
  { surum: '0.1.13', tarih: '2026-11-22', notlar: [
    'Hatırlatıcılar Krop+ kapalıyken de gelir: kapatınca program saatin yanındaki tepside çalışmaya devam eder',
    'İstersen Krop+ Windows açılınca arka planda başlar; ikisi de Ayarlar → Bildirimler\'den değiştirilebilir',
    'Bildirime tıklayınca Krop+ Hatırlatıcılar sayfasında açılır'
  ] },
  { surum: '0.1.12', tarih: '2026-11-22', notlar: [
    'Hava ve uyarılar artık her tarla ve seranın kendi konumuna göre gerçek tahminle çalışıyor',
    'Don, ilaçlama, sulama, kuvvetli yağış ve rüzgâr uyarıları; seralarda ısıtma, nem ve havalandırma uyarıları',
    'Geçmiş hava 5 yıla kadar gerçek veriden; her uyarıdan tek tıkla hatırlatıcı kurabilirsin'
  ] },
  { surum: '0.1.11', tarih: '2026-11-22', notlar: [
    'Tarlanın sınırını haritada köşelerine tıklayarak çizebilirsin; alanı kendiliğinden hesaplanır',
    'Defter\'e girdiğin hasat satışları Maliyetler\'de gelir olarak görünür; satmadığın ürünler için kapatabilirsin'
  ] },
  { surum: '0.1.10', tarih: '2026-11-22', notlar: [
    'Defter çalışıyor: sezon, sera kesimleri ve hayvansal ürünleri ekleyip düzenleyebilir, silebilirsin',
    'Hayvan gruplarını kaydedebilir; doğum, satış ve ölümle sayıyı güncelleyebilirsin',
    'Toprak, su ve besin çözeltisi analizlerini kaydedip tarlalarına bağlayabilirsin'
  ] },
  { surum: '0.1.9', tarih: '2026-11-22', notlar: [
    'Otomatik yedek: Ayarlar\'dan günlük, haftalık ya da aylık seçebilirsin; varsayılan olarak kapalı',
    'Otomatik yedeklerden yalnızca son 5 tanesi saklanır, klasörünü sen seçebilirsin'
  ] },
  { surum: '0.1.8', tarih: '2026-11-22', notlar: [
    'Tarla ve seralarını ekleyip düzenleyebilir, silebilirsin; yerlerini haritaya tıklayarak işaretleyebilirsin',
    'Maliyetler sayfasına gelir ve gider kaydı girebilir, düzenleyebilir, silebilirsin',
    'Hatırlatıcılar kaydediliyor ve zamanı gelince bildirim gönderiyor (Krop+ açıkken)'
  ] },
  { surum: '0.1.7', tarih: '2026-11-22', notlar: [
    'Ayarlar sadeleşti: yazı tipi artık sabit, seçim kaldırıldı',
    'Yeni hesaplar koyu yeşil Filiz şemasıyla açılır'
  ] },
  { surum: '0.1.6', tarih: '2026-11-22', notlar: [
    'İlk girişte kısa bir başlangıç: ilini seç, boş başla ya da önce örnek bir çiftlikle gez',
    'Henüz kayıt yoksa sayfalar boş kalmıyor; ilk adımı nereden atacağını gösteriyor. Örnek verileri Ayarlar\'dan açıp kapatabilirsin',
    'Ayarlar\'dan yedek alıp geri yükleyebilirsin; Defter\'e girdiğin süt, yumurta, bal ve hayvan satışları Maliyetler\'de gelir olarak görünür'
  ] },
  { surum: '0.1.5', tarih: '2026-11-22', notlar: [
    'Beyaz şemada kartlar, tablolar ve menü kenarları daha net',
    'Krop+.vbs ile açınca siyah komut penceresi görünmüyor'
  ] },
  { surum: '0.1.4', tarih: '2026-11-22', notlar: [
    'Genel bakış yenilendi: hatırlatıcılar ve hava en üstte, altında tarla ve seralar, hayvanlar, maliyetler ve defter özetleri',
    '"Mahsul defteri" artık "Defter": süt, yumurta, bal, yapağı ve hayvan satışlarını da kaydedebilirsin',
    'Beyaz şemada çizgiler ve kenarlar daha belirgin'
  ] },
  { surum: '0.1.3', tarih: '2026-11-22', notlar: [
    'Genel bakışta hayvanlarının özeti ve yaklaşan hatırlatıcıların',
    'Süt hayvanları için yeni süt simgesi'
  ] },
  { surum: '0.1.2', tarih: '2026-11-22', notlar: [
    'Hayvan gruplarına simge seçebilirsin; büyükbaş, küçükbaş, kanatlılar ve arıların her birinin kendi simgesi var',
    'Hayvan grafiklerini 1, 3, 6 ya da 12 aylık görebilirsin',
    'Arılarda ek besleme artık isteğe bağlı; yapmıyorsan gider hesaplanmaz, beklenen bal miktarı görünür'
  ] },
  { surum: '0.1.1', tarih: '2026-11-22', notlar: [
    'Hayvanlar: hayvanlarını gruplar halinde kaydet; yem, gübre ve büyüdükçe artan yem ihtiyacını gör',
    'Yeni renk şemaları: Beyaz ve Siyah'
  ] },
  { surum: '0.1.0', tarih: '2026-11-22', notlar: [
    'Krop+\'ın ilk sürümü: tarla ve seraların, toprak analizlerin, hava uyarıları, hatırlatıcılar ve daha fazlası'
  ] }
];
