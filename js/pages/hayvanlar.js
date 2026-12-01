/* Hayvanlar: gruplar (büyükbaş, küçükbaş, kanatlılar, arıcılık, diğer), sürü grupları, yaş ve ağırlığa göre yem ve gübre,
   büyümeyle yem artışı tahmini, kategori ve grup simgeleri. Gruplar veritabanına yazılır; yem katsayıları şimdilik örnek. */
'use strict';
(function () {
  let filtre = 'tumu', secili = 1, donem = 6;
  const T = h => HAYVAN.turler[h.tur] || {};
  const GUN_AY = 30.4;
  const grupAd = id => (HAYVAN.gruplar.find(g => g[0] === id) || [, '—'])[1];
  const ikonId = h => h.ikon || HAYVAN.grupIkon[T(h).grup] || 'pati';
  const DONEMLER = [[1, '1 ay'], [3, '3 ay'], [6, '6 ay'], [12, '12 ay']];

  // Grafik noktaları: 1 ve 3 ayda haftalık, 6 ve 12 ayda aylık
  function noktalar() {
    if (donem <= 3) {
      const n = Math.round(donem * 4.35);
      return Array.from({ length: n }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() + i * 7);
        return { m: i * 7 / GUN_AY, etiket: d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) };
      });
    }
    return Array.from({ length: donem }, (_, i) => {
      const d = new Date(); d.setMonth(d.getMonth() + i);
      return { m: i, etiket: d.toLocaleDateString('tr-TR', { month: 'short' }) };
    });
  }
  const donemSecici = () => `<div class="seg small" data-donem-sec>${DONEMLER.map(([v, a]) => `<button type="button" data-donem="${v}" aria-pressed="${v === donem}">${a}</button>`).join('')}</div>`;

  // m ay sonra ortalama ağırlık; besi grubu hedefe ulaşınca satılmış sayılır (null)
  function agirlik(h, m) {
    if (h.agirlik == null) return null;
    if (!h.artis) return h.agirlik;
    const w = h.agirlik + h.artis * GUN_AY * m, ust = h.hedef || T(h).olgun;
    if (w >= ust) return /Et/.test(h.amac) ? null : ust;
    return w;
  }
  const hedefAy = h => h.artis && h.hedef ? Math.ceil((h.hedef - h.agirlik) / (h.artis * GUN_AY)) : null;

  // Günlük yem (kg kuru madde) — tüm grup için; arılarda yalnızca ek besleme açıksa şurup (kg)
  function yem(h, m = 0) {
    const t = T(h);
    if (t.kovan) {
      if (!h.besleme) return { kaba: 0, kesif: 0, surup: 0 };
      const ay = (new Date().getMonth() + Math.floor(m)) % 12, kis = ay >= 9 || ay <= 2;
      return { kaba: 0, kesif: 0, surup: kis ? 0.06 * h.sayi : 0 };
    }
    const w = agirlik(h, m);
    if (w == null && t.sabit == null) return { kaba: 0, kesif: 0, satildi: true };
    const bas = t.sabit != null ? t.sabit : (t.km / 100) * w + (h.sut && t.sut ? t.sut * h.sut : 0);
    const top = bas * h.sayi;
    return { kaba: top * t.kaba, kesif: top * (1 - t.kaba) };
  }
  const yemTop = (h, m) => { const y = yem(h, m); return y.kaba + y.kesif + (y.surup || 0); };
  function gubre(h, m = 0) {
    const t = T(h);
    if (t.kovan) return 0;
    if (t.gubreSabit != null) return t.gubreSabit * h.sayi;
    const w = agirlik(h, m); return w == null ? 0 : (t.gubre / 100) * w * h.sayi;
  }
  const maliyet = y => y.kaba * HAYVAN.fiyat.kaba + y.kesif * HAYVAN.fiyat.kesif + (y.surup || 0) * HAYVAN.fiyat.surup;

  function buyumeCumlesi(h) {
    const t = T(h);
    if (t.kovan) return h.besleme
      ? 'Ek besleme açık: bal hasadından sonra kışa girerken (Ekim–Mart) kovan başına yaklaşık 10 kg şurup ya da kek hesaplanıyor.'
      : 'Arılar kendi ballarıyla beslenir; ek besleme yapmıyorsan yem gideri hesaplanmaz. Kışa zayıf giren kovanlara şurup ya da kek veriyorsan yukarıdaki düğmeden açabilirsin.';
    if (t.sabit != null || !h.artis) return h.sut ? 'Ergin hayvanlar: yem tüketimi ağırlığa ve süt verimine bağlı; süt verimi düştükçe yem de azalır.' : 'Ergin hayvanlar: yem tüketimi aşağı yukarı sabit kalır.';
    const a0 = yemTop(h, 0), ha = hedefAy(h), satilir = /Et/.test(h.amac) && ha != null && ha <= 12;
    if (satilir) return `Hedef ağırlığa (${fmt(h.hedef)} kg) yaklaşık ${ha} ayda ulaşırlar. O zamana kadar günlük yem tüketimi %${Math.round((yemTop(h, ha - 1) / a0 - 1) * 100)} artar; satıştan sonra bu grubun yemi biter.`;
    const ref = Math.min(donem, ha || donem);
    return `Büyüdükçe günlük yem tüketimi ${ref} ay içinde yaklaşık %${Math.round((yemTop(h, ref) / a0 - 1) * 100)} artacak${ha != null ? `; hedef ağırlığa (${fmt(h.hedef)} kg) yaklaşık ${ha} ayda ulaşırlar` : ''}.`;
  }

  function detay(el) {
    let h = ORNEK.hayvanlar.find(x => x.id === secili);
    if (!h) { h = ORNEK.hayvanlar[0]; secili = h.id; }
    const t = T(h), y = yem(h), g = gubre(h);
    const top = y.kaba + y.kesif, kisi = h.sayi ? top / h.sayi : 0, N = noktalar();
    el.querySelector('#hy-detay').innerHTML = `
      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
          <div style="display:flex;gap:14px;align-items:center">
            <div class="hy-ikon">${hayvanIkon(ikonId(h))}</div>
            <div><h2 style="font-size:1.3rem">${esc(h.ad)}</h2>
              <div class="sub" style="margin:2px 0 0">${esc(grupAd(t.grup))} · ${esc(h.tur)}${h.irk ? ' · ' + esc(h.irk) : ''} · ${fmt(h.sayi)} ${esc(t.birim)}${h.yas ? ' · ' + esc(h.yas) : ''}${h.agirlik ? ' · ort. ' + fmt(h.agirlik, h.agirlik < 10 ? 1 : 0) + ' kg' : ''}</div></div>
          </div>
          <span class="tag">${esc(h.amac)}</span>
        </div>
        <div class="stats" style="margin-top:16px">
          ${t.kovan ? `
            <div class="stat"><b>${fmt(h.sayi)}</b><span>kovan</span></div>
            <div class="stat"><b>${fmt(h.bal * h.sayi)} kg</b><span>beklenen yıllık bal (kovan başına ${fmt(h.bal)} kg)</span></div>
            <div class="stat"><b>${h.besleme ? TL(maliyet(yem(h, 1)) * GUN_AY) : '—'}</b><span>${h.besleme ? 'kış aylarında aylık besleme gideri' : 'ek besleme yok'}</span></div>`
          : `
            <div class="stat"><b>${fmt(top, top < 20 ? 1 : 0)} kg</b><span>günlük yem (kuru madde), tüm grup</span></div>
            <div class="stat"><b>${fmt(kisi, kisi < 1 ? 3 : 1)} kg</b><span>${esc(t.birim)} başına günlük${t.kaba > 0 && t.kaba < 1 ? ` · %${Math.round(t.kaba * 100)} kaba yem` : ''}</span></div>
            <div class="stat"><b>${TL(maliyet(y) * GUN_AY)}</b><span>aylık yem gideri</span></div>
            <div class="stat"><b>${fmt(g * GUN_AY / 1000, 1)} ton</b><span>aylık taze gübre</span></div>
            ${h.sut ? `<div class="stat"><b>${fmt(h.sut * h.sayi)} L</b><span>günlük süt</span></div>` : ''}
            ${h.yumurta ? `<div class="stat"><b>${fmt(h.yumurta * h.sayi)}</b><span>günlük yumurta (%${Math.round(h.yumurta * 100)} verim)</span></div>` : ''}`}
        </div>
        ${t.kovan ? `<div class="field" style="border-top:0;padding-top:0">
            <div class="field-l"><b>Ek besleme yapıyorum</b><span>Şurup, kek ya da polen veriyorsan aç; gideri hesaba katılır.</span></div>
            <label class="switch"><input type="checkbox" id="hy-besleme" ${h.besleme ? 'checked' : ''}><span></span></label></div>` : ''}
        <div class="chart-head" style="margin-top:6px">
          <h3>${t.kovan ? 'Besleme (kg şurup / gün)' : 'Günlük yem (kg kuru madde)'}</h3>${donemSecici()}
        </div>
        <div class="sub">${esc(buyumeCumlesi(h))}</div>
        ${t.kovan && !h.besleme ? '' : barChart({ labels: N.map(n => n.etiket), W: 760, h: 220, series: [{ ad: 'Günlük yem', renk: 'var(--acc)', values: N.map(n => Math.round(yemTop(h, n.m) * 10) / 10) }] })}
        ${h.not ? `<p class="hint">${esc(h.not)}</p>` : ''}
        ${(h.olaylar || []).length ? `<div class="hy-olaylar"><div class="faint" style="font-size:.78rem;margin-bottom:4px">Son değişiklikler</div>${h.olaylar.slice(-4).reverse().map(([tr, tur, n, not]) => `<div><span class="faint">${esc(new Date(tr + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }))}</span> · ${esc(tur)} <b class="${n > 0 ? 'up' : 'down'}">${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}</b>${not ? ' · ' + esc(not) : ''}</div>`).join('')}</div>` : ''}
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          <button class="btn" type="button" data-hy-duzenle>Düzenle</button>
          <button class="btn ghost" type="button" data-hy-sayi>Sayıyı güncelle (doğum, satış, ölüm)</button>
          ${ORNEK_ACIK ? '' : '<button class="btn ghost danger" type="button" data-hy-sil style="margin-left:auto">Sil</button>'}
        </div>
      </div>`;
    el.querySelectorAll('[data-hy]').forEach(b => b.classList.toggle('active', +b.dataset.hy === secili));
  }

  const ikonSecici = (ad, secim) => `<div class="ikon-sec">${Object.entries(HAYVAN_IKON).map(([id, i]) => `
    <label title="${esc(i.ad)}"><input type="radio" name="${ad}" value="${id}"${id === secim ? ' checked' : ''}>${hayvanIkon(id)}<span>${esc(i.ad)}</span></label>`).join('')}</div>`;

  function formHTML(h) {
    const v = h || {}, tur = v.tur || 'Sığır';
    const nv = (x, d = 2) => x != null && x !== '' ? sayiYaz(x, d) : '';
    return `<div class="form-grid">
      <div><label>Tür</label><select name="tur">${HAYVAN.gruplar.map(([gid, gad]) => `<optgroup label="${esc(gad)}">${Object.entries(HAYVAN.turler).filter(([, t]) => t.grup === gid).map(([k]) => `<option${k === tur ? ' selected' : ''}>${esc(k)}</option>`).join('')}</optgroup>`).join('')}</select></div>
      <div><label>Bu grubun adı</label><input name="ad" maxlength="60" value="${esc(v.ad || '')}" placeholder="ör. Süt inekleri, Kuzular"></div>
      <div><label>Irk (isteğe bağlı)</label><input name="irk" maxlength="40" value="${esc(v.irk || '')}" placeholder="ör. Holstein, Akkaraman"></div>
      <div><label>Sayı</label><div class="unit"><input name="sayi" data-tip="i" data-ad="Sayı" inputmode="numeric" value="${v.sayi || ''}"><em id="hy-birim">${esc((HAYVAN.turler[tur] || {}).birim || 'baş')}</em></div></div>
      <div data-alan="bal"><label>Kovan başına yıllık bal (biliyorsan)</label><div class="unit"><input name="bal" data-tip="n" data-ad="Bal" inputmode="decimal" value="${nv(v.bal)}"><em>kg</em></div></div>
      <div data-alan="hayvan"><label>Yaş aralığı</label><input name="yas" maxlength="30" value="${esc(v.yas || '')}" placeholder="ör. 2–5 aylık, 3–6 yıl"></div>
      <div data-alan="hayvan"><label>Ortalama ağırlık</label><div class="unit"><input name="agirlik" data-tip="n" data-ad="Ortalama ağırlık" inputmode="decimal" value="${nv(v.agirlik, 1)}"><em>kg</em></div></div>
      <div data-alan="hayvan"><label>Amaç</label><select name="amac">${HAYVAN.amac.map(a => `<option${a === v.amac ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
      <div data-alan="hayvan"><label>Günlük ağırlık artışı (biliyorsan)</label><div class="unit"><input name="artis" data-tip="n" data-ad="Ağırlık artışı" inputmode="decimal" value="${nv(v.artis, 3)}" placeholder="büyüyorsa"><em>kg/gün</em></div></div>
      <div data-alan="hayvan"><label>Hedef ağırlık (satış ya da ergin)</label><div class="unit"><input name="hedef" data-tip="n" data-ad="Hedef ağırlık" inputmode="decimal" value="${nv(v.hedef, 1)}"><em>kg</em></div></div>
      <div data-alan="hayvan"><label>Süt verimi (sağılıyorsa)</label><div class="unit"><input name="sut" data-tip="n" data-ad="Süt verimi" inputmode="decimal" value="${nv(v.sut, 1)}"><em>L/gün</em></div></div>
      <div data-alan="hayvan"><label>Yumurta verimi (kanatlıysa)</label><div class="unit"><input name="yumurtaYuzde" data-tip="n" data-ad="Yumurta verimi" inputmode="decimal" value="${v.yumurta ? Math.round(v.yumurta * 100) : ''}"><em>%</em></div></div>
      <div class="full"><label>Not (isteğe bağlı)</label><input name="not" maxlength="200" value="${esc(v.not || '')}"></div>
    </div>
    <label style="margin-top:16px">Bu grubun simgesi</label>
    ${ikonSecici('ikon', h ? ikonId(h) : HAYVAN.grupIkon[(HAYVAN.turler[tur] || {}).grup] || 'inek')}
    <p class="hint">Aynı türün farklı yaştaki hayvanlarını ayrı grup olarak ekle (ör. inekler ve buzağılar). Ağırlık artışını bilmiyorsan boş bırak.</p>`;
  }
  function grupPencere(h) {
    const d = openModal({ title: h ? 'Grubu düzenle' : 'Hayvan grubu ekle', body: formHTML(h), onOk: d => {
      const f = formOku(d);
      if (!zorunluMu(f, [['tur', 'Tür'], ['ad', 'Grup adı'], ['sayi', 'Sayı']])) return false;
      if (!(f.sayi > 0)) { toast('Sayı sıfırdan büyük olmalı.', 'err'); return false; }
      f.yumurta = f.yumurtaYuzde != null ? f.yumurtaYuzde / 100 : null; delete f.yumurtaYuzde;
      if (HAYVAN.turler[f.tur] && HAYVAN.turler[f.tur].kovan) Object.assign(f, { agirlik: null, artis: null, hedef: null, sut: null, yumurta: null, yas: null, amac: 'Bal' });
      kaydet('hayvan', Object.assign({}, h || { besleme: false }, f)).then(r => { if (r) { secili = r.id; toast('Kaydedildi.'); go('hayvanlar'); } });
    } });
    const uyarla = () => {
      const t = HAYVAN.turler[d.querySelector('[name=tur]').value] || {};
      d.querySelector('#hy-birim').textContent = t.birim || 'baş';
      d.querySelectorAll('[data-alan="hayvan"]').forEach(x => x.hidden = !!t.kovan);
      d.querySelectorAll('[data-alan="bal"]').forEach(x => x.hidden = !t.kovan);
    };
    d.querySelector('[name=tur]').addEventListener('change', uyarla); uyarla();
  }
  function sayiPencere(h) {
    const T_ = T(h);
    openModal({ title: `Sayıyı güncelle · ${h.ad}`, body: `<div class="form-grid">
        <div><label>Ne oldu?</label><select name="olay">${['Doğum', 'Satın alma', 'Satış', 'Ölüm', 'Kesim', 'Başka gruba geçti', 'Sayım düzeltmesi'].map(x => `<option>${x}</option>`).join('')}</select></div>
        <div><label>Kaç ${esc(T_.birim || 'baş')}</label><input name="adet" data-tip="i" data-ad="Adet" inputmode="numeric"></div>
        <div><label>Tarih</label><input type="date" name="tarih" value="${new Date().toISOString().slice(0, 10)}"></div>
        <div><label>Not (isteğe bağlı)</label><input name="not" maxlength="60"></div></div>
        <p class="hint">Şu an ${fmt(h.sayi)} ${esc(T_.birim || 'baş')}. Sayım düzeltmesinde yeni toplamı yaz. Satışı Maliyetler'e gelir olarak ayrıca girebilirsin.</p>`,
      onOk: d => {
        const f = formOku(d);
        if (!zorunluMu(f, [['adet', 'Adet'], ['tarih', 'Tarih']])) return false;
        const arti = ['Doğum', 'Satın alma'].includes(f.olay);
        const fark = f.olay === 'Sayım düzeltmesi' ? f.adet - h.sayi : arti ? f.adet : -f.adet;
        const yeni = h.sayi + fark;
        if (yeni < 0) { toast(`Grupta ${fmt(h.sayi)} ${T_.birim || 'baş'} var; daha fazlası düşülemez.`, 'err'); return false; }
        const olaylar = (h.olaylar || []).concat([[f.tarih, f.olay, fark, f.not || '']]).slice(-50);
        kaydet('hayvan', Object.assign({}, h, { sayi: yeni, olaylar })).then(r => { if (r) { toast(`Yeni sayı: ${fmt(yeni)}`); go('hayvanlar'); } });
      } });
  }

  // Genel bakış için özet
  window.hayvanOzet = function () {
    const H = ORNEK.hayvanlar, ys = H.map(h => yem(h));
    const besi = H.filter(h => /Et/.test(h.amac) && hedefAy(h) != null).sort((a, b) => hedefAy(a) - hedefAy(b))[0];
    return {
      hayvan: H.filter(h => !T(h).kovan).reduce((s, h) => s + h.sayi, 0),
      kovan: H.filter(h => T(h).kovan).reduce((s, h) => s + h.sayi, 0),
      gunYem: ys.reduce((s, y) => s + y.kaba + y.kesif, 0),
      ayMal: ys.reduce((s, y) => s + maliyet(y), 0) * GUN_AY,
      gruplar: H.map(h => ({ ad: h.ad, ikon: ikonId(h), sayi: h.sayi, birim: T(h).birim })),
      olay: besi ? `${besi.ad} yaklaşık ${hedefAy(besi)} ay sonra hedef ağırlıkta (${fmt(besi.hedef)} kg)` : ''
    };
  };

  PAGES.hayvanlar = function (el) {
    const H = ORNEK.hayvanlar;
    const liste = filtre === 'tumu' ? H : H.filter(h => T(h).grup === filtre);
    if (!liste.some(h => h.id === secili) && liste.length) secili = liste[0].id;
    const ys = H.map(h => yem(h)), gunYem = ys.reduce((s, y) => s + y.kaba + y.kesif, 0), ayMal = ys.reduce((s, y) => s + maliyet(y), 0) * GUN_AY;
    const ayGub = H.reduce((s, h) => s + gubre(h), 0) * GUN_AY / 1000, kovan = H.filter(h => T(h).kovan).reduce((s, h) => s + h.sayi, 0);
    const kabaYil = Array.from({ length: 12 }, (_, m) => m).reduce((s, m) => s + H.reduce((a, h) => a + yem(h, m).kaba, 0) * GUN_AY, 0) / 1000;
    const N = noktalar();
    el.innerHTML = head('Hayvanlar', 'Hayvanlarını gruplar halinde kaydet; yem ve gübre yaşa ve ağırlığa göre hesaplanır.',
      `<button class="btn ghost" type="button" id="hy-simge">Kategori simgeleri</button><button class="btn" type="button" id="hy-ekle">+ Hayvan grubu ekle</button>`) + (!H.length ? bosDurum('hayvanlar', 'Henüz hayvan grubu eklemedin', 'Hayvanlarını gruplar halinde ekle (ör. süt inekleri, kuzular, arılık). Yem ve gübre ihtiyacı yaşa ve ağırlığa göre hesaplanır.', `<button class="btn" type="button" data-tikla="hy-ekle">+ Hayvan grubu ekle</button>`) : `
      <div class="stats">
        <div class="stat"><b>${fmt(H.filter(h => !T(h).kovan).reduce((s, h) => s + h.sayi, 0))}</b><span>hayvan${kovan ? ` · ${kovan} kovan` : ''}</span></div>
        <div class="stat"><b>${fmt(gunYem)} kg</b><span>günlük yem (kuru madde)</span></div>
        <div class="stat"><b>${TL(ayMal)}</b><span>aylık yem gideri</span></div>
        <div class="stat"><b>${fmt(ayGub, 1)} ton</b><span>aylık taze gübre</span></div>
      </div>
      <div class="seg small wrap" style="margin-bottom:14px">${[['tumu', 'Tümü']].concat(HAYVAN.gruplar).map(([id, ad]) => {
        const n = id === 'tumu' ? H.length : H.filter(h => T(h).grup === id).length;
        return `<button type="button" data-f="${id}" aria-pressed="${id === filtre}">${id !== 'tumu' ? hayvanIkon(HAYVAN.grupIkon[id]) : ''}${esc(ad)} <span class="faint">${n}</span></button>`; }).join('')}</div>
      <div class="grid-side">
        <div class="list">${liste.length ? liste.map(h => { const t = T(h); return `
          <button type="button" class="list-item" data-hy="${h.id}">
            <div class="li-ico">${hayvanIkon(ikonId(h))}</div>
            <div><b>${esc(h.ad)}</b><span>${fmt(h.sayi)} ${esc(t.birim)}${h.agirlik ? ' · ' + fmt(h.agirlik, h.agirlik < 10 ? 1 : 0) + ' kg' : ''}${h.yas ? ' · ' + esc(h.yas) : ''}</span></div>
          </button>`; }).join('') : '<p class="muted">Bu grupta henüz hayvan yok.</p>'}
        </div>
        <div id="hy-detay"></div>
      </div>
      <div class="panel" style="margin-top:6px">
        <div class="chart-head"><h2>Tüm çiftlik: günlük yem (kg kuru madde)</h2>${donemSecici()}</div>
        <div class="sub">Kuzular ve besi danaları satılınca düşüş, buzağılar büyüdükçe artış görülür.</div>
        ${barChart({ labels: N.map(n => n.etiket), W: 1040, h: 240, series: [
          { ad: 'Kaba yem', renk: 'var(--ok)', values: N.map(n => Math.round(H.reduce((a, h) => a + yem(h, n.m).kaba, 0))) },
          { ad: 'Kesif yem', renk: 'var(--warn)', values: N.map(n => Math.round(H.reduce((a, h) => a + yem(h, n.m).kesif, 0))) }] })}
        <div class="alert info" style="margin-top:14px;align-items:center"><div class="a-ico">${icon('oneri')}</div>
          <div style="flex:1"><b>Yıllık kaba yem ihtiyacı: yaklaşık ${fmt(kabaYil)} ton kuru madde</b>
            <p>Bunu kendin üretmek istersen yaklaşık ${fmt(kabaYil / 2.2)} dekar silajlık mısır ya da ${fmt(kabaYil / 1.45)} dekar yonca gerekir.</p></div>
          <button class="btn ghost" type="button" data-go="oneri" style="margin:0">Yem bitkisi önerileri</button></div>
        <p class="hint">Yem ve gübre katsayıları şimdilik örnek; hayvan besleme tablolarından alınacak.</p>
      </div>`);
    if (liste.length) detay(el);
    el.addEventListener('click', e => {
      const dn = e.target.closest('[data-donem]');
      if (dn) { donem = +dn.dataset.donem; go('hayvanlar'); return; }
      const f = e.target.closest('[data-f]');
      if (f) { filtre = f.dataset.f; go('hayvanlar'); return; }
      const li = e.target.closest('[data-hy]');
      if (li) { secili = +li.dataset.hy; detay(el); return; }
      if (e.target.closest('[data-soon]')) soon();
      if (e.target.closest('#hy-ekle')) grupPencere(null);
      const h = ORNEK.hayvanlar.find(x => x.id === secili);
      if (e.target.closest('[data-hy-duzenle]')) grupPencere(h);
      if (e.target.closest('[data-hy-sayi]')) sayiPencere(h);
      if (e.target.closest('[data-hy-sil]')) kayitSil('hayvan', h.id, h.ad);
      if (e.target.closest('#hy-simge')) openModal({ title: 'Kategori simgeleri', ok: 'Uygula',
        body: `<p class="hint" style="margin-top:12px">Her kategorinin simgesi, kendi simgesi seçilmemiş gruplarda da kullanılır.</p>` +
          HAYVAN.gruplar.map(([id, ad]) => `<label style="margin-top:16px">${esc(ad)}</label>${ikonSecici('kat-' + id, HAYVAN.grupIkon[id])}`).join(''),
        onOk: d => {
          HAYVAN.gruplar.forEach(([id]) => { const s = d.querySelector(`input[name="kat-${id}"]:checked`); if (s) HAYVAN.grupIkon[id] = s.value; });
          if (!ORNEK_ACIK) window.krop.data.set('kategoriIkon', Object.assign({}, HAYVAN.grupIkon));
          go('hayvanlar');
        } });
    });
    el.addEventListener('change', e => {
      if (e.target.id === 'hy-besleme') {
        const h = ORNEK.hayvanlar.find(x => x.id === secili);
        if (ORNEK_ACIK) { h.besleme = e.target.checked; go('hayvanlar'); return; }
        kaydet('hayvan', Object.assign({}, h, { besleme: e.target.checked })).then(r => { if (r) go('hayvanlar'); });
      }
    });
  };
})();
