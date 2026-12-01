// İnternetten başlangıç fiyatları (TL/kg). Kullanıcının yazdığı fiyat her zaman önce gelir.
//  - Tarla ürünleri: TOBB ticaret borsaları (borsa.tobb.org.tr; site yalnızca http üzerinden açılıyor)
//  - Sebze ve meyve: İzmir Büyükşehir hal fiyatları (openapi.izmir.bel.tr) — toptan fiyat
'use strict';

// Ürün (uygulamadaki ad) → TOBB [ana_kod, alt_kod] listesi
const TOBB = {
  'Buğday (ekmeklik)': [[1, 808], [1, 809], [1, 810], [1, 812], [1, 813], [1, 814], [1, 815], [1, 819], [1, 820], [1, 821], [1, 835]],
  'Buğday (makarnalık)': [[1, 807]],
  'Arpa': [[1, 802], [1, 804], [1, 805], [1, 102], [1, 832]],
  'Yulaf': [[1, 801], [1, 828], [1, 829]],
  'Çavdar': [[1, 301], [1, 826], [1, 827]],
  'Dane mısır': [[1, 601], [1, 830], [1, 604]],
  'Çeltik': [[1, 403]],
  'Ayçiçeği (yağlık)': [[4, 602]],
  'Kanola': [[4, 402]],
  'Soya': [[4, 501]],
  'Nohut': [[3, 701], [3, 704]],
  'Kırmızı mercimek': [[3, 601]],
  'Yeşil mercimek': [[3, 609], [3, 608]],
  'Kuru fasulye': [[3, 501], [3, 707]],
  'Pamuk (kütlü)': [[12, 306], [12, 312], [12, 313], [12, 307]],
  'Kimyon': [[16, 201]],
  'Patates': [[8, 101], [8, 102]]
};
// Ürün → İzmir hal adı deseni (KG birimli olanlar)
const HAL = {
  'Sofralık domates': /^DOMATES(?!.*(CHERRY|KOKTEYL))/, 'Sivri biber': /^B[İI]BER\s+S[İI]VR[İI]/, 'Dolmalık biber': /^B[İI]BER\s+DOLMA/,
  'Patlıcan': /^PATLICAN/, 'Hıyar': /^SALATALIK/, 'Sakız kabağı': /^KABAK\s+(TAZE|SAKIZ)/, 'Taze fasulye': /^FASULYE/, 'Karpuz': /^KARPUZ/,
  'Kavun': /^KAVUN/, 'Beyaz lahana': /^LAHANA\s+BEYAZ/, 'Ispanak': /^ISPANAK/, 'Havuç': /^HAVU[ÇC]/, 'Kuru soğan': /^SO[ĞG]AN\s+KURU/,
  'Sarımsak': /^SARIMSAK/, 'Çilek': /^[ÇC][İI]LEK/
};

const sayi = s => { const n = Number(String(s).trim().replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const tarihOku = s => { const m = /(\d{2})\.(\d{2})\.(\d{4})/.exec(s); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
const metin = h => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
const ascii = s => String(s).toLocaleUpperCase('tr').replace(/İ/g, 'I').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/Ç/g, 'C');

async function tobbSatirlar(net, ana, alt) {
  const r = await net.fetch(`http://borsa.tobb.org.tr/fiyat_urun3.php?ana_kod=${ana}&alt_kod=${alt}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const h = await r.text(), out = [];
  for (const tr of h.split(/<tr[\s>]/i).slice(1)) {
    const td = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m => metin(m[1]));
    if (td.length < 8) continue;
    const t = tarihOku(td[1]), az = sayi(td[2]), cok = sayi(td[3]), ort = sayi(td[4]), kg = sayi(td[5]);
    if (!t || !ort || !kg || ort < az * 0.999 || ort > cok * 1.001) continue;   // tutarsız satır (ör. ortalama aralık dışında)
    out.push({ borsa: td[0], t, ort, kg });
  }
  return out;
}

// il: kullanıcının ili; o ilin borsasında son 60 günde işlem varsa o kullanılır
async function tobbFiyat(net, kodlar, il) {
  let satir = (await Promise.all(kodlar.map(([a, b]) => tobbSatirlar(net, a, b).catch(() => [])))).flat();
  if (!satir.length) return null;
  // Bazı borsalar ton fiyatı yazıyor: medyandan çok sapan satırlar çıkarılır
  const md = satir.map(s => s.ort).sort((a, b) => a - b)[Math.floor(satir.length / 2)];
  satir = satir.filter(s => s.ort < md * 3 && s.ort > md / 3);
  const simdi = Date.now(), gun = s => (simdi - s.t) / 864e5;
  const ilA = il ? ascii(il) : null;
  const sec = (liste, kaynak) => {
    const kg = liste.reduce((a, s) => a + s.kg, 0), f = liste.reduce((a, s) => a + s.ort * s.kg, 0) / kg;
    const son = liste.reduce((a, s) => (s.t > a ? s.t : a), liste[0].t);
    return { fiyat: +f.toFixed(2), kaynak, tarih: son.toISOString().slice(0, 10) };
  };
  if (ilA) { const L = satir.filter(s => gun(s) <= 60 && ascii(s.borsa).includes(ilA)); if (L.length) return sec(L, `${L[0].borsa.replace(/TICARET|TİCARET/i, 'Ticaret').replace(/BORSASI/i, 'Borsası')}`); }
  for (const g of [60, 180, 400]) { const L = satir.filter(s => gun(s) <= g); if (L.length) return sec(L, `${new Set(L.map(s => s.borsa)).size} ticaret borsasının ortalaması`); }
  return null;
}

async function halListe(net) {
  for (let i = 0; i < 8; i++) {
    const d = new Date(Date.now() - i * 864e5), s = d.toISOString().slice(0, 10);
    try {
      const r = await net.fetch(`https://openapi.izmir.bel.tr/api/ibb/halfiyatlari/sebzemeyve/${s}`, { cache: 'no-store' });
      if (!r.ok) continue;
      const j = await r.json();
      if (j && Array.isArray(j.HalFiyatListesi) && j.HalFiyatListesi.length) return { tarih: s, liste: j.HalFiyatListesi };
    } catch (e) { /* bir gün öncesini dene */ }
  }
  return null;
}

async function getir(net, il) {
  const sonuc = {}, hatalar = [];
  await Promise.all(Object.entries(TOBB).map(async ([u, k]) => {
    try { const f = await tobbFiyat(net, k, il); if (f) sonuc[u] = Object.assign(f, { tur: 'borsa' }); } catch (e) { hatalar.push(u); }
  }));
  try {
    const h = await halListe(net);
    if (h) for (const [u, re] of Object.entries(HAL)) {
      if (sonuc[u]) continue;
      const v = h.liste.filter(x => x.Birim === 'KG' && re.test(String(x.MalAdi || '').trim().toLocaleUpperCase('tr')) && x.OrtalamaUcret > 0).map(x => x.OrtalamaUcret);
      if (v.length) sonuc[u] = { fiyat: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2), kaynak: 'İzmir hali (toptan)', tarih: h.tarih, tur: 'hal' };
    }
  } catch (e) { hatalar.push('hal'); }
  return { ok: Object.keys(sonuc).length > 0, fiyatlar: sonuc, zaman: new Date().toISOString(), error: Object.keys(sonuc).length ? null : 'Fiyatlar alınamadı. İnternet bağlantını kontrol et.' };
}

module.exports = { getir, TOBB, HAL };
