/* Hatırlatıcılar: zamanlı bildirimler. Kayıtlar veritabanına yazılır; Krop+ açıkken zamanı gelince telefon bildirimi gönderilir. */
'use strict';
(function () {
  const TUR = { don: ['w_kar', 'risk'], ilac: ['w_gunes', 'good'], sulama: ['w_yagmur', 'info'], genel: ['hatirlatici', 'warn'] };
  const tarlaAd = id => (ORNEK.tarlalar.find(t => t.id === id) || {}).ad || 'Genel';
  const TEKRAR = ['Bir kez', 'Her gün', 'Her hafta', 'Her ay', 'Her yıl'];
  const iki = n => String(n).padStart(2, '0');
  const dtYaz = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}T${iki(d.getHours())}:${iki(d.getMinutes())}`;
  const zamanYaz = dt => new Date(dt).toLocaleString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', hour: '2-digit', minute: '2-digit' });
  function sonraki(dt, tekrar) {
    const d = new Date(dt);
    if (tekrar === 'Her gün') d.setDate(d.getDate() + 1);
    else if (tekrar === 'Her hafta') d.setDate(d.getDate() + 7);
    else if (tekrar === 'Her ay') d.setMonth(d.getMonth() + 1);
    else if (tekrar === 'Her yıl') d.setFullYear(d.getFullYear() + 1);
    else return null;
    return dtYaz(d);
  }

  // Zamanı gelen hatırlatıcılar ana süreçte denetlenir (Krop+ tepsideyken de çalışır).
  // Tetiklenince buraya haber gelir: kayıtlar yenilenir, istenirse uygulama içinde de gösterilir.
  window.krop.on('hatirlatici:tetiklendi', async v => {
    if (!state.user) return;
    if (v.ekranda) toast(`Hatırlatıcı: ${v.baslik}`);
    if (!ORNEK_ACIK) { await veriYukle(); if (state.page === 'hatirlatici' || state.page === 'genel') go(state.page); }
  });

  function bildir(baslik, govde) {
    if (!bildirimIzni()) { toast('Bildirimlere izin verilmedi. Ayarlar → Bildirimler bölümünden açabilirsin.', 'warn'); return; }
    bildirimGonder(baslik, govde);
  }

  // Hatırlatıcı ekleme penceresi; başka sayfalardan (ör. hava uyarıları) ön doldurmayla da açılır.
  window.hatirlaticiPenceresi = function (on = {}) {
    const bugun = new Date().toISOString().slice(0, 10);
    const [tarih, saat] = on.zamanDT ? on.zamanDT.split('T') : [on.tarih || bugun, on.saat || '08:00'];
    openModal({
      title: on.id ? 'Hatırlatıcıyı düzenle' : 'Hatırlatıcı kur', ok: 'Hatırlatıcıyı kaydet',
      body: `
        <label>Başlık</label><input name="baslik" maxlength="80" value="${esc(on.baslik || '')}" placeholder="ör. Pınar yanı ilaçlama">
        <div class="form-grid">
          <div><label>Tarih</label><input type="date" name="tarih" value="${esc(tarih)}"></div>
          <div><label>Saat</label><input type="time" name="saat" value="${esc(saat)}" style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--line);background:var(--bg2);color:var(--text);font:inherit"></div>
          <div><label>Tekrar</label><select name="tekrar">${TEKRAR.map(t => `<option${t === on.tekrar ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
          <div><label>İlgili tarla</label><select name="tarla"><option value="">Genel</option>${ORNEK.tarlalar.map(t => `<option value="${t.id}"${t.id === on.tarla ? ' selected' : ''}>${esc(t.ad)}</option>`).join('')}</select></div>
        </div>
        <label>Not (bildirimde görünür)</label><input name="not" value="${esc(on.not || '')}" maxlength="140">
        <label class="check"><input type="checkbox" name="ekranda" ${on.ekranda === false ? '' : 'checked'}> Ayrıca uygulama içinde de göster</label>`,
      onOk: d => {
        const f = formOku(d);
        if (!zorunluMu(f, [['baslik', 'Başlık'], ['tarih', 'Tarih'], ['saat', 'Saat']])) return false;
        const zamanDT = `${f.tarih}T${f.saat}`;
        const k = Object.assign({}, on.id ? on : { acik: true, tur: on.tur || 'genel' }, {
          baslik: f.baslik, zamanDT, zaman: zamanYaz(zamanDT), tekrar: f.tekrar, tarla: f.tarla ? +f.tarla : null, not: f.not, ekranda: f.ekranda
        });
        if (new Date(zamanDT).getTime() < Date.now() && k.tekrar === 'Bir kez') { toast('Geçmiş bir zaman seçtin; ileri bir tarih ya da saat seç.', 'err'); return false; }
        kaydet('hatirlatici', k).then(r => { if (r) { toast('Hatırlatıcı kaydedildi.'); if (state.page === 'hatirlatici' || state.page === 'genel') go(state.page); } });
      }
    });
  };

  PAGES.hatirlatici = function (el) {
    const H = ORNEK.hatirlaticilar;
    el.innerHTML = head('Hatırlatıcılar', 'Belirlediğin zamanda telefon bildirimi olarak gelir.', `<button class="btn" type="button" id="h-ekle">+ Hatırlatıcı ekle</button>`) +
      (bildirimIzni() ? '' : `<div class="alert warn" style="margin-bottom:16px;align-items:center"><div class="a-ico">${icon('uyari')}</div>
        <div style="flex:1"><b>Bildirimler kapalı</b><p>İzin vermezsen hatırlatıcılar bildirim gönderemez; yalnızca bu listede görünür.</p></div>
        <button class="btn" type="button" id="h-izin" style="margin:0">Bildirimlere izin ver</button></div>`) + `
      <div class="two">
        <div class="panel"><h2>Yaklaşan</h2>
          <div class="stack" style="gap:10px;margin-top:12px">
            ${H.length ? '' : '<p class="muted">Henüz hatırlatıcı yok. Sağ üstten ekleyebilir ya da Hava ve uyarılar sayfasından tek tıkla kurabilirsin.</p>'}
            ${H.map(h => { const [ic, cls] = TUR[h.tur] || TUR.genel; return `
              <div class="alert ${cls}" style="align-items:center;${h.acik ? '' : 'opacity:.55'}">
                <div class="a-ico">${icon(ic)}</div>
                <div style="flex:1;min-width:0"><b>${esc(h.baslik)}</b><p>${esc(h.zaman || '')} · ${esc(h.tekrar || 'Bir kez')} · ${esc(tarlaAd(h.tarla))}${h.not ? ' — ' + esc(h.not) : ''}</p></div>
                <label class="switch" title="Aç / kapat"><input type="checkbox" ${h.acik ? 'checked' : ''} data-ac="${h.id}"><span></span></label>
                ${ORNEK_ACIK ? '' : `<button class="icon-btn" type="button" data-duz="${h.id}" title="Düzenle">✎</button><button class="icon-btn" type="button" data-sil="${h.id}" title="Sil">✕</button>`}
              </div>`; }).join('')}
          </div>
        </div>
        <div class="stack">
          <div class="panel"><h2>Hava uyarılarından öneriler</h2><div class="sub">Hava ve uyarılar sayfasındaki uyarılar için tek tıkla hatırlatıcı kurabilirsin.</div>
            ${ORNEK_ACIK ? '' : '<p class="muted">Hava ve uyarılar sayfasında her uyarının yanındaki Hatırlat düğmesiyle tek tıkla hatırlatıcı kurabilirsin.</p>'}
            <div class="list"${ORNEK_ACIK ? '' : ' hidden'}>
              <button type="button" class="list-item" data-oner="don"><div class="li-ico">${icon('w_kar')}</div><div><b>Don riski · Çarşamba gecesi</b><span>Akşam 18:00'de uyar</span></div></button>
              <button type="button" class="list-item" data-oner="ilac"><div class="li-ico">${icon('w_gunes')}</div><div><b>İlaçlamaya uygun · Pazar ve Pazartesi</b><span>Sabah 07:00'de uyar</span></div></button>
            </div>
          </div>
          <div class="panel"><h2>Bildirimler</h2>
            <div class="field"><div class="field-l"><b>Test bildirimi</b><span>telefon bildiriminin çalıştığını kontrol et.</span></div>
              <button class="btn ghost" type="button" id="h-test">Şimdi gönder</button></div>
            <div class="field"><div class="field-l"><b>1 dakika sonra</b><span>Zamanlı bildirimi dene (Krop+ açık kalmalı).</span></div>
              <button class="btn ghost" type="button" id="h-test60">Kur</button></div>
            <p class="hint">Krop+'ı kapattığında saatin yanındaki sistem tepsisinde çalışmaya devam eder; hatırlatıcılar zamanında gelir. Bunu Ayarlar → Bildirimler'den değiştirebilirsin.</p>
          </div>
        </div>
      </div>`;
    el.addEventListener('change', e => {
      const a = e.target.closest('[data-ac]'); if (!a) return;
      const h = H.find(x => x.id === +a.dataset.ac);
      if (ORNEK_ACIK) { a.checked = h.acik; kaydet(); return; }
      let yeni = Object.assign({}, h, { acik: a.checked });
      // Kapalıyken zamanı geçmiş bir hatırlatıcı açılırsa, tekrarlıysa sonraki zamana alınır
      if (a.checked && new Date(h.zamanDT).getTime() < Date.now()) {
        let dt = sonraki(h.zamanDT, h.tekrar); while (dt && new Date(dt).getTime() <= Date.now()) dt = sonraki(dt, h.tekrar);
        if (!dt) { a.checked = false; toast('Bu hatırlatıcının zamanı geçmiş; düzenleyip yeni bir zaman seç.', 'err'); return; }
        yeni = Object.assign(yeni, { zamanDT: dt, zaman: zamanYaz(dt) });
      }
      kaydet('hatirlatici', yeni).then(r => { if (r) go('hatirlatici'); });
    });
    el.addEventListener('click', e => {
      if (e.target.closest('[data-soon]')) { e.preventDefault(); soon(); }
      const dz = e.target.closest('[data-duz]'); if (dz) hatirlaticiPenceresi(H.find(h => h.id === +dz.dataset.duz));
      const sl = e.target.closest('[data-sil]'); if (sl) { const h = H.find(x => x.id === +sl.dataset.sil); kayitSil('hatirlatici', h.id, h.baslik); }
      if (e.target.closest('#h-ekle')) hatirlaticiPenceresi();
      if (e.target.closest('#h-izin')) {
        window.krop.settings.set('notifications', 'true').then(r => {
          if (!r.ok) return;
          state.settings = r.settings; go('hatirlatici');
          bildirimGonder('Krop+', 'Bildirimler açıldı. Hatırlatıcıların bu şekilde gelecek.');
        });
      }
      const o = e.target.closest('[data-oner]');
      if (o) hatirlaticiPenceresi(o.dataset.oner === 'don'
        ? { baslik: 'Don riski: Ova tarlası', saat: '18:00', tarla: 1, not: 'Gece −2° bekleniyor.' }
        : { baslik: 'İlaçlama günü: Pınar yanı', saat: '07:00', tarla: 2, not: 'Yağış yok, rüzgâr düşük.' });
      if (e.target.closest('#h-test')) bildir('Krop+ hatırlatıcı', 'Bildirimler çalışıyor. Hatırlatıcıların bu şekilde gelecek.');
      if (e.target.closest('#h-test60')) {
        if (!bildirimIzni()) { bildir(); return; }
        setTimeout(() => bildir('Krop+ hatırlatıcı', '1 dakika önce kurduğun test hatırlatıcısı.'), 60000);
        toast('Test hatırlatıcısı 1 dakika sonra gelecek.', 'ok');
      }
    });
  };
})();
