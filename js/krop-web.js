window.KROP_WEB_SURUM = "0.1.21 (telefon)";
// Krop+ tarayıcı sürümü: masaüstündeki ana sürecin yaptığı işleri tarayıcıda yapar.
// Bütün veriler yalnızca bu cihazın tarayıcısında (localStorage) tutulur; hiçbir sunucuya gönderilmez.
'use strict';
(function () {
  const ANAHTAR = 'kropplus.v1';
  const SURUM = window.KROP_WEB_SURUM || 'web';
  const bos = () => ({ users: [], sonId: 0, meta: {}, settings: {}, userdata: {}, kayitlar: {} });
  let D;
  try { D = JSON.parse(localStorage.getItem(ANAHTAR)) || bos(); } catch (e) { D = bos(); }
  for (const k of Object.keys(bos())) if (!(k in D)) D[k] = bos()[k];
  function kaydetD() {
    try { localStorage.setItem(ANAHTAR, JSON.stringify(D)); return true; }
    catch (e) { setTimeout(() => window.toast && toast('Telefonda yer kalmadı; son değişiklik kaydedilemedi.', 'err')); return false; }
  }
  const simdi = () => new Date().toISOString();
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const rastgele = n => hex(crypto.getRandomValues(new Uint8Array(n)));
  async function ozet(sifre, tuz) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sifre), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(tuz), iterations: 120000 }, k, 256));
  }
  const kullanici = id => D.users.find(u => u.id === id);
  const adla = ad => D.users.find(u => u.username === ad);
  async function dogru(u, sifre) { return !!(u && sifre && (await ozet(sifre, u.salt)) === u.pass_hash); }
  function acik(u) { return u ? { id: u.id, username: u.username, displayName: u.display_name, createdAt: u.created_at, lastLogin: u.last_login || null, avatar: u.avatar || null, il: u.il || null } : null; }
  function kAdiHata(a) {
    if (!a || a.length < 3) return 'Kullanıcı adı en az 3 karakter olmalı.';
    if (a.length > 32) return 'Kullanıcı adı en fazla 32 karakter olabilir.';
    if (!/^[a-zA-Z0-9_.çğıöşüÇĞİÖŞÜ-]+$/.test(a)) return 'Kullanıcı adında yalnızca harf, rakam, nokta, tire ve alt çizgi kullanılabilir.';
    return null;
  }
  const sifreHata = s => !s || s.length < 6 ? 'Şifre en az 6 karakter olmalı.' : s.length > 128 ? 'Şifre çok uzun.' : null;

  async function register({ username, displayName, password }) {
    username = (username || '').trim(); displayName = (displayName || '').trim() || username;
    const e = kAdiHata(username) || sifreHata(password);
    if (e) return { ok: false, error: e };
    if (displayName.length > 60) return { ok: false, error: 'Ad en fazla 60 karakter olabilir.' };
    if (adla(username)) return { ok: false, error: 'Bu kullanıcı adı alınmış.' };
    const salt = rastgele(16);
    D.users.push({ id: ++D.sonId, username, display_name: displayName, pass_hash: await ozet(password, salt), salt, created_at: simdi() });
    kaydetD();
    return { ok: true, username };
  }
  // Deneme hesabı: admin / krop+ (şifre kuralına takılmaması için doğrudan eklenir).
  // Önceki admin/admin123 hesabının şifresi krop+ yapılır; kullanıcı şifreyi değiştirdiyse dokunulmaz.
  const hazir = (async () => {
    if (D.meta.denemeHesabi2) return;
    const u = adla('admin'), salt = rastgele(16);
    if (!u && !D.meta.denemeHesabi) D.users.push({ id: ++D.sonId, username: 'admin', display_name: 'Deneme', pass_hash: await ozet('krop+', salt), salt, created_at: simdi() });
    else if (u && await dogru(u, 'admin123')) { u.salt = salt; u.pass_hash = await ozet('krop+', salt); }
    D.meta.denemeHesabi = D.meta.denemeHesabi2 = '1'; kaydetD();
  })();

  // Oturum: sekme açık kaldıkça sürer (sayfa yenilenince yeniden giriş istemez)
  let oturum = null;
  try { const id = +sessionStorage.getItem('kropplus.oturum'); if (id && kullanici(id)) oturum = id; } catch (e) {}
  const oturumAc = id => { oturum = id; try { id ? sessionStorage.setItem('kropplus.oturum', String(id)) : sessionStorage.removeItem('kropplus.oturum'); } catch (e) {} };
  function ben() { const u = oturum && kullanici(oturum); if (!u) throw new Error('Oturum açık değil.'); return u; }

  // ---------- Ayarlar ve serbest veriler ----------
  const VARSAYILAN = { scheme: 'filiz', fontScale: '100', sidebarCompact: 'false', notifications: 'false', ornek: 'false', kurulum: 'false', otoYedek: 'kapali', otoYedekKlasor: '' };
  const VERI_ANAHTAR = new Set(['fiyatlar', 'maliyetler', 'oneriForm', 'kategoriIkon', 'internetFiyat', 'nisHesap']);
  const ayarlar = id => Object.assign({}, VARSAYILAN, D.settings[id] || {});

  // ---------- Kayıtlar (masaüstündeki kurallarla aynı) ----------
  const S = n => ({ t: 's', n }), N = { t: 'n' }, I = { t: 'i' }, B = { t: 'b' }, T = { t: 't' }, AY = { t: 'ay' }, ZT = { t: 'zt' }, O = { t: 'o' }, A = { t: 'a' };
