/* Verim motoru: window.VERIM_MODELI (data/verim-modeli.js) ile ilçe × ürün beklenen verimi ve aralığı.
   Model dosyası betikler/son_model.py ile üretilir; burada yalnızca hesap yapılır. */
'use strict';
const VerimMotoru = (function () {
  const M = (typeof window !== 'undefined' ? window : globalThis).VERIM_MODELI;
  if (!M) return null;
  const usKod = Object.fromEntries(M.us.map((u, i) => [u, i]));
  const NS = M.ozellik.length;                       // sayısal özellik sayısı; 'us' onlardan sonra gelir
  const yil = 2025;                                   // eğitimdeki son yıl

  function gbm(x, c) {
    let s = M.gbm.taban;
    for (const a of M.gbm.agaclar) {
      let i = a.k;
      while (i >= 0) {
        const f = a.f[i], t = a.t[i];
        const sol = Array.isArray(t) ? t.includes(c) : (f === NS ? c : x[f]) <= t;
        i = sol ? a.l[i] : a.r[i];
      }
      s += a.v[-i - 1];
    }
    return s;
  }

  function nn(x, c) {
    let h = x.map((v, j) => (v - M.nn.ort[j]) / M.nn.ss[j]);
    for (let j = 0; j < M.us.length; j++) h.push(j === c ? 1 : 0);
    const L = M.nn.W.length;
    for (let k = 0; k < L; k++) {
      const W = M.nn.W[k], b = M.nn.b[k], o = b.slice();
      for (let i = 0; i < h.length; i++) { const hi = h[i]; if (hi === 0) continue; const Wi = W[i]; for (let j = 0; j < o.length; j++) o[j] += hi * Wi[j]; }
      h = k < L - 1 ? o.map(v => (v > 0 ? v : 0)) : o;
    }
    return h[0];
  }

  // Ham sapma (log ölçek); test için dışarı açık
  function sapma(x, c) { return M.w * gbm(x, c) + (1 - M.w) * nn(x, c); }

  // Bu ürün kuru/sulu ayrımlı mı? Değilse 'toplam' kullanılır
  function anahtar(urun, sulu) {
    const k = `${urun}|${sulu ? 'sulu' : 'kuru'}`;
    if (k in usKod) return k;
    return `${urun}|toplam` in usKod ? `${urun}|toplam` : null;
  }

  /* ilceKod, TÜİK ürün adı, sulu (true/false) → { verim, alt, ust, guven, ekiliyor } ya da null */
  function tahmin(ilceKod, urun, sulu) {
    const I = M.ilce[ilceKod], k = anahtar(urun, sulu);
    if (!I || !k) return null;
    const c = usKod[k], g = (M.gecmis[ilceKod] || {})[c];
    const x = I.x.concat([yil, g ? g[0] : 0, g ? 1 : 0]);
    const y = M.medyan[c] + sapma(x, c);
    const a = M.aralik[g ? 'var' : 'yok'][urun] || [-0.4, 0.4];
    const genislik = Math.exp(a[1]) - Math.exp(a[0]);
    const guven = !g ? 'düşük' : g[1] >= 5 && genislik < 0.7 ? 'yüksek' : 'orta';
    return { verim: Math.exp(y), alt: Math.exp(y + a[0]), ust: Math.exp(y + a[1]), guven, ekiliyor: !!g, ayrimli: !k.endsWith('|toplam') };
  }

  const norm = s => String(s || '').toLocaleLowerCase('tr').replace(/\s+(ili|ilçesi|merkez)$/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  // Tarlanın ilçesi: önce il + ilçe adıyla, olmazsa merkez koordinatına en yakın ilçe
  function ilceBul(t) {
    if (t && t.il && t.ilce) {
      const il = norm(t.il), ic = norm(t.ilce);
      for (const [kod, v] of Object.entries(M.ilce)) if (norm(v.il) === il && norm(v.ilce) === ic) return +kod;
    }
    const m = t && t.merkez;
    if (m && m.length === 2) {
      let en = null, ed = Infinity;
      for (const [kod, v] of Object.entries(M.ilce)) {
        const dx = (v.lon - m[1]) * Math.cos(m[0] * Math.PI / 180), dy = v.lat - m[0], dd = dx * dx + dy * dy;
        if (dd < ed) { ed = dd; en = +kod; }
      }
      return en;
    }
    if (t && t.il) {  // yalnız il biliniyorsa il merkezine en yakın: ilin adı ilçe adıyla eşleşen ya da "Merkez"
      const il = norm(t.il);
      const ad = Object.entries(M.ilce).filter(([, v]) => norm(v.il) === il);
      const m2 = ad.find(([, v]) => norm(v.ilce) === il || /merkez/i.test(v.ilce));
      return m2 ? +m2[0] : ad.length ? +ad[0][0] : null;
    }
    return null;
  }

  const urunler = () => [...new Set(M.us.map(u => u.split('|')[0]))];
  return { tahmin, ilceBul, urunler, ilce: k => M.ilce[k], sapma, usKod, kaynak: M.kaynak };
})();
if (typeof module !== 'undefined') module.exports = VerimMotoru;
