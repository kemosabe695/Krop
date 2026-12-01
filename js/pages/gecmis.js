/* Defter: bitkisel ürünler (sezonlar, kesimler) ve hayvansal ürünler (süt, yumurta, bal, et, yapağı). Kayıtlar veritabanına yazılır. */
'use strict';
(function () {
  let filtre = 0, acik = null, tur = 'bitkisel', urunF = 'tumu';
  const sekmeler = () => `<div class="tabs" role="tablist" style="margin-top:-6px">
    <button type="button" role="tab" data-tur="bitkisel" aria-selected="${tur === 'bitkisel'}">Bitkisel ürünler</button>
    <button type="button" role="tab" data-tur="hayvansal" aria-selected="${tur === 'hayvansal'}">Hayvansal ürünler</button></div>`;
  const grupBul = id => ORNEK.hayvanlar.find(h => h.id === id) || {};
  const grupIkon = g => window.hayvanIkon ? hayvanIkon(g.ikon || (HAYVAN.grupIkon[(HAYVAN.turler[g.tur] || {}).grup]) || 'pati') : '';
  const ayYazi = a => new Date(a + '-15').toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
  const URUNLER = ['Süt', 'Yumurta', 'Bal', 'Canlı hayvan satışı', 'Et', 'Yapağı', 'Tiftik / yün', 'Gübre', 'Diğer'];
  const BIRIM = { 'Süt': 'L', 'Yumurta': 'adet' };
  const NEREYE = ['Süt toplama merkezi', 'Peynirci / mandıra', 'Pazar / doğrudan', 'Hayvan pazarı', 'Tüccar', 'Kooperatif', 'Satılmadı (evde kullanıldı)'];
  const BU_YIL = String(new Date().getFullYear());
  const sec = (liste, s) => liste.map(x => `<option${x === s ? ' selected' : ''}>${esc(x)}</option>`).join('');
  const islem = (veri, id) => ORNEK_ACIK ? `<button class="icon-btn" type="button" data-soon title="Düzenle">✎</button>`
    : `<div style="display:flex;gap:2px;justify-content:flex-end"><button class="icon-btn" type="button" data-${veri}-duz="${id}" title="Düzenle">✎</button><button class="icon-btn" type="button" data-${veri}-sil="${id}" title="Sil">✕</button></div>`;

  function hayvansalPencere(k) {
    k = k || { ay: new Date().toISOString().slice(0, 7), urun: 'Süt', birim: 'L', kayit: 'Aylık toplam', nereye: NEREYE[0] };
    const d = openModal({ title: k.id ? 'Ürün kaydını düzenle' : 'Hayvansal ürün kaydı', body: `<div class="form-grid">
        <div><label>Hayvan grubu</label><select name="grup"><option value="">— Seçilmedi —</option>${ORNEK.hayvanlar.map(g => `<option value="${g.id}"${g.id === k.grup ? ' selected' : ''}>${esc(g.ad)}</option>`).join('')}</select></div>
        <div><label>Ürün</label><select name="urun">${sec(URUNLER, k.urun)}</select></div>
        <div><label>Kayıt türü</label><select name="kayit">${sec(['Aylık toplam', 'Tek satış / tek gün'], k.kayit)}</select></div>
        <div><label>Ay</label><input type="month" name="ay" value="${esc(k.ay)}" style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--line);background:var(--bg2);color:var(--text);font:inherit"></div>
        <div><label>Miktar</label><div style="display:flex;gap:8px"><input name="miktar" data-tip="n" data-ad="Miktar" inputmode="decimal" value="${k.miktar != null ? sayiYaz(k.miktar) : ''}" style="flex:1"><select name="birim" style="width:96px">${sec(['L', 'kg', 'adet', 'baş'], k.birim)}</select></div></div>
        <div><label>Satış fiyatı (satıldıysa)</label><div class="unit"><input name="fiyat" data-tip="n" data-ad="Satış fiyatı" inputmode="decimal" value="${k.fiyat != null ? sayiYaz(k.fiyat) : ''}"><em>TL / birim</em></div></div>
        <div><label>Nereye satıldı</label><select name="nereye">${sec(NEREYE, k.nereye)}</select></div>
        <div><label>Not (isteğe bağlı)</label><input name="not" maxlength="200" value="${esc(k.not || '')}"></div></div>`,
      onOk: d => {
        const f = formOku(d);
        if (!zorunluMu(f, [['ay', 'Ay'], ['urun', 'Ürün'], ['miktar', 'Miktar']])) return false;
        if (!(f.miktar > 0)) { toast('Miktar sıfırdan büyük olmalı.', 'err'); return false; }
        f.grup = f.grup ? +f.grup : null;
        kaydet('hayvansal', Object.assign({}, k.id ? k : {}, f)).then(r => { if (r) { toast('Kaydedildi.'); go('gecmis'); } });
      } });
    d.querySelector('[name=urun]').addEventListener('change', e => { const b = BIRIM[e.target.value] || 'kg'; d.querySelector('[name=birim]').value = b; });
  }

  function hayvansalSayfa(el) {
    const HS = ORNEK.hayvansal, yil = HS.filter(h => h.ay.startsWith(ORNEK_ACIK ? '2026' : BU_YIL));
    const gelir = yil.filter(h => !/satılmadı/i.test(h.nereye || '')).reduce((s, h) => s + h.miktar * (h.fiyat || 0), 0), sonAy = HS.length ? HS[0].ay : '';
    const urunler = ['tumu'].concat([...new Set(HS.map(h => h.urun))]);
    const rows = HS.filter(h => urunF === 'tumu' || h.urun === urunF);
    const aylar = [...new Set(HS.map(h => h.ay))].slice(0, 6).reverse();
    const top = (u, a) => HS.filter(h => h.urun === u && h.ay === a).reduce((s, h) => s + h.miktar, 0);
    el.innerHTML = head('Defter', 'Hayvanlarından elde ettiğin ürünleri ve satışlarını kaydet.', `<button class="btn" type="button" id="hs-ekle">+ Ürün kaydı ekle</button>`) + sekmeler() + (!HS.length ? bosDurum('hayvanlar', 'Henüz hayvansal ürün kaydı yok', 'Süt, yumurta, bal, yapağı ya da hayvan satışlarını kaydet. Her gün yazman gerekmez; aylık toplam yeterli.', `<button class="btn" type="button" data-tikla="hs-ekle">+ Ürün kaydı ekle</button>`) : `
      <div class="stats">
        <div class="stat acc"><b>${TL(gelir)}</b><span>bu yıl hayvansal ürün geliri</span></div>
        <div class="stat"><b>${fmt(top('Süt', sonAy))} L</b><span>${esc(ayYazi(sonAy))} süt</span></div>
        <div class="stat"><b>${fmt(top('Yumurta', sonAy))}</b><span>${esc(ayYazi(sonAy))} yumurta</span></div>
        <div class="stat"><b>${fmt(yil.filter(h => h.urun === 'Bal').reduce((s, h) => s + h.miktar, 0))} kg</b><span>bu yıl bal</span></div>
      </div>
      <div class="panel"><h2>Aylık süt</h2><div class="sub">Litre, tüm sağmal gruplar</div>
        ${barChart({ labels: aylar.map(a => new Date(a + '-15').toLocaleDateString('tr-TR', { month: 'short' })), W: 1040, h: 200, series: [{ ad: 'Süt (L)', renk: 'var(--acc)', values: aylar.map(a => top('Süt', a)) }] })}
      </div>
      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px;flex-wrap:wrap">
          <h2>Kayıtlar</h2>
          <div class="seg small wrap">${urunler.map(u => `<button type="button" data-u="${esc(u)}" aria-pressed="${u === urunF}">${u === 'tumu' ? 'Tümü' : esc(u)}</button>`).join('')}</div>
        </div>
        <table class="tbl"><thead><tr><th>Dönem</th><th>Grup</th><th>Ürün</th><th class="num">Miktar</th><th class="num">Fiyat</th><th class="num">Tutar</th><th>Nereye</th><th></th></tr></thead><tbody>
        ${rows.map(h => { const g = grupBul(h.grup); return `<tr><td>${esc(ayYazi(h.ay))}</td><td class="hs-grup">${grupIkon(g)} ${esc(g.ad || '—')}</td>
          <td>${esc(h.urun)}${h.not ? `<div class="faint" style="font-size:.76rem">${esc(h.not)}</div>` : ''}</td><td class="num">${fmt(h.miktar)} ${esc(h.birim)}</td>
          <td class="num">${h.fiyat ? fmt(h.fiyat, 2) + ' TL' : '—'}</td><td class="num up">${h.fiyat ? TL(h.miktar * h.fiyat) : '—'}</td><td class="muted">${esc(h.nereye || '—')}</td>
          <td>${islem('hs', h.id)}</td></tr>`; }).join('')}
        </tbody></table>
        <p class="hint">Her gün tek tek yazmak zorunda değilsin; aylık toplamı girmen yeterli. Satışlar Maliyetler'e gelir olarak kendiliğinden eklenir.</p>
      </div>`);
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-tur]'); if (t) { tur = t.dataset.tur; go('gecmis'); return; }
      const u = e.target.closest('[data-u]'); if (u) { urunF = u.dataset.u; go('gecmis'); return; }
      if (e.target.closest('[data-soon]')) soon();
      if (e.target.closest('#hs-ekle')) hayvansalPencere(null);
      const dz = e.target.closest('[data-hs-duz]'); if (dz) hayvansalPencere(HS.find(h => h.id === +dz.dataset.hsDuz));
      const sl = e.target.closest('[data-hs-sil]'); if (sl) { const h = HS.find(x => x.id === +sl.dataset.hsSil); kayitSil('hayvansal', h.id, `${ayYazi(h.ay)} · ${h.urun} ${fmt(h.miktar)} ${h.birim}`); }
    });
  }
  const yer = id => ORNEK.tarlalar.find(t => t.id === id) || {};
  const sulamaYazi = g => { const y = yer(g.tarla); return y.tur === 'sera' ? seraAd('sulama', (y.sera || {}).sulama || ((y.sera || {}).ortam === 'toprak' ? 'damla' : 'fertigasyon')) : sulamaAd(g.sulama); };
  const alanYazi = g => !g.dekar ? '—' : yer(g.tarla).tur === 'sera' ? fmt(g.dekar * 1000) + ' m²' : fmt(g.dekar, 1) + ' da';
  const trTarih = s => new Date(s + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });

  // Gerçekleşen verimin, o sezon için beklenen verime göre farkı (%)
  const fark = g => g.verim && g.beklenen ? (g.verim / g.beklenen - 1) * 100 : null;
  const farkHTML = g => { const f = fark(g); if (f == null) return '<span class="faint">—</span>';
    const r = Math.round(f); return `<span class="${r > 0 ? 'up' : r < 0 ? 'down' : 'muted'}">${r > 0 ? '+' : r < 0 ? '−' : ''}%${Math.abs(r)}</span>`; };

  function hasatHTML(g) {
    if (!g.hasatlar || !g.hasatlar.length) return `<tr class="hasat-row"><td colspan="10"><div class="hasat-box" style="display:flex;justify-content:space-between;align-items:center;gap:12px">
      <span class="muted">Bu sezon için henüz kesim girilmedi. Her kesimi ayrı girersen verim ve ortalama fiyat kendiliğinden hesaplanır.</span>
      <button class="btn ghost" type="button" data-hasat="${g.id}" style="margin:0;padding:6px 12px">+ Kesim ekle</button></div></td></tr>`;
    const top = g.hasatlar.reduce((a, [, kg]) => a + kg, 0);
    const gelir = g.hasatlar.reduce((a, [, kg, f]) => a + kg * (f || 0), 0), mx = Math.max(...g.hasatlar.map(([, kg]) => kg));
    return `<tr class="hasat-row"><td colspan="10">
      <div class="hasat-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px">
          <b>${g.hasatlar.length} kesim · toplam ${fmt(top)} kg · ${TL(gelir)} · ortalama ${fmt(gelir / top, 2)} TL/kg</b>
          <button class="btn ghost" type="button" data-hasat="${g.id}" style="margin:0;padding:6px 12px">+ Kesim ekle</button>
        </div>
        <div class="bars">${g.hasatlar.map(([t, kg, f], i) => `<div class="bar-row" style="grid-template-columns:90px minmax(0,1fr) 230px"><span>${trTarih(t)}</span><div class="bar"><i style="width:${kg / mx * 100}%"></i></div><span class="num">${fmt(kg)} kg · ${f ? fmt(f, 2) + ' TL' : '—'}${ORNEK_ACIK ? '' : ` <button class="icon-btn" type="button" data-kesim-sil="${g.id}:${i}" title="Kesimi sil" style="margin-left:4px">✕</button>`}</span></div>`).join('')}</div>
      </div></td></tr>`;
  }
  const tarlaAd = id => (ORNEK.tarlalar.find(t => t.id === id) || {}).ad || '—';

  const URUN_LISTE = URUNLER.map(u => u.ad).concat(['Fiğ', 'Nadas']);
  function formHTML(g) {
    const yil = new Date().getFullYear(), t0 = g.tarla ?? (ORNEK.tarlalar[0] || {}).id;
    return `<div class="form-grid">
      <div><label>Tarla ya da sera</label><select name="tarla">${ORNEK.tarlalar.map(t => `<option value="${t.id}"${t.id === t0 ? ' selected' : ''}>${t.tur === 'sera' ? 'Sera · ' : ''}${esc(t.ad)}</option>`).join('')}<option value=""${g.id && g.tarla == null ? ' selected' : ''}>Kayıtlı olmayan bir yer</option></select></div>
      <div><label>Sezon (hasat yılı)</label><select name="yil" data-tip="i">${Array.from({ length: 21 }, (_, i) => yil - i).map(y => `<option${y === (g.yil || yil) ? ' selected' : ''}>${y}</option>`).join('')}</select></div>
      <div><label>Ürün</label><input name="urun" list="urun-liste" maxlength="60" value="${esc(g.urun || '')}" placeholder="ör. Buğday"><datalist id="urun-liste">${URUN_LISTE.map(u => `<option value="${u}">`).join('')}</datalist></div>
      <div><label>Dönem (isteğe bağlı)</label><input name="donem" maxlength="40" value="${esc(g.donem || '')}" placeholder="ör. İlkbahar dikimi, ikinci ürün"></div>
      <div><label>Ekilen alan</label><div class="unit"><input name="dekar" data-tip="n" data-ad="Ekilen alan" inputmode="decimal" value="${g.dekar ? sayiYaz(g.dekar, 3) : ''}"><em>dekar</em></div></div>
      <div><label>Verim</label><div class="unit"><input name="verim" data-tip="n" data-ad="Verim" inputmode="decimal" placeholder="dekar başına" value="${g.verim ? sayiYaz(g.verim, 0) : ''}"><em>kg/da</em></div></div>
      <div><label>ya da toplam ürün</label><div class="unit"><input name="toplam" data-tip="n" data-ad="Toplam ürün" inputmode="decimal"><em>kg</em></div></div>
      <div><label>Satış fiyatı</label><div class="unit"><input name="fiyat" data-tip="n" data-ad="Satış fiyatı" inputmode="decimal" value="${g.fiyat ? sayiYaz(g.fiyat) : ''}"><em>TL/kg</em></div></div>
      <div><label>Sulama</label><select name="sulama">${SULAMA.map(s => `<option value="${s.id}"${s.id === (g.sulama || (yer(t0).sulama)) ? ' selected' : ''}>${esc(s.ad)}</option>`).join('')}</select></div>
      <div><label>Gübre (isteğe bağlı)</label><input name="gubre" maxlength="120" value="${esc(g.gubre || '')}" placeholder="ör. DAP 20 kg/da, Üre 25 kg/da"></div>
      <div><label>Satış tarihi (isteğe bağlı)</label><input type="date" name="satisTarihi" value="${esc(g.satisTarihi || '')}"></div>
      <div><label>Not (isteğe bağlı)</label><input name="not" maxlength="300" value="${esc(g.not || '')}" placeholder="ör. Haziranda dolu vurdu"></div>
    </div>
    <label class="check" style="margin-top:12px"><input type="checkbox" name="gelireEkle" ${g.gelireEkle === false ? '' : 'checked'}> Satışı Maliyetler'e gelir olarak ekle <span class="faint" style="font-size:.8rem">· ürünü satmadıysan (ör. kendi hayvanlarına yem) kapat</span></label>
    <p class="hint">Hatırladığın kadarını yazman yeterli. Hasat henüz olmadıysa verimi boş bırak. Serada kesimleri ayrı ayrı girersen verim kendiliğinden hesaplanır.</p>`;
  }
  function sezonPencere(g) {
    g = g || {};
    const d = openModal({ title: g.id ? 'Sezonu düzenle' : 'Sezon ekle', body: formHTML(g), onOk: d => {
      const f = formOku(d);
      if (!zorunluMu(f, [['urun', 'Ürün'], ['yil', 'Sezon']])) return false;
      f.tarla = f.tarla ? +f.tarla : null;
      if (f.toplam != null) { if (!(f.dekar > 0)) { toast('Toplam üründen verim hesaplamak için ekilen alanı yaz.', 'err'); return false; } f.verim = Math.round(f.toplam / f.dekar); }
      delete f.toplam;
      kaydet('sezon', Object.assign({}, g, f)).then(r => { if (r) { toast('Kaydedildi.'); go('gecmis'); } });
    } });
    // Yer seçilince alanı ve sulamayı o yerden doldur
    d.querySelector('[name=tarla]').addEventListener('change', e => {
      const t = yer(+e.target.value); if (!t.id) return;
      const dk = d.querySelector('[name=dekar]');
      if ((!dk.value || dk.dataset.oto) && t.dekar) { dk.value = sayiYaz(t.dekar, 3); dk.dataset.oto = '1'; }
      if (t.sulama) d.querySelector('[name=sulama]').value = t.sulama;
    });
    if (!g.id) d.querySelector('[name=tarla]').dispatchEvent(new Event('change'));
    d.querySelector('[name=dekar]').addEventListener('input', e => { delete e.target.dataset.oto; });
  }
  function kesimPencere(g) {
    openModal({ title: `Kesim ekle · ${g.urun}`, body: `<div class="form-grid">
        <div><label>Tarih</label><input type="date" name="tarih" value="${new Date().toISOString().slice(0, 10)}"></div>
        <div><label>Miktar</label><div class="unit"><input name="kg" data-tip="n" data-ad="Miktar" inputmode="decimal"><em>kg</em></div></div>
        <div><label>Satış fiyatı</label><div class="unit"><input name="fiyat" data-tip="n" data-ad="Satış fiyatı" inputmode="decimal"><em>TL/kg</em></div></div></div>`,
      onOk: d => {
        const f = formOku(d);
        if (!zorunluMu(f, [['tarih', 'Tarih'], ['kg', 'Miktar']])) return false;
        const hasatlar = (g.hasatlar || []).concat([[f.tarih, f.kg, f.fiyat || 0]]).sort((a, b) => a[0].localeCompare(b[0]));
        kaydet('sezon', kesimlerle(g, hasatlar)).then(r => { if (r) { toast('Kesim eklendi.'); go('gecmis'); } });
      } });
  }
  // Kesimlerden toplam verim (kg/da) ve ağırlıklı ortalama fiyat
  function kesimlerle(g, hasatlar) {
    const kg = hasatlar.reduce((a, h) => a + h[1], 0), tl = hasatlar.reduce((a, h) => a + h[1] * (h[2] || 0), 0);
    return Object.assign({}, g, { hasatlar, verim: g.dekar > 0 && kg ? Math.round(kg / g.dekar) : g.verim, fiyat: kg && tl ? +(tl / kg).toFixed(2) : g.fiyat });
  }

  PAGES.gecmis = function (el) {
    if (tur === 'hayvansal') { hayvansalSayfa(el); return; }
    const rows = ORNEK.gecmis.filter(g => !filtre || g.tarla === filtre);
    const anahtar = (g, i) => g.id != null ? g.id : 'o' + i;
    const kesimli = g => g.hasatlar || yer(g.tarla).tur === 'sera';
    const hasat = ORNEK.gecmis.filter(g => g.verim);
    el.innerHTML = head('Defter', 'Her sezonda ne ektin, ne kadar hasat ettin? Serada her kesimi ayrı kaydedebilirsin.', `<button class="btn" type="button" id="g-ekle">+ Sezon ekle</button>`) + sekmeler() + (!ORNEK.gecmis.length ? bosDurum('gecmis', 'Defterin henüz boş', 'Geçmiş sezonlarda ne ektiğini ve ne kadar hasat ettiğini gir. Kayıt arttıkça verim tahminleri senin tarlana göre düzelir.', `<button class="btn" type="button" data-tikla="g-ekle">+ Sezon ekle</button>`) : `
      <div class="stats">
        <div class="stat"><b>${ORNEK.gecmis.length}</b><span>kayıtlı sezon</span></div>
        <div class="stat"><b>${new Set(ORNEK.gecmis.map(g => g.yil)).size} yıl</b><span>geriye giden kayıt</span></div>
        ${(() => { const fs = ORNEK.gecmis.map(fark).filter(f => f != null), o = fs.length ? Math.round(fs.reduce((a, b) => a + b, 0) / fs.length) : 0;
          if (!fs.length) return `<div class="stat"><b class="muted">—</b><span>beklenen verime göre fark (verim modeli bağlanınca hesaplanacak)</span></div>`;
          return `<div class="stat"><b class="${o >= 0 ? 'up' : 'down'}">${o === 0 ? 'Beklendiği gibi' : `%${Math.abs(o)} ${o > 0 ? 'fazla' : 'az'}`}</b><span>hasatlar, beklenen verime göre ortalama</span></div>`; })()}
        <div class="stat acc"><b>${TL(hasat.reduce((s, g) => s + (g.fiyat || 0) * g.verim * (g.dekar || 0), 0))}</b><span>kayıtlı hasatların toplam satış değeri</span></div>
      </div>
      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px">
          <h2>Sezonlar</h2>
          <div class="seg small" id="g-f">${[[0, 'Tümü']].concat(ORNEK.tarlalar.map(t => [t.id, t.ad])).map(([id, ad]) => `<button type="button" data-f="${id}" aria-pressed="${id === filtre}">${esc(ad)}</button>`).join('')}</div>
        </div>
        <div class="scroll-x"><table class="tbl"><thead><tr><th>Sezon</th><th>Yer</th><th>Ürün</th><th class="num">Alan</th><th class="num">Verim</th><th class="num">Beklenene göre</th><th class="num">Fiyat</th><th>Sulama</th><th>Gübre</th><th></th></tr></thead><tbody>
          ${rows.map((g, i) => `<tr${kesimli(g) ? ` data-ac="${anahtar(g, i)}" style="cursor:pointer"` : ''}><td><b>${g.yil}</b>${g.donem ? `<div class="faint" style="font-size:.76rem">${esc(g.donem)}</div>` : ''}</td>
            <td>${yer(g.tarla).tur === 'sera' ? `${icon('sera')} ` : ''}${esc(tarlaAd(g.tarla))}</td><td>${esc(g.urun)}${kesimli(g) ? `<div class="faint" style="font-size:.76rem">${(g.hasatlar || []).length} kesim ${String(acik) === String(anahtar(g, i)) ? '▴' : '▾'}</div>` : ''}</td><td class="num">${alanYazi(g)}</td>
            <td class="num">${g.verim ? fmt(g.verim) + ' kg/da' : '—'}</td><td class="num">${farkHTML(g)}</td><td class="num">${g.fiyat ? fmt(g.fiyat, 2) + ' TL' : '—'}</td>
            <td>${esc(sulamaYazi(g))}</td><td class="faint" style="font-size:.82rem">${esc(g.gubre || '—')}</td>
            <td>${islem('g', g.id)}</td></tr>${kesimli(g) && String(acik) === String(anahtar(g, i)) ? hasatHTML(g) : ''}`).join('')}
        </tbody></table></div>
        <p class="hint">"Beklenene göre": o sezon için Krop+'ın beklediği verime göre fark. Bu farklar, o tarla ya da sera için sonraki tahminleri düzeltir. Sera satırlarına tıklayınca kesimler açılır.</p>
      </div>`);
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-tur]'); if (t) { tur = t.dataset.tur; go('gecmis'); return; }
      const f = e.target.closest('[data-f]');
      if (f) { filtre = +f.dataset.f; go('gecmis'); return; }
      if (e.target.closest('[data-soon]')) { soon(); return; }
      const hb = e.target.closest('[data-hasat]');
      if (hb) { if (ORNEK_ACIK) { kaydet(); return; } kesimPencere(ORNEK.gecmis.find(g => g.id === +hb.dataset.hasat)); return; }
      const ks = e.target.closest('[data-kesim-sil]');
      if (ks) { const [id, i] = ks.dataset.kesimSil.split(':').map(Number), g = ORNEK.gecmis.find(x => x.id === id);
        kaydet('sezon', kesimlerle(g, g.hasatlar.filter((_, j) => j !== i))).then(r => { if (r) { toast('Kesim silindi.'); go('gecmis'); } }); return; }
      const dz = e.target.closest('[data-g-duz]'); if (dz) { sezonPencere(ORNEK.gecmis.find(g => g.id === +dz.dataset.gDuz)); return; }
      const sl = e.target.closest('[data-g-sil]'); if (sl) { const g = ORNEK.gecmis.find(x => x.id === +sl.dataset.gSil); kayitSil('sezon', g.id, `${g.yil} · ${g.urun}`); return; }
      const ac = e.target.closest('[data-ac]');
      if (ac) { acik = String(acik) === ac.dataset.ac ? null : ac.dataset.ac; go('gecmis'); return; }
      if (e.target.closest('#g-ekle')) { if (!ORNEK.tarlalar.length && !ORNEK_ACIK) toast('İpucu: önce tarla ekleyersen sezonları tarlalarına bağlayabilirsin.'); sezonPencere(null); }
    });
  };
})();
