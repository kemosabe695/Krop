/* Toprak analizleri: isimli analiz setleri. Boş değerler hesaplara katılmaz; istenirse il ortalaması kullanılır. Kayıtlar veritabanına yazılır. */
'use strict';
(function () {
  let secili = 1;
  const tarlaAd = id => (ORNEK.tarlalar.find(t => t.id === id) || {}).ad;
  const alanlar = set => analizAlanlari(set.tur).flatMap(([, a]) => a);
  const dolu = set => alanlar(set).filter(([k]) => set.d[k] != null).length;
  const toplam = set => alanlar(set).length;
  const IKON = { toprak: 'toprak', su: 'su', cozelti: 'sera' };

  function bunye(d) {
    const { kum, kil } = d;
    if (kil == null) return null;
    if (kil >= 40) return 'Kil';
    if (kil >= 27) return kum > 45 ? 'Kumlu killi tın' : 'Killi tın';
    if (kum >= 50) return 'Kumlu tın';
    return 'Tın';
  }

  function editor(el) {
    let set = ORNEK.toprakSetleri.find(x => x.id === secili);
    if (!set) { set = ORNEK.toprakSetleri[0]; secili = set.id; }
    set.d = set.d || {};
    // İl ortalaması verisi henüz gerçek kaynaktan gelmiyor; örnek veriler kapalıyken gösterilmez.
    const O = ORNEK_ACIK ? ORNEK.ilOrtalama : { il: '', d: {} }, ortVar = ORNEK_ACIK, topr = set.tur === 'toprak';
    const b = bunye(Object.assign({}, set.ortalama ? O.d : {}, Object.fromEntries(Object.entries(set.d).filter(([, v]) => v != null))));
    el.querySelector('#tp-ed').innerHTML = `<div id="tp-form">
      <div class="panel">
        <div class="form-grid three">
          <div class="full" style="grid-column: span 3"><label>Analizin adı</label><input name="ad" maxlength="80" value="${esc(set.ad)}" placeholder="ör. Ova tarlası · 2025"></div>
          <div><label>Analiz tarihi</label><input type="date" name="tarih" value="${esc(set.tarih || '')}"></div>
          <div><label>Laboratuvar</label><input name="lab" maxlength="80" value="${esc(set.lab || '')}" placeholder="isteğe bağlı"></div>
          <div><label>Kullanıldığı yer</label><select name="tarla"><option value="">— Hiçbiri —</option>${ORNEK.tarlalar.map(t => `<option value="${t.id}"${t.id === set.tarla ? ' selected' : ''}>${esc(t.ad)}</option>`).join('')}</select></div>
        </div>
${topr && !ortVar ? `<p class="hint" style="margin-top:12px">Boş bıraktığın değerler hesaplara katılmaz. İllerin ortalama toprak değerleri hazırlandığında, boş değerler için il ortalamasını kullanma seçeneği burada açılacak.</p>
` : ''}${topr && ortVar ? `        <div class="field" style="margin-top:14px">
          <div class="field-l"><b>Girilmeyen değerler için il ortalamasını kullan</b>
            <span>Kapalıysa boş bırakılan değerler hesaplara hiç katılmaz. Açıksa ${esc(O.il)} toprak haritasındaki ortalama kullanılır; bu, senin tarlanı tam yansıtmayabilir. Haritada yalnızca pH, organik madde, azot ve bünye var.</span></div>
          <label class="switch"><input type="checkbox" id="tp-ort" ${set.ortalama ? 'checked' : ''}><span></span></label>
        </div>
` : topr ? '' : `<p class="hint" style="margin-top:12px">${set.tur === 'su' ? 'Sulama suyu analizi tuzluluk, sodyum, klorür ve bor sorunlarını gösterir; damla ve topraksız sistemlerde tıkanma riskini (bikarbonat) de.' : 'Besin çözeltisini düzenli ölçmek (özellikle EC ve pH) topraksız seracılıkta verimi en çok etkileyen şeylerden biri.'}</p>`}
      </div>
      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <h2>Değerler</h2><span class="tag">${esc(ANALIZ_TUR[set.tur])} · ${dolu(set)} / ${toplam(set)} değer girildi</span>
        </div>
        ${analizAlanlari(set.tur).map(([grup, alanlar]) => `
          <h3 style="margin-top:16px">${esc(grup)}${grup === 'Bünye' && b ? ` <span class="badge none" style="margin-left:6px">${esc(b)}</span>` : ''}</h3>
          <table class="tbl"><thead><tr><th>Değer</th><th class="num" style="width:170px">Senin analizin</th>${topr && ortVar ? '<th class="num" style="width:120px">İl ortalaması</th>' : '<th class="num" style="width:150px">Uygun aralık</th>'}<th style="width:150px">Durum</th></tr></thead><tbody>
          ${alanlar.map(([k, ad, birim, lo, hi]) => {
            const v = set.d[k], o = topr ? O.d[k] : null, kullan = topr && v == null && set.ortalama && o != null;
            const aralik = lo != null && hi != null ? `${sayiTR(lo)}–${sayiTR(hi)}` : hi != null ? `≤ ${sayiTR(hi)}` : lo != null ? `≥ ${sayiTR(lo)}` : '—';
            return `<tr>
              <td>${esc(ad)}</td>
              <td class="num"><div class="unit"><input name="d_${k}" data-tip="n" data-ad="${esc(ad)}" inputmode="decimal" value="${v == null ? '' : sayiYaz(v, 3)}" placeholder="boş"><em>${esc(birim)}</em></div></td>
              ${topr && ortVar ? `<td class="num ${kullan ? '' : 'faint'}">${o != null ? sayiTR(o) + (birim ? ' ' + esc(birim) : '') : '—'}</td>` : `<td class="num faint">${aralik}</td>`}
              <td>${grup === 'Bünye' ? (v == null ? toprakDurum(null, null, null, kullan ? o : null) : '') : toprakDurum(v, lo, hi, kullan ? o : null)}</td>
            </tr>`; }).join('')}
          </tbody></table>`).join('')}
        <div style="display:flex;gap:8px;margin-top:18px">
          <button class="btn" type="button" id="tp-kaydet">Kaydet</button>
          <button class="btn ghost danger" type="button" id="tp-sil" style="margin-left:auto">Sil</button>
        </div>
      </div></div>`;
    el.querySelectorAll('[data-set]').forEach(b => b.classList.toggle('active', +b.dataset.set === secili));
  }

  PAGES.toprak = function (el) {
    el.innerHTML = head('Toprak analizleri', 'Toprak, sulama suyu ve besin çözeltisi analizlerini isim vererek kaydet; Ekin önerilerinde istediğini seç.',
      `<button class="btn" type="button" id="tp-yeni">+ Yeni analiz</button>`) + (!ORNEK.toprakSetleri.length ? bosDurum('toprak', 'Henüz analiz kaydetmedin', 'Toprak, sulama suyu ya da besin çözeltisi analiz raporundaki değerleri gir; öneriler tarlana göre hesaplanır. Analizin yoksa ilinin ortalaması kullanılır.', `<button class="btn" type="button" data-tikla="tp-yeni">+ Yeni analiz</button>`) : `
      <div class="grid-side">
        <div class="list">${Object.entries(ANALIZ_TUR).map(([tur, turAd]) => {
          const l = ORNEK.toprakSetleri.filter(x => x.tur === tur);
          return l.length ? `<div class="faint" style="font-size:.76rem;font-weight:650;text-transform:uppercase;letter-spacing:.04em;margin:6px 4px 2px">${esc(turAd)}</div>` + l.map(s => `
          <button type="button" class="list-item" data-set="${s.id}">
            <div class="li-ico">${icon(IKON[s.tur])}</div>
            <div><b>${esc(s.ad)}</b><span>${s.tarla ? esc(tarlaAd(s.tarla)) + ' · ' : ''}${dolu(s)}/${toplam(s)} değer${s.ortalama ? ' · il ort. açık' : ''}</span></div>
          </button>`).join('') : ''; }).join('')}
        </div>
        <div id="tp-ed"></div>
      </div>`);
    if (ORNEK.toprakSetleri.length) editor(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-set]');
      if (b) { secili = +b.dataset.set; editor(el); }
      if (e.target.closest('[data-soon]')) soon();
      if (e.target.closest('#tp-yeni')) openModal({ title: 'Yeni analiz', ok: 'Oluştur',
        body: `<label>Analiz türü</label><select name="tur">${Object.entries(ANALIZ_TUR).map(([k, a]) => `<option value="${k}">${esc(a)}</option>`).join('')}</select>
          <label>Analizin adı</label><input name="ad" maxlength="80" placeholder="ör. Değirmen önü · Mart 2026">
          <label>Kullanılacağı yer (isteğe bağlı)</label><select name="tarla"><option value="">— Hiçbiri —</option>${ORNEK.tarlalar.map(t => `<option value="${t.id}">${esc(t.ad)}</option>`).join('')}</select>
          <p class="hint">Sonraki ekranda raporundaki değerleri girersin. Raporunda olmayanları boş bırak.</p>`,
        onOk: d => {
          const f = formOku(d);
          if (!zorunluMu(f, [['ad', 'Analizin adı']])) return false;
          kaydet('analiz', { tur: f.tur, ad: f.ad, tarla: f.tarla ? +f.tarla : null, ortalama: false, d: {} }).then(r => { if (r) { secili = r.id; go('toprak'); } });
        } });
      const set = ORNEK.toprakSetleri.find(x => x.id === secili);
      if (e.target.closest('#tp-kaydet')) {
        const f = formOku(el.querySelector('#tp-form'));
        if (!zorunluMu(f, [['ad', 'Analizin adı']])) return;
        const d = {}; for (const [k, v] of Object.entries(f)) if (k.startsWith('d_') && v != null) d[k.slice(2)] = v;
        kaydet('analiz', Object.assign({}, set, { ad: f.ad, tarih: f.tarih, lab: f.lab, tarla: f.tarla ? +f.tarla : null, d }))
          .then(r => { if (r) { toast('Analiz kaydedildi.'); go('toprak'); } });
      }
      if (e.target.closest('#tp-sil')) kayitSil('analiz', set.id, set.ad, () => { secili = null; go('toprak'); });
    });
    el.addEventListener('change', e => {
      if (e.target.id === 'tp-ort') { const s = ORNEK.toprakSetleri.find(x => x.id === secili); s.ortalama = e.target.checked; editor(el); }
    });
  };
})();
