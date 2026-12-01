/* Maliyetler: gelir-gider özeti, kategoriler, aylık grafik, kayıtlar. Kayıtlar veritabanına yazılır. */
'use strict';
(function () {
  const KAT = {
    gider: ['Mazot', 'Elektrik', 'İşçilik', 'Tohum', 'Fide', 'Gübre', 'İlaç', 'Su ve sulama', 'Isıtma yakıtı', 'Bombus arısı', 'Örtü malzemesi', 'İpleme ve askı', 'Yetiştirme ortamı (torf, kokopit)', 'Ambalaj ve kasa', 'Nakliye', 'Hal komisyonu', 'Hayvan yemi', 'Veteriner', 'Makine bakım ve onarım', 'Arazi kirası', 'Sigorta', 'Kredi faizi', 'Diğer gider'],
    gelir: ['Hasat satışı', 'Hayvan satışı', 'Süt satışı', 'Hayvansal ürün satışı', 'Destek ödemesi', 'Diğer gelir']
  };
  // Defter'e girilen hayvansal ürün satışları burada gelir olarak görünür (ayrıca girmeye gerek yok).
  // "Satılmadı" kayıtları ve fiyatı olmayanlar gelire girmez.
  const SATIS_KAT = u => u === 'Süt' ? 'Süt satışı' : /hayvan|et$/i.test(u) ? 'Hayvan satışı' : 'Hayvansal ürün satışı';
  // Defter'deki bitkisel satışlar: kesimi olan sezonlarda her kesim kendi tarihinde, olmayanlarda tek kayıt.
  // Örnek verilerde Maliyetler zaten hasat satışlarını içerdiği için yalnızca kendi kayıtlarında eklenir.
  function bitkiselGelirler() {
    if (ORNEK_ACIK) return [];
    const yerAd = id => (ORNEK.tarlalar.find(t => t.id === id) || {}).ad || 'Genel';
    const bugun = new Date().toISOString().slice(0, 10);
    return (ORNEK.gecmis || []).filter(g => g.gelireEkle !== false).flatMap(g => {
      if (g.hasatlar && g.hasatlar.length) return g.hasatlar.filter(h => h[2] > 0).map(([t, kg, f]) => ({
        tarih: t, tur: 'gelir', kat: 'Hasat satışı', tutar: Math.round(kg * f), yer: yerAd(g.tarla), aciklama: `${g.urun}, ${fmt(kg)} kg kesim`, defter: true }));
      if (!(g.verim > 0 && g.dekar > 0 && g.fiyat > 0)) return [];
      const t = g.satisTarihi || [`${g.yil}-12-31`, bugun].sort()[0];
      return [{ tarih: t, tur: 'gelir', kat: 'Hasat satışı', tutar: Math.round(g.verim * g.dekar * g.fiyat), yer: yerAd(g.tarla), aciklama: `${g.urun}, ${fmt(g.verim * g.dekar)} kg`, defter: true }];
    });
  }
  function defterGelirleri() {
    return bitkiselGelirler().concat((ORNEK.hayvansal || []).filter(h => h.fiyat > 0 && !/satılmadı/i.test(h.nereye || '')).map(h => ({
      tarih: h.ay === new Date().toISOString().slice(0, 7) ? new Date().toISOString().slice(0, 10) : h.ay + '-28', tur: 'gelir', kat: SATIS_KAT(h.urun), tutar: Math.round(h.miktar * h.fiyat),
      yer: (ORNEK.hayvanlar.find(g => g.id === h.grup) || {}).ad || 'Hayvanlar', aciklama: `${fmt(h.miktar)} ${h.birim} ${h.urun.toLocaleLowerCase('tr-TR')}`, defter: true })));
  }
  window.maliyetKayitlari = () => ORNEK.maliyet.concat(defterGelirleri()).sort((a, b) => a.tarih.localeCompare(b.tarih));
  const AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const trDate = s => new Date(s + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });

  let yil = new Date().getFullYear();
  const yerSecenek = sec => ['Genel'].concat(ORNEK.tarlalar.map(t => t.ad)).map(y => `<option${y === sec ? ' selected' : ''}>${esc(y)}</option>`).join('');
  function formHTML(k) {
    k = k || { tur: 'gider', tarih: new Date().toISOString().slice(0, 10), yer: 'Genel' };
    const katSec = (tur, sec) => KAT[tur].map(x => `<option${x === sec ? ' selected' : ''}>${x}</option>`).join('');
    return `<input type="hidden" name="tur" value="${k.tur}">
      <div class="seg" style="margin-top:4px" id="m-tur"><button type="button" data-mt="gider" aria-pressed="${k.tur === 'gider'}">Gider</button><button type="button" data-mt="gelir" aria-pressed="${k.tur === 'gelir'}">Gelir</button></div>
      <div class="form-grid">
        <div><label>Kategori</label><select name="kat">${katSec(k.tur, k.kat)}</select></div>
        <div><label>Tutar</label><div class="unit"><input name="tutar" data-tip="n" data-ad="Tutar" inputmode="decimal" value="${k.tutar ? sayiYaz(k.tutar) : ''}"><em>TL</em></div></div>
        <div><label>Tarih</label><input type="date" name="tarih" value="${esc(k.tarih)}"></div>
        <div><label>İlgili yer</label><select name="yer">${yerSecenek(k.yer)}</select></div>
        <div class="full"><label>Açıklama (isteğe bağlı)</label><input name="aciklama" maxlength="120" value="${esc(k.aciklama || '')}"></div>
      </div>`;
  }
  function pencere(k) {
    const d = openModal({ title: k ? 'Kaydı düzenle' : 'Yeni kayıt', ok: 'Kaydet', body: formHTML(k), onOk: d => {
      const f = formOku(d);
      if (!zorunluMu(f, [['kat', 'Kategori'], ['tutar', 'Tutar'], ['tarih', 'Tarih']])) return false;
      if (!(f.tutar > 0)) { toast('Tutar sıfırdan büyük olmalı.', 'err'); return false; }
      kaydet('maliyet', Object.assign({}, k || {}, f)).then(r => { if (r) { yil = +r.tarih.slice(0, 4); toast('Kaydedildi.'); go('maliyet'); } });
    } });
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-mt]'); if (!b) return;
      d.querySelector('[name=tur]').value = b.dataset.mt;
      d.querySelectorAll('[data-mt]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      d.querySelector('[name=kat]').innerHTML = KAT[b.dataset.mt].map(x => `<option>${x}</option>`).join('');
    });
  }

  PAGES.maliyet = function (el) {
    const TUM = maliyetKayitlari(), yillar = [...new Set(TUM.map(k => +k.tarih.slice(0, 4)).concat(new Date().getFullYear(), yil))].sort((a, b) => b - a);
    const K = TUM.filter(k => +k.tarih.slice(0, 4) === yil), hsGelir = K.filter(k => k.defter).reduce((s, k) => s + k.tutar, 0);
    const gider = K.filter(k => k.tur === 'gider').reduce((s, k) => s + k.tutar, 0), gelir = K.filter(k => k.tur === 'gelir').reduce((s, k) => s + k.tutar, 0);
    const toplamDa = ORNEK.tarlalar.reduce((s, t) => s + t.dekar, 0);
    const kats = {}; K.filter(k => k.tur === 'gider').forEach(k => { kats[k.kat] = (kats[k.kat] || 0) + k.tutar; });
    const katList = Object.entries(kats).sort((a, b) => b[1] - a[1]), kmax = katList.length ? katList[0][1] : 1;
    const ayG = AY.map((_, i) => K.filter(k => k.tur === 'gider' && +k.tarih.slice(5, 7) === i + 1).reduce((s, k) => s + k.tutar, 0));
    const ayL = AY.map((_, i) => K.filter(k => k.tur === 'gelir' && +k.tarih.slice(5, 7) === i + 1).reduce((s, k) => s + k.tutar, 0));
    el.innerHTML = head('Maliyetler', 'Çiftliğin gelir ve giderleri', `<select style="width:110px" id="m-yil">${yillar.map(y => `<option${y === yil ? ' selected' : ''}>${y}</option>`).join('')}</select><button class="btn" type="button" id="m-ekle">+ Kayıt ekle</button>`) + (!K.length ? bosDurum('maliyet', TUM.length ? `${yil} yılında kayıt yok` : 'Henüz gelir ya da gider girmedin', 'Masraflarını ve satışlarını girdikçe yıllık kâr-zarar burada görünür. Defter\'e girdiğin satışlar da buraya gelir olarak eklenir.', `<button class="btn" type="button" data-tikla="m-ekle">+ Kayıt ekle</button>`) : `
      <div class="stats">
        <div class="stat"><b class="down">${TL(gider)}</b><span>toplam gider</span></div>
        <div class="stat"><b class="up">${TL(gelir)}</b><span>toplam gelir</span></div>
        <div class="stat acc"><b>${TL(gelir - gider)}</b><span>net</span></div>
        <div class="stat"><b>${TL(hsGelir)}</b><span>hayvansal ürün satışları</span></div>
        <div class="stat"><b>${TL(K.filter(k => k.tur === 'gider' && ORNEK.tarlalar.some(t => t.tur === 'sera' && t.ad === k.yer)).reduce((s, k) => s + k.tutar, 0))}</b><span>seraların gideri</span></div>
      </div>
      <div class="two">
        <div class="panel"><h2>Giderler kategoriye göre</h2>
          <div class="bars" style="margin-top:12px">${katList.length ? '' : '<p class="muted">Bu yıl henüz gider girilmedi.</p>'}${katList.map(([k, v]) => `<div class="bar-row"><span>${esc(k)}</span><div class="bar"><i style="width:${v / kmax * 100}%"></i></div><span class="num">${TL(v)}</span></div>`).join('')}</div>
        </div>
        <div class="panel"><h2>Aylara göre</h2>
          ${barChart({ labels: AY, series: [{ ad: 'Gider', renk: 'var(--danger)', values: ayG }, { ad: 'Gelir', renk: 'var(--ok)', values: ayL }], fmtY: v => v >= 1000 ? fmt(v / 1000) + ' bin' : fmt(v) })}
        </div>
      </div>
      <div class="panel"><h2>Kayıtlar</h2>
        <table class="tbl"><thead><tr><th>Tarih</th><th>Kategori</th><th>İlgili yer</th><th class="num">Tutar</th><th></th></tr></thead><tbody>
        ${K.slice().reverse().map(k => `<tr><td>${trDate(k.tarih)}</td><td>${esc(k.kat)}${k.defter ? ` <span class="tag">Defter'den</span><div class="faint" style="font-size:.76rem">${esc(k.aciklama)}</div>` : k.aciklama ? `<div class="faint" style="font-size:.76rem">${esc(k.aciklama)}</div>` : ''}</td><td class="muted">${esc(k.yer)}</td><td class="num ${k.tur === 'gelir' ? 'up' : ''}">${k.tur === 'gelir' ? '+' : '−'}${TL(k.tutar)}</td><td><div style="display:flex;gap:2px;justify-content:flex-end">${k.defter ? `<button class="icon-btn" type="button" data-go="gecmis" title="Defter'de düzenle">✎</button>` : `<button class="icon-btn" type="button" data-duz="${k.id}" title="Düzenle">✎</button><button class="icon-btn" type="button" data-sil="${k.id}" title="Sil">✕</button>`}</div></td></tr>`).join('')}
        </tbody></table>
        <p class="hint">Defter'e girdiğin hasat, süt, yumurta, bal ve hayvan satışları buraya gelir olarak kendiliğinden eklenir; onları Defter'den düzenlersin. Aynı satışı burada ayrıca girersen iki kez sayılır.</p>
      </div>`);
    el.addEventListener('click', e => {
      if (e.target.closest('[data-soon]')) soon();
      if (e.target.closest('#m-ekle')) pencere(null);
      const dz = e.target.closest('[data-duz]'); if (dz) pencere(ORNEK.maliyet.find(k => k.id === +dz.dataset.duz));
      const sl = e.target.closest('[data-sil]');
      if (sl) { const k = ORNEK.maliyet.find(x => x.id === +sl.dataset.sil); kayitSil('maliyet', k.id, `${k.kat} · ${TL(k.tutar)}`); }
    });
    el.addEventListener('change', e => { if (e.target.id === 'm-yil') { yil = +e.target.value; go('maliyet'); }
    });
  };
})();
