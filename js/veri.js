/* Kullanıcının gerçek kayıtları: veritabanından yükleme, kaydetme, silme ve form okuma.
   Örnek veriler kapalıyken sayfalar ORNEK.* üzerinden bu kayıtları gösterir. */
'use strict';
const TUR_KOLEKSIYON = { tarla: 'tarlalar', analiz: 'toprakSetleri', sezon: 'gecmis', hayvansal: 'hayvansal', maliyet: 'maliyet', hatirlatici: 'hatirlaticilar', hayvan: 'hayvanlar', fiyat: 'fiyatlar' };
const VERI = {};
const KATEGORI_IKON_VARSAYILAN = Object.assign({}, HAYVAN.grupIkon);
// Gerçek kayda bağlanmış sayfalar: örnek veriler kapalıyken "Önizleme" etiketi gösterilmez.
const GERCEK_SAYFALAR = new Set(['tarlalar', 'maliyet', 'hatirlatici', 'gecmis', 'hayvanlar', 'toprak', 'genel', 'hava', 'oneri']);

const SIRALA = {
  maliyet: (a, b) => a.tarih.localeCompare(b.tarih) || a.id - b.id,
  hayvansal: (a, b) => b.ay.localeCompare(a.ay) || b.id - a.id,
  sezon: (a, b) => b.yil - a.yil || b.id - a.id,
  hatirlatici: (a, b) => (a.zamanDT || '').localeCompare(b.zamanDT || '')
};
function veriSirala(tur) { const k = TUR_KOLEKSIYON[tur]; if (SIRALA[tur]) VERI[k].sort(SIRALA[tur]); }

async function veriYukle() {
  const r = await window.krop.kayit.hepsi();
  for (const [tur, k] of Object.entries(TUR_KOLEKSIYON)) {
    if (!VERI[k]) VERI[k] = [];
    VERI[k].length = 0; VERI[k].push(...(r[tur] || []));
    veriSirala(tur);
  }
  const ki = await window.krop.data.get('kategoriIkon');
  Object.assign(HAYVAN.grupIkon, KATEGORI_IKON_VARSAYILAN, ki && typeof ki === 'object' ? ki : {});
  if (!ORNEK_ACIK) ornekVeri(false);
}
function veriTemizle() {
  Object.assign(HAYVAN.grupIkon, KATEGORI_IKON_VARSAYILAN); for (const k of Object.values(TUR_KOLEKSIYON)) if (VERI[k]) VERI[k].length = 0; }

// Kaydeder (id varsa günceller). Başarılıysa kaydı döndürür, değilse null.
async function kaydet(tur, veri) {
  if (ORNEK_ACIK) { toast("Örnek veriler açıkken kayıt yapılamaz. Kendi kayıtlarını girmek için Ayarlar'dan örnek verileri kapat.", 'err'); return null; }
  const r = await window.krop.kayit.kaydet(tur, veri);
  if (!r.ok) { toast(r.error, 'err'); return null; }
  const L = VERI[TUR_KOLEKSIYON[tur]], i = L.findIndex(x => x.id === r.kayit.id);
  if (i >= 0) L[i] = r.kayit; else L.push(r.kayit);
  veriSirala(tur);
  return r.kayit;
}

// Onay sorup siler. Başarılıysa true.
function kayitSil(tur, id, ne, sonra) {
  if (ORNEK_ACIK) { toast('Örnek veriler açıkken silme yapılamaz.', 'err'); return; }
  openModal({
    title: 'Silinsin mi?', ok: 'Sil',
    body: `<p style="margin-top:0"><b>${esc(ne)}</b> silinecek. Bu işlem geri alınamaz.</p>`,
    onOk: () => { (async () => {
      const r = await window.krop.kayit.sil(tur, id);
      if (!r.ok) { toast(r.error, 'err'); return; }
      const L = VERI[TUR_KOLEKSIYON[tur]], i = L.findIndex(x => x.id === id);
      if (i >= 0) L.splice(i, 1);
      toast('Silindi.');
      if (sonra) sonra(); else go(state.page);
    })(); }
  });
}

// "1.234,5" ya da "1234.5" → 1234.5; boş → null
function sayiOku(s) {
  s = String(s ?? '').trim().replace(/\s/g, '');
  if (!s) return null;
  // Türkçe yazım: virgül ondalık, nokta binlik ("1.200" = bin iki yüz). Virgülsüz ve "12.5" gibi ise ondalık sayılır.
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

// [name] alanlarını nesneye okur. data-tip="n" sayı, "i" tam sayı; onay kutusu evet/hayır.
// Hatalı sayı varsa { hata: 'alan adı' } döner.
function formOku(kok) {
  const o = {};
  for (const el of kok.querySelectorAll('[name]')) {
    const ad = el.name;
    if (el.type === 'checkbox') { o[ad] = el.checked; continue; }
    if (el.type === 'radio') { if (el.checked) o[ad] = el.value; continue; }
    const tip = el.dataset.tip;
    if (tip === 'n' || tip === 'i') {
      const n = sayiOku(el.value);
      if (Number.isNaN(n) || (tip === 'i' && n != null && !Number.isInteger(n))) return { hata: el.dataset.ad || ad };
      o[ad] = n;
    } else o[ad] = el.value.trim();
    if (o[ad] === '') o[ad] = null;
  }
  return o;
}
// Zorunlu alanlar boşsa uyarır; sorun yoksa true.
function zorunluMu(o, liste) {
  if (o.hata) { toast(`"${o.hata}" için geçerli bir sayı yaz.`, 'err'); return false; }
  for (const [k, ad] of liste) if (o[k] == null || o[k] === '') { toast(`${ad} boş bırakılamaz.`, 'err'); return false; }
  return true;
}
const sayiYaz = (v, d = 2) => v == null ? '' : Number(v).toLocaleString('tr-TR', { maximumFractionDigits: d, useGrouping: false });