const E = (...v) => ({ t: 'e', v });
const zorunlu = x => Object.assign({ z: true }, x);

const TURLER = {
  tarla: { ad: 'Tarla ve seralar', alan: { tur: zorunlu(E('tarla', 'sera')), ad: zorunlu(S(60)), il: S(40), ilce: S(60), dekar: zorunlu(N), sulama: S(30), egim: S(20), egimYuzde: N, baki: S(12), merkez: A, sinir: A, aci: N, urun: S(80), toprakSet: I, sera: O, iklim: O, not: S(300) } },
  maliyet: { ad: 'Maliyet kayıtları', alan: { tarih: zorunlu(T), tur: zorunlu(E('gider', 'gelir')), kat: zorunlu(S(60)), tutar: zorunlu(N), yer: S(80), aciklama: S(120) } },
  hatirlatici: { ad: 'Hatırlatıcılar', alan: { baslik: zorunlu(S(80)), zamanDT: zorunlu(ZT), zaman: S(60), tekrar: S(30), tarla: I, not: S(140), acik: B, ekranda: B, tur: S(20) } },
  sezon: { ad: 'Defter: sezonlar', alan: { yil: zorunlu(I), tarla: I, urun: zorunlu(S(60)), donem: S(40), dekar: N, verim: N, beklenen: N, sulama: S(30), gubre: S(120), fiyat: N, hasatlar: A, satisTarihi: T, gelireEkle: B, not: S(300) } },
  hayvansal: { ad: 'Defter: hayvansal ürünler', alan: { ay: zorunlu(AY), grup: I, urun: zorunlu(S(40)), miktar: zorunlu(N), birim: S(10), fiyat: N, nereye: S(60), kayit: S(20), not: S(200) } },
  hayvan: { ad: 'Hayvan grupları', alan: { ad: zorunlu(S(60)), ikon: S(30), tur: zorunlu(S(30)), irk: S(40), sayi: zorunlu(N), yas: S(30), agirlik: N, amac: S(30), sut: N, artis: N, hedef: N, not: S(200), yumurta: N, besleme: B, bal: N, olaylar: A } },
  fiyat: { ad: 'Fiyat ve giderler', alan: { urun: zorunlu(S(80)), fiyat: N, maliyet: N } },
  analiz: { ad: 'Toprak analizleri', alan: { tur: zorunlu(E('toprak', 'su', 'cozelti')), ad: zorunlu(S(80)), tarih: S(10), lab: S(80), tarla: I, ortalama: B, d: O } }
};
const ALAN_AD = { ad: 'ad', baslik: 'başlık', tarih: 'tarih', tutar: 'tutar', kat: 'kategori', dekar: 'alan', urun: 'ürün', yil: 'yıl', ay: 'ay', miktar: 'miktar', sayi: 'sayı', zamanDT: 'tarih ve saat', tur: 'tür' };

