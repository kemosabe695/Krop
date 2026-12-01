/* Tarla ve seralarım: harita, liste, ayrıntı. Tarlada: genel / analiz / geçmiş. Serada ek olarak: sera iklimi.
   Kayıtlar veritabanına yazılır. Konum: haritaya tıklayarak işaretlenir; sınır çizimi sonraki adımda. */
'use strict';
(function () {
  let map = null, layers = {}, secili = null, sekme = 'genel', konumModu = false;
  // Sınır çizimi: köşe noktaları, çizim katmanı ve sürüklenebilir köşe işaretleri
  let cizim = null;

  // Çokgenin yeryüzündeki alanı (m²) — küresel yaklaşım, tarla ölçeğinde %0,1'den az sapma
  function alanM2(noktalar) {
    const R = 6378137, rad = Math.PI / 180;
    let a = 0;
    for (let i = 0; i < noktalar.length; i++) {
      const [la1, lo1] = noktalar[i], [la2, lo2] = noktalar[(i + 1) % noktalar.length];
      a += (lo2 - lo1) * rad * (2 + Math.sin(la1 * rad) + Math.sin(la2 * rad));
    }
    return Math.abs(a * R * R / 2);
  }
  // Eğim ve bakı
  const EGIM = [['duz', 'Düz (%0–2)'], ['hafif', 'Hafif eğimli (%2–6)'], ['orta', 'Orta eğimli (%6–12)'], ['dik', 'Dik (%12–20)'], ['cokdik', 'Çok dik (%20 üstü)']];
  const BAKI = ['Düz', 'Kuzey', 'Kuzeydoğu', 'Doğu', 'Güneydoğu', 'Güney', 'Güneybatı', 'Batı', 'Kuzeybatı'];
  const egimSinif = y => y < 2 ? 'duz' : y < 6 ? 'hafif' : y < 12 ? 'orta' : y < 20 ? 'dik' : 'cokdik';
  function noktaIcinde(p, n) {
    let ic = false;
    for (let i = 0, j = n.length - 1; i < n.length; j = i++) {
      const [yi, xi] = n[i], [yj, xj] = n[j];
      if ((yi > p[0]) !== (yj > p[0]) && p[1] < (xj - xi) * (p[0] - yi) / (yj - yi) + xi) ic = !ic;
    }
    return ic;
  }
  // Sınırın köşeleri ve içinden alınan noktaların yüksekliklerine bir düzlem oturtur: eğim (%) ve bakı (yamacın baktığı yön)
  async function egimHesapla(t) {
    const n = t.sinir, [la0, lo0] = merkezi(n);
    const lats = n.map(p => p[0]), lons = n.map(p => p[1]);
    const noktalar = n.slice(0, 40).concat([[la0, lo0]]);
    for (let i = 1; i <= 7 && noktalar.length < 100; i++) for (let j = 1; j <= 7 && noktalar.length < 100; j++) {
      const p = [Math.min(...lats) + (Math.max(...lats) - Math.min(...lats)) * i / 8, Math.min(...lons) + (Math.max(...lons) - Math.min(...lons)) * j / 8];
      if (noktaIcinde(p, n)) noktalar.push(p);
    }
    const r = await window.krop.weather.yukseklik(noktalar);
    if (!r || !r.ok) return { ok: false, error: (r && r.error) || 'Yükseklik verisi alınamadı.' };
    const kx = 111320 * Math.cos(la0 * Math.PI / 180), ky = 110540;
    const X = noktalar.map(p => (p[1] - lo0) * kx), Y = noktalar.map(p => (p[0] - la0) * ky), Z = r.yukseklik;
    // En küçük kareler: z = a·x + b·y + c
    let sxx = 0, sxy = 0, syy = 0, sxz = 0, syz = 0, sx = 0, sy = 0, sz = 0; const m = X.length;
    for (let i = 0; i < m; i++) { sxx += X[i] * X[i]; sxy += X[i] * Y[i]; syy += Y[i] * Y[i]; sxz += X[i] * Z[i]; syz += Y[i] * Z[i]; sx += X[i]; sy += Y[i]; sz += Z[i]; }
    const mx = sx / m, my = sy / m, mz = sz / m;
    const cxx = sxx / m - mx * mx, cxy = sxy / m - mx * my, cyy = syy / m - my * my, cxz = sxz / m - mx * mz, cyz = syz / m - my * mz;
    const det = cxx * cyy - cxy * cxy;
    if (!(Math.abs(det) > 1e-6)) return { ok: false, error: 'Tarla bu hesap için çok küçük.' };
    const a = (cxz * cyy - cyz * cxy) / det, b = (cyz * cxx - cxz * cxy) / det;
    const yuzde = Math.sqrt(a * a + b * b) * 100;
    const yon = (Math.atan2(-a, -b) * 180 / Math.PI + 360) % 360;
    const baki = yuzde < 2 ? 'Düz' : BAKI[1 + Math.round(yon / 45) % 8];
    return { ok: true, yuzde: +yuzde.toFixed(1), egim: egimSinif(yuzde), baki, fark: Math.round(Math.max(...Z) - Math.min(...Z)) };
  }
  // Eğim ve bakıya göre kısa öneriler
  function egimNotlari(t) {
    const N = [], e = t.egim, kuzey = /^Kuzey/.test(t.baki || ''), guney = /^Güney/.test(t.baki || '');
    if (['orta', 'dik', 'cokdik'].includes(e) && t.sulama === 'salma') N.push(['warn', 'Eğimli tarlada salma ya da karık sulama su kaybına ve toprak taşınmasına yol açar; damla ya da yağmurlama daha uygun.']);
    if (['dik', 'cokdik'].includes(e)) N.push(['warn', 'Toprağı eğime dik yönde sür; erozyonu azaltır. Çok dik kısımlarda çayır, mera ya da kapari, lavanta gibi çok yıllık bitkiler düşünülebilir.']);
    if (kuzey && e !== 'duz') N.push(['info', 'Kuzeye bakan yamaç ilkbaharda daha geç ısınır ve daha geç kurur; ekim ve hasat birkaç gün gecikebilir, don riski biraz daha yüksektir.']);
    if (guney && e !== 'duz') N.push(['info', 'Güneye bakan yamaç erken ısınır ve çabuk kurur; erkenci ürünler için avantaj, yazın su ihtiyacı daha fazla.']);
    return N.length ? `<div class="stack" style="gap:8px;margin-top:14px">${N.map(([c, m]) => `<div class="alert ${c}" style="padding:10px 12px"><div class="a-ico">${icon(c === 'warn' ? 'uyari' : 'tarlalar')}</div><div><p style="margin:0">${esc(m)}</p></div></div>`).join('')}</div>` : '';
  }
  const merkezi = n => [n.reduce((s, p) => s + p[0], 0) / n.length, n.reduce((s, p) => s + p[1], 0) / n.length];
  const yerler = () => ORNEK.tarlalar;
  const seraMi = t => t.tur === 'sera';
  const secenek = (liste, sec) => liste.map(([id, ad]) => `<option value="${id}"${id === sec ? ' selected' : ''}>${esc(ad)}</option>`).join('');
  const sulamaSec = sec => SULAMA.map(s => `<option value="${s.id}"${s.id === sec ? ' selected' : ''}>${esc(s.ad)}</option>`).join('');
  const DONANIM = ['perde', 'golge', 'co2', 'bombus', 'aydinlatma', 'yagmursuyu', 'otomasyon', 'sensor'];
  const ilMerkez = il => { const i = window.ILLER.find(x => x.ad === il); return i ? [i.lat, i.lon] : [39, 35]; };
  const alanYazi = t => seraMi(t) ? `${fmt(t.dekar * 1000)} m²` : `${fmt(t.dekar, 1)} da`;

  // Örnek yerler için merkez, alan ve açıdan dikdörtgen sınır üretir.
  function sinir(t) {
    if (Array.isArray(t.sinir) && t.sinir.length >= 3) return t.sinir;
    if (!Array.isArray(t.merkez) || t.merkez.length !== 2 || !(t.dekar > 0)) return null;
    const A = t.dekar * 1000, oran = seraMi(t) ? 2.5 : 1.6, a = Math.sqrt(A * oran), b = A / a, r = (t.aci || 0) * Math.PI / 180;
    const mLat = 111320, mLon = 111320 * Math.cos(t.merkez[0] * Math.PI / 180);
    return [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]].map(([x, y]) => {
      const xr = x * Math.cos(r) - y * Math.sin(r), yr = x * Math.sin(r) + y * Math.cos(r);
      return [t.merkez[0] + yr / mLat, t.merkez[1] + xr / mLon];
    });
  }

  // Yeni tarla ve düzenleme için aynı form
  function tarlaForm(t) {
    t = t || { il: state.user.il || '' };
    return `
      <div class="form-grid">
        <div><label>Tarla adı</label><input name="ad" maxlength="60" value="${esc(t.ad || '')}" placeholder="ör. Değirmen önü"></div>
        <div><label>Bu sezon ekili (isteğe bağlı)</label><input name="urun" maxlength="80" value="${esc(t.urun || '')}" placeholder="ör. Buğday"></div>
        <div><label>İl</label><select name="il">${ilSecenek(t.il || '')}</select></div>
        <div><label>İlçe</label><input name="ilce" maxlength="60" value="${esc(t.ilce || '')}"></div>
        <div><label>Alan</label><div class="unit"><input name="dekar" data-tip="n" data-ad="Alan" inputmode="decimal" value="${t.dekar ? sayiYaz(t.dekar, 1) : ''}"><em>dekar</em></div><p class="hint">${Array.isArray(t.sinir) ? 'Haritada çizdiğin sınırdan hesaplandı.' : 'Bilmiyorsan yaklaşık yaz; haritada sınırını çizince kendiliğinden düzelir.'}</p></div>
        <div><label>Sulama yöntemi</label><select name="sulama">${sulamaSec(t.sulama || 'kuru')}</select></div>
        <div><label>Eğim</label><select name="egim"><option value="">Bilmiyorum</option>${EGIM.map(([k, a]) => `<option value="${k}"${k === t.egim ? ' selected' : ''}>${a}</option>`).join('')}</select>
          ${t.egimYuzde != null ? `<p class="hint">Haritadan hesaplanan: yaklaşık %${fmt(t.egimYuzde, 1)}</p>` : ''}</div>
        <div><label>Yamacın baktığı yön</label><select name="baki"><option value="">Bilmiyorum</option>${BAKI.map(b => `<option${b === t.baki ? ' selected' : ''}>${b}</option>`).join('')}</select></div>
      </div>`;
  }
  function tarlaGenel(t) {
    return `<div id="t-form">${tarlaForm(t)}</div>${egimNotlari(t)}
      <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
        <button class="btn" type="button" id="t-kaydet">Kaydet</button>
        <button class="btn ghost" type="button" data-ciz>${icon('tarlalar')} ${Array.isArray(t.sinir) ? 'Sınırı düzenle' : 'Haritada sınırını çiz'}</button>
        ${Array.isArray(t.sinir) ? `<button class="btn ghost" type="button" id="t-egim">Eğimi haritadan hesapla</button>` : `<button class="btn ghost" type="button" data-konum>${icon('konum')} ${t.merkez ? 'Konumu değiştir' : 'Yalnızca konumunu işaretle'}</button>`}
        <button class="btn ghost danger" type="button" id="t-sil" style="margin-left:auto">Sil</button>
      </div>`;
  }
  // Formdan tarla kaydı oluşturur (eski kaydın formda olmayan alanları korunur)
  function tarlaOku(kok, eski) {
    const f = formOku(kok);
    if (!zorunluMu(f, [['ad', 'Tarla adı'], ['dekar', 'Alan']])) return null;
    if (!(f.dekar > 0)) { toast('Alan sıfırdan büyük olmalı.', 'err'); return null; }
    const y = Object.assign({}, eski || { tur: 'tarla' }, f);
    if (!eski || eski.egim !== f.egim) delete y.egimYuzde; // elle değiştirildiyse hesaplanan yüzde artık geçerli değil
    return y;
  }
  function seraOku(kok, eski) {
    const f = formOku(kok);
    if (!zorunluMu(f, [['ad', 'Sera adı'], ['m2', 'Alan']])) return null;
    if (!(f.m2 > 0)) { toast('Alan sıfırdan büyük olmalı.', 'err'); return null; }
    const sera = Object.assign({}, (eski && eski.sera) || {});
    for (const k of ['tip', 'ortam', 'sulama', 'isitma', 'havalandirma', 'donem', ...DONANIM]) sera[k] = f[k] ?? false;
    return Object.assign({}, eski || { tur: 'sera' }, { ad: f.ad, urun: f.urun, il: f.il, ilce: f.ilce, dekar: f.m2 / 1000, sera });
  }

  function seraForm(t) {
    const s = (t && t.sera) || {};
    const kutu = (k, ad, ac) => `<label class="check"><input type="checkbox" name="${k}" ${s[k] ? 'checked' : ''}><span>${ad}${ac ? ` <span class="faint" style="font-size:.8rem">· ${ac}</span>` : ''}</span></label>`;
    return `
      <div class="form-grid">
        <div><label>Sera adı</label><input name="ad" maxlength="60" value="${esc(t ? t.ad : '')}" placeholder="ör. Büyük sera"></div>
        <div><label>Bu dönem yetişen (isteğe bağlı)</label><input name="urun" maxlength="80" value="${esc(t ? t.urun || '' : '')}" placeholder="ör. Domates"></div>
        <div><label>İl</label><select name="il">${ilSecenek(t ? t.il : (state.user.il || ''))}</select></div>
        <div><label>İlçe</label><input name="ilce" maxlength="60" value="${esc(t ? t.ilce || '' : '')}"></div>
        <div><label>Alan</label><div class="unit"><input name="m2" data-tip="n" data-ad="Alan" inputmode="decimal" value="${t ? sayiYaz(t.dekar * 1000, 0) : ''}"><em>m²</em></div>${t ? `<p class="hint">${fmt(t.dekar, 1)} dekar</p>` : ''}</div>
        <div><label>Sera tipi</label><select name="tip">${secenek(SERA.tip, s.tip)}</select></div>
        <div><label>Yetiştirme ortamı</label><select name="ortam">${secenek(SERA.ortam, s.ortam)}</select></div>
        <div><label>Sulama</label><select name="sulama">${secenek(SERA.sulama, s.sulama || (s.ortam && s.ortam !== 'toprak' ? 'fertigasyon' : 'damla'))}</select></div>
        <div><label>Isıtma</label><select name="isitma">${secenek(SERA.isitma, s.isitma)}</select></div>
        <div><label>Havalandırma</label><select name="havalandirma">${secenek(SERA.havalandirma, s.havalandirma)}</select></div>
        <div class="full"><label>Üretim dönemi</label><select name="donem">${secenek(SERA.donem, s.donem)}</select></div>
      </div>
      <label style="margin-top:16px">Donanım</label>
      <div class="form-grid" style="gap:0 14px">
        ${kutu('perde', 'Enerji / ısı perdesi', 'ısıtma giderini azaltır')}${kutu('golge', 'Gölgeleme')}
        ${kutu('co2', 'CO₂ gübrelemesi')}${kutu('bombus', 'Bombus arısı (tozlaşma)')}
        ${kutu('aydinlatma', 'Ek aydınlatma (LED)')}${kutu('yagmursuyu', 'Yağmur suyu toplama')}
        ${kutu('otomasyon', 'İklim kontrol bilgisayarı')}${kutu('sensor', 'Sıcaklık / nem sensörü')}
      </div>`;
  }

  function seraGenel(t) {
    return `<div id="t-form">${seraForm(t)}</div>
      <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
        <button class="btn" type="button" id="t-kaydet">Kaydet</button>
        <button class="btn ghost" type="button" data-ciz>${icon('tarlalar')} ${Array.isArray(t.sinir) ? 'Sınırı düzenle' : 'Haritada sınırını çiz'}</button>
        ${Array.isArray(t.sinir) ? '' : `<button class="btn ghost" type="button" data-konum>${icon('konum')} ${t.merkez ? 'Konumu değiştir' : 'Yalnızca konumunu işaretle'}</button>`}
        <button class="btn ghost danger" type="button" id="t-sil" style="margin-left:auto">Sil</button>
      </div>`;
  }

  function analizHTML(t) {
    const set = ORNEK.toprakSetleri.find(x => x.id === t.toprakSet);
    const bagli = ORNEK.toprakSetleri.filter(x => x.tarla === t.id);
    const alanlar = set ? analizAlanlari(set.tur).flatMap(([, a]) => a) : [];
    const ozet = set ? alanlar.filter(([k, , , lo, hi]) => set.d[k] != null && ((lo != null && set.d[k] < lo) || (hi != null && set.d[k] > hi))) : [];
    return `
      <label>Önerilerde kullanılan analiz</label>
      <select id="t-analiz">${ORNEK.toprakSetleri.map(x => `<option value="${x.id}"${x.id === t.toprakSet ? ' selected' : ''}>${esc(ANALIZ_TUR[x.tur])} · ${esc(x.ad)}</option>`).join('')}<option value=""${set ? '' : ' selected'}>— Analiz yok (il ortalaması) —</option></select>
      ${seraMi(t) ? `<p class="hint">Serada toprak analizinin yanında sulama suyu ve (topraksız serada) besin çözeltisi analizi de önemlidir.</p>` : ''}
      ${set ? `<div class="stack" style="gap:8px;margin-top:16px">
        ${ozet.length ? ozet.map(([k, ad, birim, lo]) => `<div class="alert ${lo != null && set.d[k] < lo ? 'risk' : 'warn'}" style="padding:10px 14px"><div><b>${esc(ad)}: ${sayiTR(set.d[k])} ${esc(birim)}</b><p>${lo != null && set.d[k] < lo ? 'Düşük' : 'Yüksek'} · önerilerde dikkate alınıyor</p></div></div>`).join('')
          : '<p class="muted">Girilen değerlerde dikkat edilecek bir şey yok.</p>'}
      </div>` : ''}
      ${bagli.length > 1 ? `<p class="hint" style="margin-top:12px">Bu yere bağlı diğer analizler: ${bagli.filter(x => x.id !== t.toprakSet).map(x => esc(x.ad)).join(', ')}</p>` : ''}
      <button class="btn ghost" type="button" data-go="toprak" style="margin-top:16px">${icon('toprak')} Analizlere git</button>`;
  }

  function gecmisHTML(t) {
    const rows = ORNEK.gecmis.filter(g => g.tarla === t.id);
    if (!rows.length) return '<p class="muted">Henüz kayıt yok.</p><button class="btn ghost" type="button" data-go="gecmis">Deftere git</button>';
    return `<table class="tbl"><thead><tr><th>Sezon</th><th>Ürün</th><th class="num">Alan</th><th class="num">Verim</th>${seraMi(t) ? '<th class="num">Hasat</th>' : '<th>Sulama</th>'}</tr></thead><tbody>
      ${rows.map(g => `<tr><td>${g.yil}${g.donem ? ` <span class="faint">· ${esc(g.donem)}</span>` : ''}</td><td>${esc(g.urun)}</td><td class="num">${seraMi(t) ? fmt(g.dekar * 1000) + ' m²' : fmt(g.dekar) + ' da'}</td>
        <td class="num">${g.verim ? fmt(g.verim) + ' kg/da' : '—'}</td>${seraMi(t) ? `<td class="num">${g.hasatlar ? g.hasatlar.length + ' kesim' : '—'}</td>` : `<td>${esc(sulamaAd(g.sulama))}</td>`}</tr>`).join('')}
    </tbody></table>
    <button class="btn ghost" type="button" data-go="gecmis" style="margin-top:14px">Deftere git</button>`;
  }

  function iklimHTML(t) {
    const s = t.sera || {}, k = t.iklim || {};
    const v = (a, vars) => k[a] != null ? sayiYaz(k[a], 0) : vars;
    return `
      <div class="alert info" style="margin-bottom:14px"><div class="a-ico">${icon('sera')}</div>
        <div><b>Sera içi sensör bağlı değil</b><p>İleride serana koyduğun sıcaklık, nem, CO₂ ve ışık sensörleri buraya bağlanabilecek. O zamana kadar uyarılar dış hava tahminine ve aşağıdaki hedeflere göre hesaplanır.</p></div></div>
      <h3>Hedef iklim</h3><div class="sub">Bu değerlerin dışına çıkılması beklenirse Hava ve uyarılar sayfasında uyarı çıkar.</div>
      <div class="form-grid three" id="t-iklim">
        <div><label>Gündüz en düşük</label><div class="unit"><input name="gMin" data-tip="n" data-ad="Gündüz en düşük" value="${v('gMin', 18)}"><em>°C</em></div></div>
        <div><label>Gündüz en yüksek</label><div class="unit"><input name="gMax" data-tip="n" data-ad="Gündüz en yüksek" value="${v('gMax', 28)}"><em>°C</em></div></div>
        <div><label>Gece en düşük</label><div class="unit"><input name="geceMin" data-tip="n" data-ad="Gece en düşük" value="${v('geceMin', s.isitma === 'yok' ? 8 : 12)}"><em>°C</em></div></div>
        <div><label>Nem üst sınırı</label><div class="unit"><input name="nemUst" data-tip="n" data-ad="Nem üst sınırı" value="${v('nemUst', 85)}"><em>%</em></div></div>
        <div><label>Nem alt sınırı</label><div class="unit"><input name="nemAlt" data-tip="n" data-ad="Nem alt sınırı" value="${v('nemAlt', 55)}"><em>%</em></div></div>
        <div><label>CO₂ hedefi</label><div class="unit"><input name="co2" data-tip="n" data-ad="CO₂ hedefi" value="${v('co2', s.co2 ? 800 : '')}" placeholder="—"><em>ppm</em></div></div>
      </div>
      <div style="display:flex;gap:8px;margin-top:16px">
        <button class="btn" type="button" id="t-iklim-kaydet">Kaydet</button>
        <button class="btn ghost" type="button" data-soon>${icon('sera')} Sensör bağla</button>
      </div>`;
  }

  function detay(el) {
    let t = yerler().find(x => x.id === secili);
    if (!t) { t = yerler()[0]; secili = t.id; }
    const box = el.querySelector('#t-detay');
    const tabs = seraMi(t) ? [['genel', 'Genel'], ['iklim', 'Sera iklimi'], ['analiz', 'Analizler'], ['gecmis', 'Geçmiş']] : [['genel', 'Genel'], ['analiz', 'Analizler'], ['gecmis', 'Geçmiş']];
    if (!tabs.some(([k]) => k === sekme)) sekme = 'genel';
    const alt = seraMi(t)
      ? `${[t.ilce, t.il].filter(Boolean).map(esc).join(', ') || 'Konum yok'} · ${alanYazi(t)} · ${esc(seraAd('tip', (t.sera || {}).tip))} · ${esc(seraAd('isitma', (t.sera || {}).isitma))}`
      : `${[t.ilce, t.il].filter(Boolean).map(esc).join(', ') || 'Konum yok'} · ${fmt(t.dekar, 1)} dekar · ${esc(sulamaAd(t.sulama))}`;
    const icerik = { genel: seraMi(t) ? seraGenel : tarlaGenel, iklim: iklimHTML, analiz: analizHTML, gecmis: gecmisHTML }[sekme](t);
    box.innerHTML = `
      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
          <div><h2 style="font-size:1.3rem">${esc(t.ad)} ${seraMi(t) ? '<span class="tag">Sera</span>' : ''}</h2><div class="sub">${alt}</div></div>
          <button class="btn ghost" type="button" data-go="oneri" style="margin:0">${icon('oneri')} Ekin önerileri</button>
        </div>
        <div class="tabs" role="tablist">${tabs.map(([k, ad]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === sekme}">${ad}</button>`).join('')}</div>
        <div>${icerik}</div>
      </div>`;
    el.querySelectorAll('.list-item').forEach(b => b.classList.toggle('active', +b.dataset.t === secili));
    Object.entries(layers).forEach(([id, l]) => l.setStyle({ weight: +id === secili ? 3 : 2, fillOpacity: +id === secili ? 0.3 : 0.12 }));
  }

  function cizimBaslat(el, t) {
    if (!map) return;
    konumModu = false;
    cizim = { t, noktalar: Array.isArray(t.sinir) ? t.sinir.map(p => p.slice()) : [], kat: L.layerGroup().addTo(map) };
    if (layers[t.id]) layers[t.id].setStyle({ opacity: 0.25, fillOpacity: 0.05 });
    el.querySelector('.map-wrap').classList.add('cizim-modu');
    cizimCiz(el);
    el.querySelector('.map-wrap').scrollIntoView({ behavior: 'smooth' });
    if (cizim.noktalar.length) map.fitBounds(L.polygon(cizim.noktalar).getBounds().pad(0.4));
    else if (t.merkez) map.setView(t.merkez, 16);
  }
  function noktaEkle(el, p) { cizim.noktalar.push([+p[0].toFixed(7), +p[1].toFixed(7)]); cizimCiz(el); }
  function cizimCiz(el) {
    const c = cizim; c.kat.clearLayers();
    const renk = '#ffd54a', n = c.noktalar;
    if (n.length >= 2) L.polygon(n, { color: renk, weight: 2.5, fillColor: renk, fillOpacity: n.length >= 3 ? 0.2 : 0, dashArray: '6 4' }).addTo(c.kat);
    n.forEach((p, i) => {
      const m = L.marker(p, { draggable: true, icon: L.divIcon({ className: 'kose' + (i === 0 ? ' ilk' : ''), iconSize: [14, 14] }) }).addTo(c.kat);
      m.on('drag', ev => { const q = ev.target.getLatLng(); n[i] = [+q.lat.toFixed(7), +q.lng.toFixed(7)]; });
      m.on('dragend', () => cizimCiz(el));
      // İlk köşeye tıklamak çizimi bitirir; diğer köşelere tıklamak o köşeyi siler
      m.on('click', () => { if (i === 0 && n.length >= 3) cizimBitir(el); else if (i !== 0 || n.length < 3) { n.splice(i, 1); cizimCiz(el); } });
    });
    const bilgi = el.querySelector('#ciz-bilgi');
    if (bilgi) {
      const seraMi_ = seraMi(c.t), A = n.length >= 3 ? alanM2(n) : 0;
      bilgi.textContent = n.length < 3 ? `${n.length} köşe · en az 3 köşe gerekir` : `${n.length} köşe · ${seraMi_ ? fmt(A) + ' m²' : fmt(A / 1000, 1) + ' dekar'}`;
    }
    const bitir = el.querySelector('#ciz-bitir'); if (bitir) bitir.disabled = n.length < 3;
  }
  function cizimKapat(el) {
    if (!cizim) return;
    cizim.kat.remove(); cizim = null;
    el.querySelector('.map-wrap').classList.remove('cizim-modu');
    Object.entries(layers).forEach(([id, l]) => l.setStyle({ opacity: 1, fillOpacity: +id === secili ? 0.3 : 0.12 }));
  }
  function cizimBitir(el) {
    const c = cizim; if (!c || c.noktalar.length < 3) return;
    const A = alanM2(c.noktalar), sera = seraMi(c.t);
    if (A < 10) { toast('Çizilen alan çok küçük; köşeleri kontrol et.', 'err'); return; }
    const yeni = Object.assign({}, c.t, { sinir: c.noktalar, dekar: +(A / 1000).toFixed(3), merkez: merkezi(c.noktalar) });
    delete yeni.aci;
    openModal({ title: 'Sınır kaydedilsin mi?', ok: 'Kaydet', body: `<p style="margin-top:0"><b>${esc(c.t.ad)}</b> için çizdiğin sınırın alanı
        <b>${sera ? fmt(A) + ' m²' : fmt(A / 1000, 1) + ' dekar'}</b>${sera ? ` (${fmt(A / 1000, 2)} dekar)` : ` (${fmt(A)} m²)`}.</p>
        <p class="hint">Daha önce yazdığın alan (${sera ? fmt(c.t.dekar * 1000) + ' m²' : fmt(c.t.dekar, 1) + ' dekar'}) bununla değiştirilecek.</p>`,
      onOk: () => { kaydet('tarla', yeni).then(k => { if (k) { cizimKapat(el); toast('Sınır kaydedildi.'); go('tarlalar'); } }); } });
  }

  function haritaKur(el) {
    cizim = null;
    if (map) { map.remove(); map = null; }
    if (!window.L) { el.querySelector('#field-map').innerHTML = '<div class="empty" style="height:100%">Harita yüklenemedi.</div>'; return; }
    map = L.map(el.querySelector('#field-map'), { zoomControl: true, attributionControl: true }).setView(ilMerkez(state.user.il), 10);
    map.attributionControl.setPrefix('Leaflet');
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Uydu görüntüsü: Esri' }).addTo(map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, opacity: .8 }).addTo(map);
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#5fbf6a';
    layers = {};
    yerler().forEach(t => {
      const s = sinir(t); if (!s) return;
      const renk = seraMi(t) ? '#9fd8ff' : acc;
      const p = L.polygon(s, { color: renk, weight: 2, fillColor: renk, fillOpacity: .15, dashArray: seraMi(t) ? '5 4' : null }).addTo(map);
      p.bindTooltip(`${t.ad} · ${alanYazi(t)}`, { permanent: true, direction: 'center', className: 'field-label' });
      p.on('click', () => { if (konumModu || cizim) return; secili = t.id; detay(el); });
      layers[t.id] = p;
    });
    const L_ = Object.values(layers);
    if (L_.length) map.fitBounds(L.featureGroup(L_).getBounds().pad(0.25));
    else { const t = yerler().find(x => x.id === secili) || yerler()[0]; if (t && t.il) map.setView(ilMerkez(t.il), 10); }
    // Konum işaretleme: bir sonraki tıklama seçili tarlanın merkezi olur
    map.on('click', async e => {
      if (cizim) { noktaEkle(el, [e.latlng.lat, e.latlng.lng]); return; }
      if (!konumModu) return;
      konumModu = false; el.querySelector('.map-wrap').classList.remove('konum-modu');
      const t = yerler().find(x => x.id === secili); if (!t) return;
      const k = await kaydet('tarla', Object.assign({}, t, { merkez: [+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)] }));
      if (k) { toast('Konum kaydedildi.'); go('tarlalar'); }
    });
  }

  function listeHTML(baslik, liste) {
    if (!liste.length) return '';
    return `<div class="faint" style="font-size:.76rem;font-weight:650;text-transform:uppercase;letter-spacing:.04em;margin:6px 4px 2px">${baslik}</div>` + liste.map(t => `
      <button type="button" class="list-item" data-t="${t.id}">
        <div class="li-ico">${icon(seraMi(t) ? 'sera' : 'tarlalar')}</div>
        <div><b>${esc(t.ad)}</b><span>${alanYazi(t)} · ${seraMi(t) ? esc(seraAd('tip', (t.sera || {}).tip)) : esc(sulamaAd(t.sulama))}</span></div>
      </button>`).join('');
  }

  PAGES.tarlalar = function (el) {
    const tarla = yerler().filter(t => !seraMi(t)), sera = yerler().filter(seraMi), bos = !yerler().length;
    el.innerHTML = head('Tarla ve seralarım',
      `${tarla.length} tarla (${fmt(tarla.reduce((s, t) => s + t.dekar, 0), 1)} da) · ${sera.length} sera (${fmt(sera.reduce((s, t) => s + t.dekar, 0) * 1000)} m²)`,
      `<button class="btn ghost" type="button" id="s-ekle">${icon('sera')} Sera ekle</button><button class="btn" type="button" id="t-ekle">+ Tarla ekle</button>`) + (bos ? bosDurum('tarlalar', 'Henüz tarla ya da sera eklemedin', 'Tarlanı uydu haritasında çizebilir ya da alanını elle yazabilirsin. Hava uyarıları, ekin önerileri ve defter tarlalarına göre çalışır.', `<button class="btn ghost" type="button" data-tikla="s-ekle">Sera ekle</button><button class="btn" type="button" data-tikla="t-ekle">+ Tarla ekle</button>`) : `
      <div class="map-wrap">
        <div id="field-map"></div>
        <div class="map-tools">
          <span class="map-ipucu">Konumu işaretlemek için haritada tarlanın ortasına tıkla</span>
          <span class="ciz-araclar">
            <span class="map-ipucu ciz-ipucu">Köşelere sırayla tıkla · köşeleri sürükleyebilirsin · <b id="ciz-bilgi"></b></span>
            <button class="btn ghost" type="button" id="ciz-geri">Son köşeyi sil</button>
            <button class="btn ghost" type="button" id="ciz-vazgec">Vazgeç</button>
            <button class="btn" type="button" id="ciz-bitir">Bitir</button>
          </span>
          <button class="btn ghost ciz-ac" type="button" data-ciz>${icon('tarlalar')} Sınır çiz</button>
        </div>
      </div>
      <div class="grid-side" style="margin-top:18px">
        <div class="list">${listeHTML('Tarlalar', tarla)}${listeHTML('Seralar', sera)}</div>
        <div id="t-detay"></div>
      </div>`);
    if (!bos) { haritaKur(el); detay(el); }
    el.addEventListener('click', e => {
      const li = e.target.closest('.list-item');
      if (li && cizim) { toast('Önce çizimi bitir ya da vazgeç.'); return; }
      if (li) { secili = +li.dataset.t; detay(el); const l = layers[secili]; if (l && map) map.flyToBounds(l.getBounds().pad(1.2), { duration: .6 }); else if (map) { const t = yerler().find(x => x.id === secili); if (t && t.il) map.flyTo(ilMerkez(t.il), 10, { duration: .6 }); } }
      const t = yerler().find(x => x.id === secili);
      if (e.target.closest('[data-ciz]')) { if (ORNEK_ACIK) { kaydet(); return; } if (!cizim) { cizimBaslat(el, t); toast(`"${t.ad}" için köşelere sırayla tıkla.`); } }
      if (e.target.closest('#ciz-geri') && cizim) { cizim.noktalar.pop(); cizimCiz(el); }
      if (e.target.closest('#ciz-vazgec')) cizimKapat(el);
      if (e.target.closest('#ciz-bitir')) cizimBitir(el);
      if (e.target.closest('[data-konum]')) {
        if (ORNEK_ACIK) { kaydet(); return; }
        konumModu = true; el.querySelector('.map-wrap').classList.add('konum-modu'); el.querySelector('.map-wrap').scrollIntoView({ behavior: 'smooth' });
        toast(`Haritada "${t.ad}" yerine tıkla.`);
      }
      if (e.target.closest('#t-kaydet')) {
        const yeni = seraMi(t) ? seraOku(el.querySelector('#t-form'), t) : tarlaOku(el.querySelector('#t-form'), t);
        if (yeni) kaydet('tarla', yeni).then(k => { if (k) { toast('Kaydedildi.'); go('tarlalar'); } });
      }
      if (e.target.closest('#t-egim')) {
        const b = e.target.closest('#t-egim'); b.disabled = true; b.textContent = 'Hesaplanıyor…';
        egimHesapla(t).then(r => {
          b.disabled = false; b.textContent = 'Eğimi haritadan hesapla';
          if (!r.ok) { toast(r.error, 'err'); return; }
          openModal({ title: 'Eğim hesaplandı', ok: 'Kaydet', body: `<p style="margin-top:0"><b>${esc(t.ad)}</b>: ortalama eğim yaklaşık <b>%${fmt(r.yuzde, 1)}</b> (${esc(EGIM.find(x => x[0] === r.egim)[1])}), yamaç <b>${esc(r.baki)}</b> yönüne bakıyor. Tarla içindeki yükseklik farkı yaklaşık ${fmt(r.fark)} m.</p>
            <p class="hint">Yaklaşık 90 metrelik arazi yükseklik verisinden hesaplandı; küçük tarlalarda ya da tarla içinde set, teras varsa kendi gözlemin daha doğrudur. Kaydettikten sonra elle değiştirebilirsin.</p>`,
            onOk: () => { kaydet('tarla', Object.assign({}, t, { egim: r.egim, egimYuzde: r.yuzde, baki: r.baki })).then(k => { if (k) { toast('Eğim kaydedildi.'); go('tarlalar'); } }); } });
        });
      }
      if (e.target.closest('#t-iklim-kaydet')) {
        const f = formOku(el.querySelector('#t-iklim'));
        if (zorunluMu(f, [])) kaydet('tarla', Object.assign({}, t, { iklim: f })).then(k => { if (k) toast('Hedef iklim kaydedildi.'); });
      }
      if (e.target.closest('#t-sil')) kayitSil('tarla', t.id, t.ad, () => { secili = null; go('tarlalar'); });
      const tb = e.target.closest('[data-tab]');
      if (tb) { sekme = tb.dataset.tab; detay(el); }
      if (e.target.closest('[data-soon]')) soon();
      if (e.target.closest('#t-ekle')) openModal({
        title: 'Yeni tarla', ok: 'Tarlayı kaydet',
        body: tarlaForm(null) + `<p class="hint">Kaydettikten sonra tarlanın yerini haritada işaretleyebilirsin.</p>`,
        onOk: d => { const y = tarlaOku(d, null); if (!y) return false; kaydet('tarla', y).then(k => { if (k) { secili = k.id; sekme = 'genel'; toast('Tarla eklendi. Şimdi haritada sınırını çizebilirsin.'); go('tarlalar'); } }); }
      });
      if (e.target.closest('#s-ekle')) openModal({
        title: 'Yeni sera', ok: 'Serayı kaydet',
        body: seraForm(null) + `<p class="hint">Bilmediğin seçenekleri sonra da doldurabilirsin. Kaydettikten sonra seranın yerini haritada işaretleyebilirsin.</p>`,
        onOk: d => { const y = seraOku(d, null); if (!y) return false; kaydet('tarla', y).then(k => { if (k) { secili = k.id; sekme = 'genel'; toast('Sera eklendi.'); go('tarlalar'); } }); }
      });
    });
    el.addEventListener('change', e => {
      if (e.target.id !== 't-analiz') return;
      const t = yerler().find(x => x.id === secili);
      kaydet('tarla', Object.assign({}, t, { toprakSet: e.target.value ? +e.target.value : null })).then(k => { if (k) { toast('Analiz seçimi kaydedildi.'); detay(el); } });
    });
  };
})();
