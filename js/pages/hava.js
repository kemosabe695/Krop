/* Hava ve uyarılar: tarla konumuna göre 7 günlük tahmin, geçmiş hava (5 yıla kadar), tarım uyarıları.
   Kendi kayıtlarında veri Open-Meteo'dan gelir; uyarılar aşağıdaki kurallarla hesaplanır. Örnek verilerde örnek hava gösterilir. */
'use strict';
(function () {
  const gunAd = d => d.toLocaleDateString('tr-TR', { weekday: 'short' });
  const tarihAd = d => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const DONEM = [['hafta', 'Hafta', 7, 'gun'], ['ay', 'Ay', 30, 'gun'], ['3ay', '3 ay', 91, 'gun'], ['6ay', '6 ay', 182, 'hafta'], ['yil', 'Yıl', 365, 'hafta'], ['5yil', '5 yıl', 1825, 'ay']];
  let donem = 'ay', yerId = 1;

  // Günlük seriyi seçilen döneme göre gün / hafta / ay olarak toplar
  function seri(gecmis, kod) {
    const [, , gun, adim] = DONEM.find(d => d[0] === kod);
    const g = gecmis.slice(-gun);
    if (adim === 'gun') return g.map(x => ({ etiket: kod === 'hafta' ? gunAd(x.tarih) : tarihAd(x.tarih), max: x.max, min: x.min, yagis: x.yagis }));
    const gruplar = [];
    g.forEach(x => {
      const anahtar = adim === 'ay' ? x.tarih.getFullYear() + '-' + x.tarih.getMonth() : Math.floor((x.tarih - g[0].tarih) / (7 * 864e5));
      let grp = gruplar[gruplar.length - 1];
      if (!grp || grp.anahtar !== anahtar) { grp = { anahtar, ilk: x.tarih, n: 0, max: 0, min: 0, yagis: 0 }; gruplar.push(grp); }
      grp.n++; grp.max += x.max; grp.min += x.min; grp.yagis += x.yagis;
    });
    return gruplar.map(r => ({ etiket: adim === 'ay' ? r.ilk.toLocaleDateString('tr-TR', { month: 'short', year: '2-digit' }) : tarihAd(r.ilk),
      max: Math.round(r.max / r.n * 10) / 10, min: Math.round(r.min / r.n * 10) / 10, yagis: Math.round(r.yagis * 10) / 10 }));
  }
  function gecmisHTML(H) {
    const [, ad, gun, adim] = DONEM.find(d => d[0] === donem), g = H.gecmis.slice(-gun), s = seri(H.gecmis, donem);
    const top = g.reduce((a, x) => a + x.yagis, 0), ort = g.reduce((a, x) => a + (x.max + x.min) / 2, 0) / g.length;
    const enSicak = g.reduce((a, x) => x.max > a.max ? x : a), enSoguk = g.reduce((a, x) => x.min < a.min ? x : a);
    const birim = { gun: 'günlük', hafta: 'haftalık ortalama', ay: 'aylık ortalama' }[adim];
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <h2>Geçmiş hava</h2>
        <div class="seg small" id="hv-donem">${DONEM.map(([k, a]) => `<button type="button" data-donem="${k}" aria-pressed="${k === donem}">${a}</button>`).join('')}</div>
      </div>
      <div class="sub">Son ${ad.toLocaleLowerCase('tr-TR')} · toplam yağış ${fmt(top, 1)} mm${donem === '5yil' ? ` (yılda ortalama ${fmt(top / 5)} mm)` : ''} · ortalama sıcaklık ${fmt(ort, 1)}° · en sıcak ${enSicak.max}° (${tarihAd(enSicak.tarih)}) · en soğuk ${enSoguk.min}° (${tarihAd(enSoguk.tarih)})</div>
      ${tempRainChart({ labels: s.map(x => x.etiket), tmax: s.map(x => x.max), tmin: s.map(x => x.min), rain: s.map(x => x.yagis) })}
      <p class="hint">Sıcaklıklar ${birim}; yağış ${adim === 'gun' ? 'günlük' : adim === 'hafta' ? 'haftalık' : 'aylık'} toplam.</p>`;
  }

  const gunStr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const r1 = v => v == null ? null : Math.round(v * 10) / 10;
  const konum = t => Array.isArray(t.merkez) ? t.merkez : (() => { const i = Hava.ilBul(t.il) || Hava.ilBul(state.user.il); return i ? [i.lat, i.lon] : null; })();

  // Open-Meteo yanıtlarını sayfanın kullandığı biçime çevirir
  function donustur(tahmin, arsiv) {
    const d = tahmin.daily, bugun = gunStr(new Date());
    const satir = i => ({ tarih: new Date(d.time[i] + 'T12:00'), gun: d.time[i], max: r1(d.temperature_2m_max[i]), min: r1(d.temperature_2m_min[i]), yagis: r1(d.precipitation_sum[i]) || 0,
      ruzgar: Math.round(d.wind_speed_10m_max[i] || 0), kod: d.weather_code[i], olas: d.precipitation_probability_max[i], et0: d.et0_fao_evapotranspiration[i] || 0 });
    const tum = d.time.map((_, i) => satir(i)).filter(x => x.max != null && x.min != null);
    const gunler = tum.filter(x => x.gun >= bugun).slice(0, 7), son30 = tum.filter(x => x.gun < bugun).slice(-30);
    let gecmis = [];
    if (arsiv && arsiv.daily) {
      const a = arsiv.daily;
      gecmis = a.time.map((t, i) => ({ tarih: new Date(t + 'T12:00'), gun: t, max: r1(a.temperature_2m_max[i]), min: r1(a.temperature_2m_min[i]), yagis: r1(a.precipitation_sum[i]) || 0 }))
        .filter(x => x.max != null && x.min != null);
    }
    const son = gecmis.length ? gecmis[gecmis.length - 1].gun : '';
    gecmis = gecmis.concat(son30.filter(x => x.gun > son));
    return { gunler, son30, gecmis, arsivVar: !!(arsiv && arsiv.daily) };
  }

  // Tarım uyarıları (kurallar). Her uyarı: sınıf, simge, başlık, açıklama ve isteğe bağlı hatırlatıcı önerisi.
  function uyarilar(H, t) {
    const U = [], G = H.gunler, sera = t.tur === 'sera', s = t.sera || {};
    const gAd = g => `${gunAd(g.tarih)} (${tarihAd(g.tarih)})`;
    const hk = (baslik, g, saat, not) => ({ baslik, tarih: g ? g.gun : gunStr(new Date()), saat, tarla: t.id || null, not });
    if (!sera) {
      const donlu = G.filter(g => g.min <= 0);
      if (donlu.length) {
        const en = donlu.reduce((a, g) => g.min < a.min ? g : a);
        U.push({ cls: en.min <= -2 ? 'risk' : 'warn', ikon: 'w_kar', baslik: `Don riski: ${donlu.map(gAd).join(', ')}`,
          metin: `En düşük ${fmt(en.min, 1)}° (${gunAd(en.tarih)} gecesi). Fide ya da yeni çıkış yapmış ekin zarar görebilir; sulu tarlalarda don öncesi akşam hafif sulama toprağı ılık tutar.${/^Kuzey/.test(t.baki || '') ? ' Tarlan kuzeye baktığı için don biraz daha etkili olabilir.' : ''}`,
          hk: hk(`Don riski: ${t.ad}`, en, '18:00', `Gece ${fmt(en.min, 1)}° bekleniyor.`) });
      }
      const ilac = G.filter(g => g.yagis < 0.5 && (g.olas == null || g.olas < 40) && g.ruzgar < 15 && g.max >= 8).slice(0, 3);
      U.push(ilac.length
        ? { cls: 'good', ikon: 'w_gunes', baslik: `İlaçlamaya uygun günler: ${ilac.map(gAd).join(', ')}`, metin: "Yağış beklenmiyor, rüzgâr 15 km/sa'in altında. Sabah erken ya da akşamüstü uygula.", hk: hk(`İlaçlama: ${t.ad}`, ilac[0], '07:00', 'Yağış yok, rüzgâr düşük.') }
        : { cls: 'info', ikon: 'w_bulut', baslik: 'Önümüzdeki 7 günde ilaçlamaya uygun gün görünmüyor', metin: 'Yağış, rüzgâr ya da düşük sıcaklık nedeniyle. Tahmin günlük güncellenir.' });
      if (t.sulama !== 'kuru') {
        const s7 = H.son30.slice(-7), yag7 = s7.reduce((a, g) => a + g.yagis, 0), et7 = s7.reduce((a, g) => a + (g.et0 || 0), 0), ay = new Date().getMonth() + 1;
        if (ay >= 4 && ay <= 9 && et7 - yag7 >= 20) U.push({ cls: 'warn', ikon: 'su', baslik: 'Sulamayı planla', metin: `Son 7 günde buharlaşma ve terleme yaklaşık ${fmt(et7)} mm, yağış ${fmt(yag7, 1)} mm. Toprak kuruyor olabilir.`, hk: hk(`Sulama: ${t.ad}`, null, '18:00', 'Su açığı oluştu.') });
        else U.push({ cls: 'info', ikon: 'w_yagmur', baslik: 'Şu an sulama gerekmiyor görünüyor', metin: `Son 7 günde yağış ${fmt(yag7, 1)} mm, buharlaşma ve terleme yaklaşık ${fmt(et7)} mm.` });
      }
    } else {
      const soguk = G.filter(g => g.min <= (s.isitma === 'yok' ? 0 : 5));
      if (soguk.length) {
        const en = soguk.reduce((a, g) => g.min < a.min ? g : a);
        U.push(s.isitma === 'yok'
          ? { cls: 'risk', ikon: 'w_kar', baslik: `Don riski: ${soguk.map(gAd).join(', ')}`, metin: `Dışarısı ${fmt(en.min, 1)}°'ye düşecek. Isıtmasız serada iç sıcaklık 0°'nin altına inebilir; bitkileri ikinci bir örtüyle koru.`, hk: hk(`${t.ad}: don önlemi`, en, '18:00', `Dışarısı ${fmt(en.min, 1)}°.`) }
          : { cls: 'warn', ikon: 'w_kar', baslik: `Isıtma yüklü geceler: ${soguk.map(g => gunAd(g.tarih)).join(', ')}`, metin: `Dışarısı ${fmt(en.min, 1)}°'ye kadar düşecek; ${seraAd('isitma', s.isitma).toLocaleLowerCase('tr-TR')} tüketimi artacak${s.perde ? '. Enerji perdesini akşam kapat' : ''}.`, hk: hk(`${t.ad}: ısıtmayı kontrol et`, en, '20:00', 'Gece soğuk.') });
      }
      const nem = G.filter(g => g.yagis >= 1 && g.max <= 18);
      if (nem.length) U.push({ cls: 'warn', ikon: 'su', baslik: `Yüksek nem ve mantar riski: ${nem.map(g => gunAd(g.tarih)).join(', ')}`, metin: 'Yağışlı ve serin günlerde sera içi nem yükselir; kurşuni küf ve mildiyö riski artar. Sabah kısa süre havalandır, akşam sulama yapma.', hk: hk(`${t.ad}: sabah havalandır`, nem[0], '09:00', 'Yüksek nem, mantar riski.') });
      const hv = G.filter(g => g.max >= 15 && g.yagis < 0.5 && g.ruzgar < 20).slice(0, 3);
      if (hv.length) U.push({ cls: 'good', ikon: 'w_gunes', baslik: `Havalandırmaya uygun: ${hv.map(g => gunAd(g.tarih)).join(', ')} öğlen`, metin: `Dışarısı ${fmt(Math.max(...hv.map(g => g.max)))}°'ye çıkıyor, rüzgâr düşük. Öğle saatlerinde pencereleri açarak nemi at.` });
      const sicak = G.filter(g => g.max >= 30);
      if (sicak.length) U.push({ cls: 'warn', ikon: 'w_gunes', baslik: `Aşırı sıcak: ${sicak.map(g => gunAd(g.tarih)).join(', ')}`, metin: 'Sera içi 35°\'yi geçebilir; gölgeleme ve tam havalandırma yap, sulamayı sabah erken ver.' });
      const ortu = G.filter(g => g.ruzgar >= 35 || [71, 73, 75, 77, 85, 86].includes(g.kod));
      if (ortu.length) U.push({ cls: 'info', ikon: 'sera', baslik: `Örtüyü kontrol et: ${ortu.map(g => gunAd(g.tarih)).join(', ')}`, metin: 'Kuvvetli rüzgâr ya da kar bekleniyor. Gevşek örtüyü ve kapıları kontrol et; çatıda kar biriktirme.' });
    }
    const kuvvetli = G.filter(g => g.yagis >= 20);
    if (kuvvetli.length) U.push({ cls: 'warn', ikon: 'w_yagmur', baslik: `Kuvvetli yağış: ${kuvvetli.map(g => `${gunAd(g.tarih)} ${fmt(g.yagis)} mm`).join(', ')}`, metin: 'İlaçlama ve gübrelemeyi bu günlerden sonraya bırak; sel ve su birikmesine karşı kanalları kontrol et.' });
    if (!sera) {
      const sicak = G.filter(g => g.max >= 35);
      if (sicak.length) U.push({ cls: 'warn', ikon: 'w_gunes', baslik: `Aşırı sıcak: ${sicak.map(g => `${gunAd(g.tarih)} ${fmt(g.max)}°`).join(', ')}`, metin: 'Çiçeklenme ve tane dolumundaki ürünler zarar görebilir. Sulamayı sabah erken ya da akşam yap.' });
      const firt = G.filter(g => g.ruzgar >= 40);
      if (firt.length) U.push({ cls: 'info', ikon: 'w_firtina', baslik: `Kuvvetli rüzgâr: ${firt.map(g => `${gunAd(g.tarih)} ${g.ruzgar} km/sa`).join(', ')}`, metin: 'Yağmurlama sulamayı ve ilaçlamayı bu günlerde yapma.' });
    }
    return U;
  }

  const uyariHTML = (U) => U.length ? U.map((u, i) => `<div class="alert ${u.cls}"><div class="a-ico">${icon(u.ikon)}</div><div style="flex:1"><b>${esc(u.baslik)}</b><p>${esc(u.metin)}</p></div>${u.hk ? `<button class="btn ghost hk" type="button" data-hu="${i}">${icon('hatirlatici')} Hatırlat</button>` : ''}</div>`).join('')
    : `<div class="alert good"><div class="a-ico">${icon('w_gunes')}</div><div><b>Önümüzdeki 7 gün için uyarı yok</b><p>Tahmin her açılışta yenilenir.</p></div></div>`;
  const gunlerHTML = (G, t) => `
      <div class="panel">
        <h2>Önümüzdeki 7 gün</h2><div class="sub">${esc(t.ad)}${t.ilce || t.il ? ' · ' + [t.ilce, t.il].filter(Boolean).map(esc).join(', ') : ''}</div>
        <div class="days">${G.map((g, i) => { const k = Hava.kod(g.kod, 1); return `
          <div class="day ${g.min <= -2 ? 'frost' : ''}">
            <b>${i === 0 ? 'Bugün' : gunAd(g.tarih)}</b>${icon(k.icon)}
            <span class="t">${fmt(g.max)}° <span class="faint">${fmt(g.min)}°</span></span>
            <span class="r">${g.yagis ? fmt(g.yagis, 1) + ' mm' : '&nbsp;'}</span>
            <span class="faint" style="font-size:.74rem">${g.ruzgar} km/sa</span>
          </div>`; }).join('')}</div>
      </div>`;

  // Kendi kayıtları: gerçek hava
  async function gercekSayfa(el, t, ust) {
    const k = konum(t);
    el.innerHTML = ust + `<div id="hv-icerik"><div class="panel"><p class="muted" style="margin:0">Hava verisi yükleniyor…</p></div></div>`;
    if (!k) { el.querySelector('#hv-icerik').innerHTML = bosDurum('konum', 'Konum yok', "Hava verisi için tarlanın ilini seç ya da haritada konumunu işaretle.", `<button class="btn" type="button" data-go="tarlalar">Tarla ve seralarım'a git</button>`); return; }
    const [tr, ar] = await Promise.all([window.krop.weather.tahmin(k[0], k[1]), window.krop.weather.arsiv(k[0], k[1])]);
    const kutu = el.querySelector('#hv-icerik'); if (!kutu || !el.isConnected) return;
    if (!tr || !tr.ok) { kutu.innerHTML = `<div class="alert warn"><div class="a-ico">${icon('uyari')}</div><div style="flex:1"><b>Hava verisi şu an alınamadı</b><p>İnternet bağlantını kontrol et; birazdan tekrar dene.</p></div><button class="btn ghost" type="button" data-yenile>Tekrar dene</button></div>`; return; }
    const H = donustur(tr.veri, ar && ar.ok ? ar.veri : null), U = uyarilar(H, t);
    el._H = H; el._U = U;
    kutu.innerHTML = `
      <h2 style="font-size:1.05rem;margin:6px 0 10px">Uyarılar</h2>
      <div class="stack" style="gap:10px;margin-bottom:18px">${uyariHTML(U)}</div>
      ${gunlerHTML(H.gunler, t)}
      <div class="panel"><div id="hv-gecmis">${H.gecmis.length ? gecmisHTML(H) : '<p class="muted">Geçmiş hava verisi alınamadı.</p>'}</div>
        ${H.arsivVar ? '' : '<p class="hint">5 yıllık arşiv şu an alınamadı; yalnızca son 30 gün gösteriliyor.</p>'}</div>
      <p class="hint">Uyarılar genel tarım kurallarına göre hesaplanır; ürüne, gelişme dönemine ve toprağına göre farklılık gösterebilir.</p>`;
  }

  PAGES.hava = function (el) {
    const H = ORNEK.hava, tarlasiz = !ORNEK.tarlalar.length, t = ORNEK.tarlalar.find(x => x.id === yerId) || ORNEK.tarlalar[0] || { id: 0, ad: state.user.il || 'İlin', il: state.user.il || '', ilce: 'il merkezi', tur: 'tarla' }, sera = t.tur === 'sera';
    const don = H.gunler.find(g => g.min <= -2);
    const ilac = H.gunler.filter(g => g.yagis === 0 && g.ruzgar < 12 && g.max >= 5).slice(0, 2);
    const s = H.son30, top = s.reduce((a, g) => a + g.yagis, 0);
    const ust = head('Hava ve uyarılar', 'Tarlanın konumuna göre tahmin ve tarım uyarıları.') + `
      <div class="panel" style="display:flex;gap:18px;align-items:flex-end;flex-wrap:wrap">
        ${tarlasiz ? `<div style="flex:1;min-width:260px"><label>Konum</label><p style="margin:4px 0 0"><b>${esc(t.il || 'İl seçilmedi')}</b> <span class="muted">· Tarla eklemediğin için ilinin havası gösteriliyor.</span> <button type="button" class="link-btn" data-go="tarlalar">Tarla ekle</button></p></div>` : ''}<div style="min-width:260px"${tarlasiz ? ' hidden' : ''}><label>Tarla ya da sera</label><select id="hv-yer">${ORNEK.tarlalar.map(x => `<option value="${x.id}"${x.id === t.id ? ' selected' : ''}>${x.tur === 'sera' ? 'Sera · ' : ''}${esc(x.ad)}${x.ilce || x.il ? ' · ' + esc(x.ilce || x.il) : ''}</option>`).join('')}</select></div>
        <p class="hint" style="margin:0 0 10px">Hava verisi: Open-Meteo. Hava istasyonun varsa ileride bağlayabileceksin.</p>
      </div>`;
    el.addEventListener('change', e => { if (e.target.id === 'hv-yer') { yerId = +e.target.value; go('hava'); } });
    if (!ORNEK_ACIK) {
      gercekSayfa(el, t, ust);
      el.addEventListener('click', e => {
        if (e.target.closest('[data-yenile]')) { go('hava'); return; }
        const dn = e.target.closest('[data-donem]');
        if (dn && el._H) { donem = dn.dataset.donem; el.querySelector('#hv-gecmis').innerHTML = gecmisHTML(el._H); return; }
        const b = e.target.closest('[data-hu]'); if (b && el._U) hatirlaticiPenceresi(el._U[+b.dataset.hu].hk);
      });
      return;
    }
    el.innerHTML = ust + `

      <h2 style="font-size:1.05rem;margin:6px 0 10px">Uyarılar</h2>
${sera ? `      <div class="stack" style="gap:10px;margin-bottom:18px">
        ${t.sera.isitma === 'yok'
          ? `<div class="alert risk"><div class="a-ico">${icon('w_kar')}</div><div><b>Don riski: ${don ? gunAd(don.tarih) : 'Çarşamba'} gecesi dışarıda ${don ? don.min : -2}°</b><p>Isıtmasız serada iç sıcaklık 0°'nin altına inebilir. Bitkileri ikinci bir örtüyle koru; gerekirse o gece geçici ısıtıcı kullan.</p></div><button class="btn ghost hk" type="button" data-hk="seradon">${icon('hatirlatici')} Hatırlat</button></div>`
          : `<div class="alert risk"><div class="a-ico">${icon('w_kar')}</div><div><b>Isıtma yüklü geceler: ${H.gunler.filter(g => g.min <= 0).map(g => gunAd(g.tarih)).join(', ')}</b><p>Dışarısı ${Math.min(...H.gunler.map(g => g.min))}°'ye kadar düşecek. Hedef gece sıcaklığı 12° için ${esc(seraAd('isitma', t.sera.isitma).toLocaleLowerCase('tr-TR'))} tüketimi artacak${t.sera.perde ? '; enerji perdesini akşam kapat' : ''}.</p></div><button class="btn ghost hk" type="button" data-hk="isitma">${icon('hatirlatici')} Hatırlat</button></div>`}
        <div class="alert warn"><div class="a-ico">${icon('su')}</div><div><b>Yüksek nem ve mantar riski: Salı ve Çarşamba</b><p>Yağışlı ve serin günlerde sera içi nem %90'ı geçebilir; kurşuni küf ve mildiyö riski artar. Sabah kısa süre havalandır, akşam sulama yapma.</p></div><button class="btn ghost hk" type="button" data-hk="nem">${icon('hatirlatici')} Hatırlat</button></div>
        <div class="alert good"><div class="a-ico">${icon('w_gunes')}</div><div><b>Havalandırmaya uygun: ${ilac.map(g => gunAd(g.tarih)).join(', ')} öğlen</b><p>Dışarısı ${Math.max(...ilac.map(g => g.max))}°'ye çıkıyor ve rüzgâr düşük. Öğle saatlerinde çatı ve yan pencereleri açarak nemi at.</p></div></div>
        <div class="alert info"><div class="a-ico">${icon('sera')}</div><div><b>Örtüyü kontrol et: Salı rüzgâr 22 km/sa</b><p>Gevşek naylon ve açık kapılar rüzgârda zarar görebilir. Kar yağarsa çatıdaki karı biriktirmeden temizle.</p></div></div>
` : `      <div class="stack" style="gap:10px;margin-bottom:18px">
        ${don ? `<div class="alert risk"><div class="a-ico">${icon('w_kar')}</div><div><b>Don riski: ${gunAd(don.tarih)} gecesi ${don.min}°</b><p>Fide ya da yeni çıkış yapmış ekin varsa zarar görebilir. Sulu tarlalarda don öncesi akşam hafif sulama toprağı ılık tutar.</p></div><button class="btn ghost hk" type="button" data-hk="don">${icon('hatirlatici')} Hatırlat</button></div>` : ''}
        <div class="alert good"><div class="a-ico">${icon('w_gunes')}</div><div><b>İlaçlamaya uygun günler: ${ilac.map(g => `${gunAd(g.tarih)} (${tarihAd(g.tarih)})`).join(', ')}</b><p>Yağış yok, rüzgâr 12 km/sa'nin altında. Sabah erken ya da akşamüstü uygula.</p></div><button class="btn ghost hk" type="button" data-hk="ilac">${icon('hatirlatici')} Hatırlat</button></div>
        <div class="alert info"><div class="a-ico">${icon('w_yagmur')}</div><div><b>Sulama gerekmiyor</b><p>Son 30 günde ${fmt(top, 1)} mm yağış düştü ve bitki su tüketimi kışa girerken düşük. ${esc(t.ad)} için bir sonraki kontrol: ilkbahar.</p></div></div>
        ${tarlasiz ? '' : `<div class="alert warn"><div class="a-ico">${icon('oneri')}</div><div><b>Buğday ekimi için süre daralıyor</b><p>Konya'da kışlık buğday için uygun ekim dönemi genelde Ekim başı – Kasım ortası. Tepe tarla henüz ekilmediyse geç kalma.</p></div><button class="btn ghost hk" type="button" data-hk="ekim">${icon('hatirlatici')} Hatırlat</button></div>`}
`}
      </div>

      <div class="panel">
        <h2>Önümüzdeki 7 gün</h2><div class="sub">${esc(t.ad)} · ${esc(t.ilce)}, ${esc(t.il)}</div>
        <div class="days">${H.gunler.map((g, i) => { const k = Hava.kod(g.kod, 1); return `
          <div class="day ${g.min <= -2 ? 'frost' : ''}">
            <b>${i === 0 ? 'Bugün' : gunAd(g.tarih)}</b>${icon(k.icon)}
            <span class="t">${g.max}° <span class="faint">${g.min}°</span></span>
            <span class="r">${g.yagis ? fmt(g.yagis, 1) + ' mm' : '&nbsp;'}</span>
            <span class="faint" style="font-size:.74rem">${g.ruzgar} km/sa</span>
          </div>`; }).join('')}</div>
      </div>

      <div class="panel">
        <div id="hv-gecmis">${gecmisHTML(H)}</div>
      </div>`;
    el.addEventListener('click', e => {
      const dn = e.target.closest('[data-donem]');
      if (dn) { donem = dn.dataset.donem; el.querySelector('#hv-gecmis').innerHTML = gecmisHTML(H); return; }
      const b = e.target.closest('[data-hk]'); if (!b) return;
      const on = { don: { baslik: 'Don riski: Ova tarlası', saat: '18:00', tarla: 1, not: `Gece ${don ? don.min : ''}° bekleniyor.` },
        ilac: { baslik: 'İlaçlama günü', saat: '07:00', tarla: 2, not: 'Yağış yok, rüzgâr düşük.' },
        ekim: { baslik: 'Tepe tarla buğday ekimi', saat: '08:00', tarla: 3, not: 'Ekim dönemi sona eriyor.' },
        isitma: { baslik: `${t.ad}: ısıtmayı kontrol et`, saat: '20:00', tarla: t.id, not: 'Gece dışarısı donacak.' },
        seradon: { baslik: `${t.ad}: don önlemi`, saat: '18:00', tarla: t.id, not: 'Isıtmasız serada don riski.' },
        nem: { baslik: `${t.ad}: sabah havalandır`, saat: '09:00', tarla: t.id, not: 'Yüksek nem, mantar riski.' } }[b.dataset.hk];
      hatirlaticiPenceresi(on);
    });
  };
})();