const basit = v => v === null || ['string', 'number', 'boolean'].includes(typeof v) && (typeof v !== 'number' || Number.isFinite(v));
const listeUygun = (v, d = 0) => Array.isArray(v) && v.length <= 2000 && v.every(x => basit(x) || (d < 2 && listeUygun(x, d + 1)));

function deger(spec, v) {
  if (v === undefined || v === null || v === '') return { yok: true };
  switch (spec.t) {
    case 's': return typeof v === 'string' ? { v: v.trim().slice(0, spec.n) } : { hata: true };
    case 'n': return typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e12 ? { v } : { hata: true };
    case 'i': return Number.isInteger(v) ? { v } : { hata: true };
    case 'b': return typeof v === 'boolean' ? { v } : { hata: true };
    case 't': return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? { v } : { hata: true };
    case 'ay': return typeof v === 'string' && /^\d{4}-\d{2}$/.test(v) ? { v } : { hata: true };
    case 'zt': return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? { v } : { hata: true };
    case 'e': return spec.v.includes(v) ? { v } : { hata: true };
    case 'o': return v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length <= 100 && Object.values(v).every(x => basit(x) || listeUygun(x)) ? { v } : { hata: true };
    case 'a': return listeUygun(v) ? { v } : { hata: true };
  }
  return { hata: true };
}

