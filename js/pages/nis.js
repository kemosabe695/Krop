/* Niş ürünler: genel bilgi kartları, niş ürünler için dekar başına kâr hesabı,
   niş mikro filiz kâr hesaplayıcı, nadir baharatların üretildiği iller haritası (TÜİK). */
'use strict';
(function () {
  const N0 = window.NICHE;
  // Mikro filiz listesi: karışımlar ve niş olmayanlar çıkarıldı, çeşit adları sadeleştirildi.
  // Yalnızca gerçekten niş ve görece yüksek değerli çeşitler tutulur; yaygın sebzelerin filizleri ve karışımlar çıkarıldı.
  const TUT = new Set(['Shiso', 'Mizuna', 'Tatsoi', 'Amarant (kırmızı)', 'Fesleğen (Dark Opal)', 'Kadife çiçeği (Gem)']);
  const AD = { 'Fesleğen (Dark Opal)': 'Mor fesleğen', 'Kadife çiçeği (Gem)': 'Kadife çiçeği (yenilebilir)', 'Amarant (kırmızı)': 'Kırmızı amarant' };
  const N = Object.assign({}, N0, { mikro: N0.mikro.filter(m => TUT.has(m.ad)).map(m => Object.assign({}, m, { ad: AD[m.ad] || m.ad })).sort((a, b) => a.ad.localeCompare(b.ad, 'tr')) });
  const SPICE_AD = { 'Biber, Kuru': 'Kuru biber (isot, pul biber)', 'Defne Yaprağı': 'Defne yaprağı', 'Kuşdili Bitkisi (Biberiye)': 'Biberiye', 'Süpürge Otu': 'Süpürge otu', 'Zencefil, Kuru': 'Zencefil (kuru)', 'Çörek Otu Tohumu': 'Çörek otu' };
  // Nadir baharat listesinden yaygın ve büyük hacimli ürünler çıkarıldı
  const SPICE_CIKAR = new Set(['Biber, Kuru', 'Kekik', 'Defne Yaprağı', 'Süpürge Otu']);
  // Niş tarla ve bahçe ürünleri: genel bilgi (kaynaklar: uygulama klasöründe KAYNAKLAR.md)
  const URUNLER = [
    { ad: 'Safran', ust: 'NİŞ TARLA ÜRÜNÜ', etiket: 'çok yıllık', metin: "Soğanla dikilir (Ağustos–Eylül), aynı soğanlar 4–6 yıl çiçek verir. Çiçekler Ekim–Kasım'da elle toplanır; çok emek ister ama küçük alanda yüksek gelir getirir. Kurak yazları sever, su tutan ağır topraklarda soğan çürür.",
      sayilar: [['0,5–1 kg', 'kuru safran / dekar (2. yıldan sonra)'], ['4–6 yıl', 'aynı soğanlardan hasat']], kosul: 'Kurak yaz, iyi drene olan toprak', h: { birim: 'kg kuru safran', verim: 0.75, omur: 5, ilk: 2 } },
    { ad: 'Aspir', ust: 'NİŞ TARLA ÜRÜNÜ', etiket: 'kuru tarıma uygun', metin: 'Kuraklığa dayanıklı yağlı tohum. Kökleri derine indiği için yağışın az olduğu yerlerde buğday–nadas sistemine alternatif olur. Çiçek yaprakları boya ve çay olarak da satılır. Yağlı tohum desteği kapsamındadır.',
      sayilar: [['100–250 kg', 'tohum / dekar (kuru tarım)'], ['%30–40', 'tohumdaki yağ oranı']], kosul: 'Az yağışlı, kıraç tarlalar', h: { birim: 'kg tohum', verim: 175, tuik: 'Aspir Tohumu' } },
    { ad: 'Lavanta', ust: 'TIBBİ-AROMATİK', etiket: 'çok yıllık', metin: "Sulanmayan kıraç arazilerde yetişir, kireçli ve süzek toprakları sever. Çiçeğinden uçucu yağ çıkarılır; yağ, sabun, kuru çiçek ve agroturizm gelir getirir. Türkiye'de merkezi Isparta'nın Kuyucak köyü.",
      sayilar: [['150–400 kg', 'çiçek / dekar'], ['60–70 kg', 'taze çiçekten 1 kg yağ']], kosul: 'Kıraç, kireçli, suyu tutmayan toprak', h: { birim: 'kg çiçek', verim: 275, tuik: 'Lavanta', omur: 12, ilk: 2 } },
    { ad: 'Çörek otu', ust: 'NİŞ TARLA ÜRÜNÜ', etiket: 'tek yıllık', metin: "Kuraklığa dayanıklı, kışlık ya da yazlık ekilebilen baharat bitkisi. Uşak, Burdur ve Çorum'da hızla yayıldı; ithalatı ihracatından fazla olduğu için iç pazarı geniş.",
      sayilar: [['60–120 kg', 'tohum / dekar'], ['Ekim–Kasım', 'kışlık ekim (verim daha yüksek)']], kosul: 'Kuru tarım, orta–hafif toprak', h: { birim: 'kg tohum', verim: 90, tuik: 'Çörek Otu Tohumu' } },
    { ad: 'Kapari (kebere)', ust: 'NİŞ ÜRÜN', etiket: 'marjinal arazi', metin: "Kurak, taşlık ve tarıma elverişsiz alanlarda yetişir; başka ürün olmayan araziyi değerlendirir. Tomurcukları salamura edilip ihraç edilir. Doğadan sökülen bitkiyle değil, tohumdan yetiştirilen fideyle kurulmalı.",
      sayilar: [['Mayıs–Ekim', 'hasat dönemi'], ['7–14 günde', 'bir tomurcuk toplama']], kosul: 'Kurak, taşlık, eğimli alanlar', h: { birim: 'kg tomurcuk', verim: null, omur: 15, ilk: 2 } },
    { ad: 'Aronya', ust: 'NİŞ MEYVE', etiket: 'çok yıllık çalı', metin: "Çok soğuğa dayanıklı (-30°C'ye kadar) bir üzümsü meyve. Akdeniz ve Ege sahil şeridi dışında Türkiye'nin çoğu yerinde yetişebiliyor. Meyve suyu, kuru meyve ve çay olarak işleniyor; pazarı henüz küçük, satış önceden planlanmalı.",
      sayilar: [['3. yıl', 'gelirin başladığı yıl'], ['25–30 yıl', 'ürün verme süresi']], kosul: 'Soğuk kışlı iç bölgeler', h: { birim: 'kg meyve', verim: null, omur: 25, ilk: 3 } },
    { ad: 'Maviyemiş', ust: 'NİŞ MEYVE', etiket: 'asidik toprak şart', metin: 'Yüksek fiyatlı bir üzümsü meyve. Kuvvetli asidik toprak ister; toprağın uygun değilse saksıda ya da topraksız yetiştirilir. Karadeniz\'in asidik toprakları doğal olarak uygun.',
      sayilar: [['pH 4,5–5,2', 'gereken toprak asitliği'], ['çok yıllık', 'çalı formunda']], kosul: 'Asidik toprak (toprak analizine bak)', ph: [4.5, 5.5], h: { birim: 'kg meyve', verim: null, omur: 20, ilk: 3 } },
    { ad: 'Şerbetçiotu', ust: 'ENDÜSTRİ BİTKİSİ', etiket: 'sözleşmeli', metin: "Bira ve ilaç sanayisinde kullanılan kozalakları için tel sistemde yetiştirilir. Türkiye'de neredeyse yalnızca Bilecik Pazaryeri'nde üretiliyor; kurulum masraflı ve alıcı önceden bulunmalı.",
      sayilar: [['3. yıl', 'tam verime ulaşma'], ['Ağustos', 'hasat']], kosul: 'Serin, nemli; sulama ve tel sistem', h: { birim: 'kg kuru kozalak', verim: null, omur: 15, ilk: 3 } }
  ];
  // Kullanıcının toprak analizlerinde pH varsa, belirli pH isteyen ürünler için tarlaya uygunluk notu
  function phNotu(u) {
    if (!u.ph) return '';
    const ph = (ORNEK_ACIK ? ORNEK : VERI).toprakSetleri.filter(x => x.tur === 'toprak' && x.d && x.d.ph != null);
    if (!ph.length) return '<p class="hint" style="margin:6px 0 0">Tarlanın pH değerini Toprak analizleri\'ne girersen uygunluğu burada görürsün.</p>';
    return `<p class="hint" style="margin:6px 0 0">${ph.map(x => `${esc(x.ad)}: pH ${fmt(x.d.ph, 1)} ${x.d.ph >= u.ph[0] && x.d.ph <= u.ph[1] ? '· <b class="up">uygun</b>' : '· <b class="down">uygun değil</b>'}`).join('<br>')}</p>`;
  }
  const P = { tur: 0, alan: 10, kat: 4, fiyat: 900, tohum: 600, tepsiGider: 25, satis: 80, pazar: 20 };

  function hesap(m) {
    const tepsi = Math.floor(P.alan * P.kat * 0.75 / 0.125), dongu = m.gun + 1, haftaTepsi = tepsi * 7 / dongu;
    const tohumTL = m.tohum_g >= 100 ? 150 : P.tohum;
    const kapasite = haftaTepsi * m.verim_g / 1000 * (P.satis / 100);
    const kgHafta = P.pazar > 0 ? Math.min(kapasite, P.pazar) : kapasite;
    const ekTepsi = kapasite > 0 ? haftaTepsi * kgHafta / kapasite : 0;
    const gelir = kgHafta * 4.33 * P.fiyat, gider = ekTepsi * 4.33 * (m.tohum_g / 1000 * tohumTL + P.tepsiGider);
    return { tepsi, kapasite, kgHafta, gelir, gider, kar: gelir - gider };
  }

  function sonuc(el) {
    const m = N.mikro[P.tur], r = hesap(m);
    const all = N.mikro.map((x, i) => ({ x, i, r: hesap(x) })).sort((a, b) => b.r.kar - a.r.kar);
    el.querySelector('#mg-out').innerHTML = `
      <h2 style="margin-bottom:12px">${esc(m.ad)}: ayda yaklaşık <span class="${r.kar >= 0 ? 'up' : 'down'}">${TL(r.kar)}</span> brüt kâr</h2>
      <div class="stats">
        <div class="stat"><b>${fmt(r.kapasite, 1)} kg</b><span>haftalık üretim (${fmt(r.tepsi)} tepsi)</span></div>
        <div class="stat"><b>${fmt(r.kgHafta, 1)} kg</b><span>haftada satılan</span></div>
        <div class="stat"><b>${TL(r.gelir)}</b><span>aylık gelir</span></div>
        <div class="stat"><b>${TL(r.gider)}</b><span>aylık tohum ve malzeme</span></div>
      </div>
      <div class="panel" style="max-height:340px;overflow-y:auto"><table class="tbl"><thead><tr><th>Çeşit</th><th class="num">Tohum/tepsi</th><th class="num">Verim/tepsi</th><th class="num">Hasat</th><th class="num">Aylık kâr</th></tr></thead><tbody>
        ${all.map(o => `<tr class="${o.i === P.tur ? 'hl' : ''}"><td>${esc(o.x.ad)}</td><td class="num">${fmt(o.x.tohum_g, 1)} g</td><td class="num">${fmt(o.x.verim_g)} g</td><td class="num">${fmt(o.x.gun, 1)} gün</td><td class="num ${o.r.kar >= 0 ? 'up' : 'down'}">${TL(o.r.kar)}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="hint">Kira, raf ve LED kurulumu, işçilik dahil değil. Asıl sınır genelde üretim değil, haftada ne kadar satabildiğin.</p>`;
  }

  // ---- Niş ürün kâr hesabı (dekar başına) ----
  const KA = () => (ORNEK_ACIK ? ORNEK : VERI);
  let H = { urun: 0, tarla: null, girdi: {} };   // girdi: ürün adına göre kullanıcının yazdıkları
  const kaydetH = () => { try { window.krop.data.set('nisHesap', { urun: H.urun, girdi: H.girdi }); } catch (e) {} };
  function varsayilan(u) {
    const h = u.h, t = (KA().tarlalar || []).find(x => x.id === H.tarla);
    let verim = h.verim, kaynak = h.verim != null ? 'genel aralığın ortası' : null;
    if (h.tuik && t && typeof VerimMotoru !== 'undefined' && VerimMotoru) {
      const kod = VerimMotoru.ilceBul(t), m = kod != null ? VerimMotoru.tahmin(kod, h.tuik, t.sulama && t.sulama !== 'kuru') : null;
      if (m) { verim = Math.round(m.verim); kaynak = `${VerimMotoru.ilce(kod).ilce} için TÜİK verilerine göre beklenen`; }
    }
    return { alan: t ? t.dekar : 1, verim, kaynak, omur: h.omur || 1, ilk: h.ilk || 1 };
  }
  function nisHesapla(el) {
    const u = URUNLER[H.urun], v = varsayilan(u), g = H.girdi[u.ad] || {};
    const al = k => (g[k] != null ? g[k] : v[k]);
    const alan = al('alan'), verim = al('verim'), fiyat = g.fiyat, gider = g.gider, kurulus = g.kurulus || 0, omur = Math.max(1, al('omur')), ilk = Math.max(1, al('ilk'));
    const cok = !!u.h.omur;
    const out = el.querySelector('#nh-out');
    if (verim == null || fiyat == null || gider == null) {
      out.innerHTML = `<p class="hint">${verim == null ? 'Bu ürün için güvenilir bir ortalama verim bulamadım; kendi tahminini yaz. ' : ''}Satış fiyatını ve yıllık giderini yazınca dekar başına kâr hesaplanır.</p>`;
      return;
    }
    const gelir = verim * fiyat, yillikKurulus = cok ? kurulus / omur : 0;
    // Çok yıllıkta ilk yıllar ürün yok; ömür boyu ortalama yıllık kâr
    const uretimYili = cok ? Math.max(0, omur - ilk + 1) : 1;
    const ortKar = cok ? (uretimYili * (gelir - gider) - (ilk - 1) * gider - kurulus) / omur : gelir - gider;
    const yilKar = gelir - gider;
    const geriDonus = cok && yilKar > 0 ? (ilk - 1) + (kurulus + (ilk - 1) * gider) / yilKar : null;
    out.innerHTML = `
      <div class="stats">
        <div class="stat"><b>${TL(gelir)}</b><span>${cok ? 'tam verimde ' : ''}dekar başına gelir</span></div>
        <div class="stat"><b class="${yilKar >= 0 ? 'up' : 'down'}">${TL(yilKar)}</b><span>${cok ? 'tam verimde ' : ''}dekar başına yıllık kâr</span></div>
        ${cok ? `<div class="stat"><b class="${ortKar >= 0 ? 'up' : 'down'}">${TL(ortKar)}</b><span>${omur} yıllık ömür boyunca ortalama (kuruluş ve ürünsüz yıllar dahil)</span></div>` : ''}
        <div class="stat"><b class="${ortKar >= 0 ? 'up' : 'down'}">${TL(ortKar * alan)}</b><span>${fmt(alan, 1)} dekar için yıllık${cok ? ' ortalama' : ''} kâr</span></div>
      </div>
      ${cok ? `<p class="hint">${ilk > 1 ? `İlk ${ilk - 1} yıl ürün yok, yalnızca gider var. ` : ''}${geriDonus != null ? `Kuruluş masrafı yaklaşık <b>${fmt(geriDonus, 1)}. yılda</b> geri döner.` : 'Bu fiyat ve giderle kuruluş masrafı geri dönmüyor.'}</p>` : ''}
      ${u.ad === 'Lavanta' ? '<p class="hint">Lavanta genelde çiçek olarak satılır; yağ satacaksan 60–70 kg taze çiçekten 1 kg yağ çıkar, fiyatı ona göre yaz.</p>' : ''}`;
  }
  function nisHesapPanel() {
    const u = URUNLER[H.urun], v = varsayilan(u), g = H.girdi[u.ad] || {}, cok = !!u.h.omur;
    const TA = (KA().tarlalar || []).filter(x => x.tur !== 'sera');
    const kutu = (k, ad, birim, val, ph) => `<div><label>${ad}</label><div class="unit"><input data-h="${k}" inputmode="decimal" value="${val != null ? sayiYaz(val, 2) : ''}" placeholder="${ph != null ? esc(String(ph)) : '—'}"><em>${birim}</em></div></div>`;
    return `
      <div class="panel"><h2>Dekar başına kâr hesabı</h2>
        <p class="hint" style="margin-top:-4px">Niş ürünlerde fiyat ve gider bölgeye ve alıcıya göre çok değişir; kendi rakamlarını yaz.</p>
        <div class="form-grid">
          <div><label>Ürün</label><select id="nh-urun">${URUNLER.map((x, i) => `<option value="${i}"${i === H.urun ? ' selected' : ''}>${esc(x.ad)}</option>`).join('')}</select></div>
          <div><label>Tarla</label><select id="nh-tarla"><option value="">— Tarla seçme —</option>${TA.map(t => `<option value="${t.id}"${t.id === H.tarla ? ' selected' : ''}>${esc(t.ad)} · ${fmt(t.dekar, 1)} da</option>`).join('')}</select></div>
          ${kutu('alan', 'Alan', 'da', g.alan, fmt(v.alan, 1))}
          ${kutu('verim', 'Verim', esc(u.h.birim) + '/da', g.verim, v.verim != null ? sayiYaz(v.verim, 2) : 'kendi tahminin')}
          ${kutu('fiyat', 'Satış fiyatı', 'TL/kg', g.fiyat, 'yaz')}
          ${kutu('gider', 'Yıllık gider', 'TL/da', g.gider, 'yaz')}
          ${cok ? kutu('kurulus', 'Kuruluş gideri (fide, soğan, tel…)', 'TL/da', g.kurulus, '0') + kutu('omur', 'Ömür', 'yıl', g.omur, v.omur) + kutu('ilk', 'Ürün vermeye başladığı yıl', 'yıl', g.ilk, v.ilk) : ''}
        </div>
        ${v.kaynak && g.verim == null ? `<p class="hint">Verim: ${esc(v.kaynak)} (${sayiYaz(v.verim, 2)} ${esc(u.h.birim)}/da). Kutu boşsa bu kullanılır.</p>` : ''}
        <div id="nh-out" style="margin-top:8px"></div>
      </div>`;
  }

  // ---- Baharatların üretildiği iller: harita ----
  let bMap = null, bKatman = null, bSecili = null;
  function baharatHarita(el, sp) {
    if (bMap) { try { bMap.remove(); } catch (e) {} bMap = null; }
    const kutu = el.querySelector('#bh-map');
    if (typeof L === 'undefined' || !kutu) return;
    bMap = L.map(kutu, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView([39, 35.2], 5);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 10, attribution: 'Harita: Esri' }).addTo(bMap);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 10 }).addTo(bMap);
    bKatman = L.layerGroup().addTo(bMap);
    baharatCiz(el, sp);
  }
  function baharatCiz(el, sp) {
    const kayit = sp.find(([ad]) => ad === bSecili) || sp[0]; if (!kayit) return;
    const [ad, o] = kayit, iller = o.iller.filter(([, t]) => t > 0), mx = iller.length ? iller[0][1] : 1;
    if (bKatman) {
      bKatman.clearLayers();
      for (const [il, t] of iller) {
        const k = (window.ILLER || []).find(x => x.ad === il); if (!k) continue;
        L.circleMarker([k.lat, k.lon], { radius: 6 + 22 * Math.sqrt(t / mx), color: '#2f7d32', weight: 2, fillColor: '#4caf50', fillOpacity: 0.55 })
          .bindTooltip(`<b>${esc(il)}</b><br>${fmt(t, t < 10 ? 1 : 0)} ton/yıl · Türkiye'nin %${fmt(t / o.toplam_ton * 100)}'i`, { direction: 'top' }).addTo(bKatman);
      }
    }
    const pay = iller.slice(0, 3).reduce((a, [, t]) => a + t, 0) / o.toplam_ton * 100;
    el.querySelector('#bh-ozet').innerHTML = `<p style="margin:0 0 8px"><b>${esc(SPICE_AD[ad] || ad)}</b> en çok ${iller.slice(0, 3).map(([il]) => `<b>${esc(il)}</b>`).join(', ')} illerinde üretiliyor; bu üç il Türkiye üretiminin yaklaşık %${fmt(pay)}'ini karşılıyor.</p>
      <ol style="margin:0;padding-left:20px;font-size:.86rem">${iller.slice(0, 8).map(([il, t]) => `<li>${esc(il)} <span class="faint">· %${fmt(t / o.toplam_ton * 100)}</span></li>`).join('')}</ol>
      ${ad === 'Safran' ? '<p class="hint">Safran TÜİK\'e yalnızca 2025\'te girdi; Safranbolu\'daki üretim çok küçük olduğu için kayıtlarda görünmüyor olabilir.</p>' : ''}`;
    el.querySelectorAll('[data-bh]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.bh === ad)));
  }

  PAGES.nis = function (el) {
    const num = (k, ad, birim, step) => `<div><label>${ad}</label><div class="unit"><input data-p="${k}" inputmode="decimal" value="${P[k]}"><em>${birim}</em></div></div>`;
    const sp = Object.entries(N.spice_prod).filter(([ad]) => !SPICE_CIKAR.has(ad)).sort((a, b) => b[1].toplam_ton - a[1].toplam_ton);
    el.innerHTML = head('Niş ürünler', 'Küçük alanda ya da zor koşullarda yüksek gelir getirebilecek ürünler.', '', false) + `
      <div class="nis-kartlar">
        ${URUNLER.map((u, i) => `
        <div class="rec${i === 0 ? ' first' : ''}">
          <div class="rec-top"><span class="rec-rank">${esc(u.ust)}</span><span class="tag">${esc(u.etiket)}</span></div>
          <h3>${esc(u.ad)}</h3>
          <p>${esc(u.metin)}</p>
          <div class="rec-nums">${u.sayilar.map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>
          <p class="hint" style="margin:8px 0 0"><b>Uygun yer:</b> ${esc(u.kosul)}</p>${phNotu(u)}
        </div>`).join('')}
      </div>
      <p class="hint" style="margin:10px 0 18px">Sayılar araştırma enstitüleri, il müdürlükleri ve bilimsel çalışmalardan alınmış genel aralıklardır. Niş ürünlerde asıl risk satış: ekmeden önce alıcıyı ya da sözleşmeli üretimi araştır.</p>
      <div id="nh-panel">${nisHesapPanel()}</div>
      <div class="grid-side" style="margin-top:16px">
        <div class="panel"><h2>Mikro filiz hesaplayıcı</h2>
          <p class="hint" style="margin-top:-4px">Yalnızca restoranlara ve özel alıcılara satılabilen, yaygın olmayan çeşitler.</p>
          <label>Çeşit</label><select data-p="tur">${N.mikro.map((m, i) => `<option value="${i}"${i === P.tur ? ' selected' : ''}>${esc(m.ad)}</option>`).join('')}</select>
          <div class="form-grid">
            ${num('alan', 'Raf alanı', 'm²')}${num('kat', 'Raf katı', 'kat')}
            ${num('fiyat', 'Satış fiyatı', 'TL/kg')}${num('tohum', 'Tohum fiyatı', 'TL/kg')}
            ${num('tepsiGider', 'Tepsi başı gider', 'TL')}${num('satis', 'Satılabilen', '%')}
          </div>
          ${num('pazar', 'Haftada satabileceğim en fazla', 'kg')}
        </div>
        <div id="mg-out"></div>
      </div>
      <div style="margin-top:6px">
        <div class="panel"><h2>Nadir baharatlar nerede üretiliyor?</h2><div class="sub">TÜİK, 2021–2025 yıllık ortalama üretime göre iller. Daire büyüdükçe üretim artar; üzerine gelince miktarı görürsün.</div>
          <div class="seg small" style="flex-wrap:wrap;margin:6px 0 12px">${sp.map(([ad]) => `<button type="button" data-bh="${esc(ad)}">${esc(SPICE_AD[ad] || ad)}</button>`).join('')}</div>
          <div style="display:grid;grid-template-columns:minmax(0,2fr) minmax(220px,1fr);gap:16px"><div id="bh-map" style="height:400px;border-radius:12px;overflow:hidden"></div><div id="bh-ozet"></div></div>
        </div>      </div>`;
    sonuc(el);
    if (!bSecili) bSecili = sp[0] && sp[0][0];
    baharatHarita(el, sp);
    const panelYenile = () => { el.querySelector('#nh-panel').innerHTML = nisHesapPanel(); nisHesapla(el); };
    if (!H.yuklendi) {
      H.yuklendi = true;
      Promise.resolve(window.krop.data.get('nisHesap')).then(k => { if (k && typeof k === 'object') { H.urun = Math.min(URUNLER.length - 1, +k.urun || 0); H.girdi = k.girdi && typeof k.girdi === 'object' ? k.girdi : {}; } if (el.isConnected) panelYenile(); }).catch(() => {});
    }
    if (H.tarla == null) { const t = (KA().tarlalar || []).find(x => x.tur !== 'sera'); H.tarla = t ? t.id : null; }
    panelYenile();
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-bh]'); if (b) { bSecili = b.dataset.bh; baharatCiz(el, sp); }
    });
    el.addEventListener('change', e => {
      if (e.target.id === 'nh-urun') { H.urun = +e.target.value; kaydetH(); panelYenile(); }
      if (e.target.id === 'nh-tarla') { H.tarla = e.target.value ? +e.target.value : null; panelYenile(); }
      if (e.target.dataset.h) {
        const u = URUNLER[H.urun], v = sayiOku(e.target.value);
        if (Number.isNaN(v) || (v != null && v < 0)) { toast('Geçerli bir sayı yaz.', 'err'); return; }
        const g = H.girdi[u.ad] = H.girdi[u.ad] || {};
        if (v == null) delete g[e.target.dataset.h]; else g[e.target.dataset.h] = v;
        kaydetH(); panelYenile();
      }
    });
    el.addEventListener('input', e => {
      const k = e.target.dataset.p; if (!k || e.target.dataset.h) return;
      P[k] = Math.max(0, parseFloat(String(e.target.value).replace(',', '.')) || 0);
      if (k === 'kat') P.kat = Math.min(8, Math.max(1, P.kat));
      if (k === 'satis') P.satis = Math.min(100, Math.max(10, P.satis));
      sonuc(el);
    });
  };
})();