// Kaydı türünün tanımına göre temizler. { ok, kayit } ya da { ok:false, error }
function temizle(tur, k) {
  const T_ = TURLER[tur];
  if (!T_) return { ok: false, error: 'Bilinmeyen kayıt türü.' };
  if (!k || typeof k !== 'object' || Array.isArray(k)) return { ok: false, error: 'Kayıt okunamadı.' };
  const out = {};
  for (const [a, spec] of Object.entries(T_.alan)) {
    const r = deger(spec, k[a]);
    if (r.hata) return { ok: false, error: `"${ALAN_AD[a] || a}" alanındaki değer uygun değil.` };
    if (r.yok) { if (spec.z) return { ok: false, error: `"${ALAN_AD[a] || a}" boş bırakılamaz.` }; continue; }
    out[a] = r.v;
  }
  if (JSON.stringify(out).length > 200000) return { ok: false, error: 'Kayıt çok büyük.' };
  return { ok: true, kayit: out };
}


  function hepsi(uid) {
    const out = {}; for (const t of Object.keys(TURLER)) out[t] = [];
    const K = D.kayitlar[uid] || {};
    for (const t of Object.keys(TURLER)) for (const [id, r] of Object.entries(K[t] || {}).sort((a, b) => a[0] - b[0])) {
      try { out[t].push(Object.assign(JSON.parse(r.veri), { id: +id })); } catch (e) {}
    }
    return out;
  }
  function kaydet(uid, tur, k) {
    const r = temizle(tur, k); if (!r.ok) return r;
    const K = D.kayitlar[uid] = D.kayitlar[uid] || {}; const T = K[tur] = K[tur] || {};
    let id = Number.isInteger(k.id) ? k.id : null;
    if (id != null && !T[id]) return { ok: false, error: 'Kayıt bulunamadı; sayfayı yenile.' };
    if (id == null) id = Math.max(0, ...Object.keys(T).map(Number)) + 1;
    T[id] = { veri: JSON.stringify(r.kayit), guncelleme: simdi() };
    if (!kaydetD()) { delete T[id]; return { ok: false, error: 'Telefonda yer kalmadı.' }; }
    return { ok: true, kayit: Object.assign(r.kayit, { id }) };
  }
  function sil(uid, tur, id) {
    const T = (D.kayitlar[uid] || {})[tur];
    if (!TURLER[tur] || !Number.isInteger(id)) return { ok: false, error: 'Kayıt bulunamadı.' };
    if (T) { delete T[id]; kaydetD(); }
    return { ok: true };
  }

  // ---------- Yedek (masaüstündeki .kropyedek biçimiyle aynı; telefon ↔ bilgisayar taşınabilir) ----------
  const VERI_ADLARI = { fiyatlar: 'Kendi girdiğin ürün fiyatları', maliyetler: 'Maliyet kayıtları', oneriForm: 'Ekin önerisi seçimlerin', kategoriIkon: 'Hayvan kategori simgelerin', internetFiyat: 'İnternetten alınan fiyatlar', nisHesap: 'Niş ürün hesapların' };
  function disaAl(uid) {
    const u = kullanici(uid);
    const kayitlar = [];
    for (const [tur, T] of Object.entries(D.kayitlar[uid] || {})) for (const [id, r] of Object.entries(T)) kayitlar.push({ tur, id: +id, veri: r.veri, guncelleme: r.guncelleme });
    return { uygulama: 'Krop+', format: 1, surum: SURUM, tarih: simdi(), kaynak: u.username,
      profil: { display_name: u.display_name, il: u.il || null, avatar: u.avatar || null },
      tablolar: { kayitlar, settings: Object.entries(D.settings[uid] || {}).map(([key, value]) => ({ key, value })), userdata: Object.entries(D.userdata[uid] || {}).map(([key, value]) => ({ key, value })) } };
  }
  function yedekOzet(y) {
    const out = [{ ad: 'Profil (ad, il, profil resmi)', adet: null }];
    for (const [t, rows] of Object.entries(y.tablolar || {})) {
      if (t === 'userdata') for (const r of rows) out.push({ ad: VERI_ADLARI[r.key] || r.key, adet: null });
      else if (t === 'kayitlar') { const say = {}; for (const r of rows) say[r.tur] = (say[r.tur] || 0) + 1; for (const [tur, n] of Object.entries(say)) out.push({ ad: (TURLER[tur] || { ad: tur }).ad, adet: n }); }
      else if (t === 'settings') out.push({ ad: 'Ayarlar (renk şeması, bildirimler, yedekleme)', adet: null });
    }
    return out;
  }
  function yedekDogrula(y) {
    if (!y || typeof y !== 'object' || y.uygulama !== 'Krop+') return 'Bu dosya bir Krop+ yedeği değil.';
    if (!Number.isInteger(y.format) || y.format < 1) return 'Yedek dosyası bozuk.';
    if (y.format > 1) return "Bu yedek Krop+'ın daha yeni bir sürümüyle alınmış.";
    if (!y.tablolar || typeof y.tablolar !== 'object' || Array.isArray(y.tablolar)) return 'Yedek dosyası bozuk.';
    for (const rows of Object.values(y.tablolar)) if (!Array.isArray(rows) || rows.some(r => !r || typeof r !== 'object')) return 'Yedek dosyası bozuk.';
    return null;
  }
  function geriYukle(uid, y) {
    const T = y.tablolar, yeni = {};
    if (T.kayitlar) {
      for (const r of T.kayitlar) {
        let v; try { v = JSON.parse(r.veri); } catch (e) { continue; }
        const tm = temizle(r.tur, v); if (!tm.ok || !Number.isInteger(r.id)) continue;
        (yeni[r.tur] = yeni[r.tur] || {})[r.id] = { veri: JSON.stringify(tm.kayit), guncelleme: typeof r.guncelleme === 'string' ? r.guncelleme : simdi() };
      }
      D.kayitlar[uid] = yeni;
    }
    if (T.settings) { const s = {}; for (const r of T.settings) if (r.key in VARSAYILAN) s[r.key] = String(r.value); D.settings[uid] = s; }
    if (T.userdata) { const s = {}; for (const r of T.userdata) if (VERI_ANAHTAR.has(r.key)) s[r.key] = r.value; D.userdata[uid] = s; }
    const p = y.profil || {}, u = kullanici(uid);
    if (typeof p.display_name === 'string' && p.display_name.trim()) u.display_name = p.display_name.trim().slice(0, 60);
    u.il = typeof p.il === 'string' ? p.il.slice(0, 40) : null;
    u.avatar = typeof p.avatar === 'string' && /^data:image\/(jpeg|png);base64,/.test(p.avatar) && p.avatar.length <= 600000 ? p.avatar : null;
  }
  function dosyaSec(accept) {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none';
      i.addEventListener('change', () => { res(i.files[0] || null); i.remove(); });
      window.addEventListener('focus', () => setTimeout(() => { if (!i.files.length) { res(null); i.remove(); } }, 1500), { once: true });
      document.body.appendChild(i); i.click();
    });
  }
  function indir(ad, metin) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([metin], { type: 'application/json' })); a.download = ad;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  let bekleyenYedek = null;

  // ---------- İnternet ----------
  async function jsonGetir(url) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
  function konum(lat, lon) {
    lat = +lat; lon = +lon;
    if (!isFinite(lat) || !isFinite(lon) || lat < 30 || lat > 46 || lon < 20 || lon > 50) return null;
    return { lat: lat.toFixed(2), lon: lon.toFixed(2), key: lat.toFixed(2) + '_' + lon.toFixed(2) };
  }
  const onbellek = new Map();
  async function onbellekli(anahtar, ms, f) {
    const c = onbellek.get(anahtar); if (c && Date.now() - c.t < ms) return c.v;
    const v = await f(); onbellek.set(anahtar, { t: Date.now(), v }); return v;
  }

  // ---------- Hatırlatıcılar (uygulama açıkken her 30 sn) ----------
  const dinleyici = { git: [], 'hatirlatici:tetiklendi': [] };
  const iki = n => String(n).padStart(2, '0');
  const dtYaz = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}T${iki(d.getHours())}:${iki(d.getMinutes())}`;
  const zamanYaz = dt => new Date(dt).toLocaleString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', hour: '2-digit', minute: '2-digit' });
  function sonraki(dt, t) {
    const d = new Date(dt);
    if (t === 'Her gün') d.setDate(d.getDate() + 1); else if (t === 'Her hafta') d.setDate(d.getDate() + 7);
    else if (t === 'Her ay') d.setMonth(d.getMonth() + 1); else if (t === 'Her yıl') d.setFullYear(d.getFullYear() + 1); else return null;
    return dtYaz(d);
  }
  async function bildirim(baslik, govde) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r) { await r.showNotification(baslik, { body: govde, icon: 'img/icon-192.png', badge: 'img/icon-192.png' }); return true; } } catch (e) {}
    try { new Notification(baslik, { body: govde, icon: 'img/icon-192.png' }); return true; } catch (e) { return false; }
  }
  function denetle() {
    if (!oturum) return;
    const uid = oturum, liste = hepsi(uid).hatirlatici, now = Date.now();
    for (const h of liste) {
      if (!h.acik || !h.zamanDT) continue;
      const z = new Date(h.zamanDT).getTime(); if (!(z <= now)) continue;
      let bildirildi = false;
      if (now - z < 12 * 3600e3 && ayarlar(uid).notifications === 'true') {
        const tarla = h.tarla ? (hepsi(uid).tarla.find(t => t.id === h.tarla) || {}).ad : null;
        bildirim(h.baslik, h.not || [tarla, zamanYaz(h.zamanDT)].filter(Boolean).join(' · ')); bildirildi = true;
      }
      let dt = sonraki(h.zamanDT, h.tekrar);
      while (dt && new Date(dt).getTime() <= now) dt = sonraki(dt, h.tekrar);
      const yeni = dt ? Object.assign({}, h, { zamanDT: dt, zaman: zamanYaz(dt) }) : Object.assign({}, h, { acik: false });
      kaydet(uid, 'hatirlatici', yeni);
      for (const cb of dinleyici['hatirlatici:tetiklendi']) try { cb(Object.assign({ bildirildi }, h)); } catch (e) {}
    }
  }
  setInterval(denetle, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) denetle(); });

  const tamam = v => Promise.resolve(v);
  window.krop = {
    platform: 'web',
    web: true,
    net: { check: async () => navigator.onLine !== false },
    app: {
      info: async () => { await hazir; return { version: SURUM, userCount: D.users.length }; },
      lastIl: async () => D.meta.last_il || null,
      lastUser: async () => D.meta.last_user || ''
    },
    weather: {
      get: async (lat, lon) => {
        lat = +lat; lon = +lon; if (!isFinite(lat) || !isFinite(lon)) return null;
        try {
          return await onbellekli('g' + lat.toFixed(2) + lon.toFixed(2), 10 * 60e3, () => jsonGetir('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
            '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m,precipitation' +
            '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code&timezone=auto&forecast_days=3'));
        } catch (e) { return null; }
      },
      tahmin: async (lat, lon) => {
        const k = konum(lat, lon); if (!k) return { ok: false, error: 'Konum uygun değil.' };
        try {
          const veri = await onbellekli('t' + k.key, 30 * 60e3, () => jsonGetir('https://api.open-meteo.com/v1/forecast?latitude=' + k.lat + '&longitude=' + k.lon +
            '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration&past_days=30&forecast_days=7&timezone=auto'));
          return { ok: true, veri };
        } catch (e) { return { ok: false, error: 'Hava tahmini alınamadı.' }; }
      },
      arsiv: async (lat, lon) => {
        const k = konum(lat, lon); if (!k) return { ok: false, error: 'Konum uygun değil.' };
        const ak = 'kropplus.hava.' + k.key;
        let eski = null; try { eski = JSON.parse(localStorage.getItem(ak)); } catch (e) {}
        if (eski && Date.now() - eski.t < 24 * 3600e3) return { ok: true, veri: eski.veri };
        const gun = d => d.toISOString().slice(0, 10), bit = new Date(Date.now() - 6 * 864e5), bas = new Date(bit); bas.setFullYear(bas.getFullYear() - 5);
        try {
          const veri = await jsonGetir('https://archive-api.open-meteo.com/v1/archive?latitude=' + k.lat + '&longitude=' + k.lon + '&start_date=' + gun(bas) + '&end_date=' + gun(bit) + '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto');
          try { localStorage.setItem(ak, JSON.stringify({ t: Date.now(), veri })); } catch (e) { /* yer yoksa önbelleğe alınmaz */ }
          return { ok: true, veri };
        } catch (e) { return eski ? { ok: true, veri: eski.veri, eski: true } : { ok: false, error: 'Geçmiş hava verisi alınamadı.' }; }
      },
      yukseklik: async noktalar => {
        if (!Array.isArray(noktalar) || !noktalar.length || noktalar.length > 100) return { ok: false, error: 'Nokta sayısı uygun değil.' };
        if (noktalar.some(p => !konum(p[0], p[1]))) return { ok: false, error: 'Konum uygun değil.' };
        try {
          const v = await jsonGetir('https://api.open-meteo.com/v1/elevation?latitude=' + noktalar.map(p => (+p[0]).toFixed(5)).join(',') + '&longitude=' + noktalar.map(p => (+p[1]).toFixed(5)).join(','));
          return Array.isArray(v.elevation) ? { ok: true, yukseklik: v.elevation } : { ok: false, error: 'Yükseklik alınamadı.' };
        } catch (e) { return { ok: false, error: 'Yükseklik verisi alınamadı.' }; }
      }
    },
    // Fiyatlar her gün sitenin kendisi tarafından borsalardan ve halden toplanıp veri/fiyatlar.json'a yazılır
    fiyat: {
      internet: async () => {
        ben();
        try { const j = await jsonGetir('veri/fiyatlar.json?t=' + Date.now()); return j; }
        catch (e) { return { ok: false, fiyatlar: {}, error: 'Fiyatlar alınamadı. İnternet bağlantını kontrol et.' }; }
      }
    },
    auth: {
      resume: async () => { await hazir; return oturum ? acik(kullanici(oturum)) : null; },
      register: async p => { await hazir; return register(p || {}); },
      login: async p => {
        await hazir;
        const u = adla(((p && p.username) || '').trim());
        if (!(await dogru(u, p && p.password))) return { ok: false, error: 'Kullanıcı adı veya şifre hatalı.' };
        u.last_login = simdi(); D.meta.last_user = p.rememberUser ? u.username : ''; if (u.il) D.meta.last_il = u.il; kaydetD();
        oturumAc(u.id); setTimeout(denetle, 1500);
        return { ok: true, user: acik(u) };
      },
      logout: async () => { oturumAc(null); return true; },
      updateProfile: async ({ displayName, il } = {}) => {
        const u = ben(); displayName = (displayName || '').trim();
        if (!displayName) return { ok: false, error: 'Ad boş olamaz.' };
        if (displayName.length > 60) return { ok: false, error: 'Ad en fazla 60 karakter olabilir.' };
        u.display_name = displayName; u.il = il ? String(il).slice(0, 40) : null; if (u.il) D.meta.last_il = u.il; kaydetD();
        return { ok: true, user: acik(u) };
      },
      changePassword: async ({ current, next } = {}) => {
        const u = ben(); if (!(await dogru(u, current))) return { ok: false, error: 'Mevcut şifre hatalı.' };
        const e = sifreHata(next); if (e) return { ok: false, error: e };
        u.salt = rastgele(16); u.pass_hash = await ozet(next, u.salt); kaydetD();
        return { ok: true };
      },
      deleteAccount: async ({ password } = {}) => {
        const u = ben(); if (!(await dogru(u, password))) return { ok: false, error: 'Şifre hatalı.' };
        D.users = D.users.filter(x => x.id !== u.id);
        for (const t of ['settings', 'userdata', 'kayitlar']) delete D[t][u.id];
        kaydetD(); oturumAc(null);
        return { ok: true };
      },
      pickAvatar: async () => {
        const u = ben(), f = await dosyaSec('image/*'); if (!f) return { ok: false, canceled: true };
        try {
          const bmp = await createImageBitmap(f), s = Math.min(bmp.width, bmp.height), c = document.createElement('canvas');
          c.width = c.height = 256;
          c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
          u.avatar = c.toDataURL('image/jpeg', 0.88); kaydetD();
          return { ok: true, user: acik(u) };
        } catch (e) { return { ok: false, error: 'Bu dosya açılamadı. PNG ya da JPG bir resim seç.' }; }
      },
      removeAvatar: async () => { const u = ben(); u.avatar = null; kaydetD(); return { ok: true, user: acik(u) }; },
      setIl: async il => { const u = ben(); u.il = il ? String(il).slice(0, 40) : null; if (il) D.meta.last_il = il; kaydetD(); return { ok: true, user: acik(u) }; }
    },
    settings: {
      get: async () => ayarlar(ben().id),
      set: async (key, value) => {
        const u = ben();
        if (!(key in VARSAYILAN) || key === 'otoYedekKlasor') return { ok: false, error: 'Bilinmeyen ayar.' };
        if (key === 'notifications' && String(value) === 'true' && 'Notification' in window && Notification.permission !== 'granted') {
          const izin = await Notification.requestPermission().catch(() => 'denied');
          if (izin !== 'granted') setTimeout(() => window.toast && toast('Telefon bildirim izni vermedi. iPhone\'da önce Krop+\'ı ana ekrana eklemelisin.', 'warn'), 300);
        }
        (D.settings[u.id] = D.settings[u.id] || {})[key] = String(value); kaydetD();
        return { ok: true, settings: ayarlar(u.id) };
      }
    },
    data: {
      get: async key => { const u = ben(); return VERI_ANAHTAR.has(key) ? ((D.userdata[u.id] || {})[key] ?? null) : null; },
      set: async (key, value) => {
        const u = ben(); if (!VERI_ANAHTAR.has(key)) return { ok: false, error: 'Bilinmeyen veri.' };
        const json = JSON.stringify(value ?? null); if (json.length > 200000) return { ok: false, error: 'Veri çok büyük.' };
        (D.userdata[u.id] = D.userdata[u.id] || {})[key] = JSON.parse(json); kaydetD();
        return { ok: true };
      }
    },
    kayit: {
      hepsi: async () => hepsi(ben().id),
      kaydet: async (tur, veri) => kaydet(ben().id, tur, veri),
      sil: async (tur, id) => sil(ben().id, tur, id)
    },
    yedek: {
      icerik: async () => { const u = ben(); return { icerik: yedekOzet(disaAl(u.id)), son: D.meta['son_yedek_' + u.id] || null }; },
      al: async () => {
        const u = ben(), ad = `Krop-yedek-${u.username}-${new Date().toISOString().slice(0, 10)}.kropyedek`;
        indir(ad, JSON.stringify(disaAl(u.id)));
        const t = simdi(); D.meta['son_yedek_' + u.id] = t; kaydetD();
        return { ok: true, dosya: ad + ' (İndirilenler)', son: t };
      },
      sec: async () => {
        ben(); const f = await dosyaSec('.kropyedek,application/json,*/*'); if (!f) return { ok: false, canceled: true };
        if (f.size > 50 * 1024 * 1024) return { ok: false, error: 'Dosya çok büyük; bu bir Krop+ yedeği olamaz.' };
        let y; try { y = JSON.parse(await f.text()); } catch (e) { return { ok: false, error: 'Bu dosya bir Krop+ yedeği değil ya da bozuk.' }; }
        const h = yedekDogrula(y); if (h) return { ok: false, error: h };
        bekleyenYedek = y;
        return { ok: true, tarih: y.tarih, surum: y.surum, kaynak: y.kaynak, icerik: yedekOzet(y) };
      },
      yukle: async () => {
        const u = ben(); if (!bekleyenYedek) return { ok: false, error: 'Önce bir yedek dosyası seç.' };
        const once = JSON.stringify(D);
        try { geriYukle(u.id, bekleyenYedek); if (!kaydetD()) throw new Error('yer'); }
        catch (e) { D = JSON.parse(once); return { ok: false, error: 'Geri yükleme yapılamadı; hiçbir şey değiştirilmedi.' }; }
        bekleyenYedek = null;
        return { ok: true, user: acik(u), settings: ayarlar(u.id) };
      },
      otoDurum: async () => ({ secim: 'kapali', klasor: '', son: null }),
      otoDenetle: async () => ({ ok: true, yapilmadi: true }),
      otoKlasorSec: async () => ({ ok: false, canceled: true })
    },
    uygulama: {
      arkaplan: async () => ({ arkaplan: false, acilis: false, tasinabilir: true }),
      arkaplanAyarla: async () => ({ arkaplan: false, acilis: false, tasinabilir: true })
    },
    on: (kanal, cb) => { if (dinleyici[kanal]) dinleyici[kanal].push(cb); },
    window: {
      setTheme: async t => {
        let m = document.querySelector('meta[name="theme-color"]');
        if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
        if (t && /^#[0-9a-f]{6}$/i.test(t.color)) m.content = t.color;
        return true;
      }
    },
    bildirim
  };
})();
