/* Ekin önerileri: tarla seç → önerilen ürünler, verim, kâr, kısa neden; fiyatlar. Önizleme. */
'use strict';
(function () {
  let gorunum = 'kar', yerId = 1;
  const yerSecici = t => `<div style="min-width:240px;flex:1"><label>Tarla ya da sera</label><select id="o-yer">
    <optgroup label="Tarlalar">${ORNEK.tarlalar.filter(x => x.tur !== 'sera').map(x => `<option value="${x.id}"${x.id === t.id ? ' selected' : ''}>${esc(x.ad)} · ${fmt(x.dekar)} da</option>`).join('')}</optgroup>
    <optgroup label="Seralar">${ORNEK.tarlalar.filter(x => x.tur === 'sera').map(x => `<option value="${x.id}"${x.id === t.id ? ' selected' : ''}>${esc(x.ad)} · ${fmt(x.dekar * 1000)} m²</option>`).join('')}</optgroup>
  </select></div>`;
  const analizSecici = t => `<div style="min-width:240px;flex:1"><label>Analiz</label><select>${ORNEK.toprakSetleri.map(x => `<option${x.id === t.toprakSet ? ' selected' : ''}>${esc(ANALIZ_TUR[x.tur])} · ${esc(x.ad)}</option>`).join('')}<option>— Analiz kullanma (il ortalaması) —</option></select></div>`;

  // Sera için öneriler: dönem seçimi, ısıtma maliyeti kâr hesabına girer
  function seraSayfa(el, t) {
    const S = ORNEK.seraOnerileri, kr = r => r.verim * r.fiyat - r.maliyet - r.isitma;
    const hepsi = S.top.concat(S.digerleri).sort((a, b) => kr(b) - kr(a)), ilk3 = hepsi.slice(0, 3);
    el.innerHTML = head('Ekin önerileri', 'Serada amaç en yüksek kâr; ısıtma gideri hesaba katılır.') + `
      <div class="panel" style="display:flex;gap:18px;align-items:flex-end;flex-wrap:wrap">
        ${yerSecici(t)}${analizSecici(t)}
        <div style="min-width:260px;flex:1"><label>Üretim dönemi</label><select>${SERA.donem.map(([id, ad]) => `<option${id === t.sera.donem ? ' selected' : ''}>${esc(ad)}</option>`).join('')}</select></div>
      </div>
      <div class="alert info" style="margin-bottom:12px"><div class="a-ico">${icon('w_kar')}</div><div><b>Isıtma: ${esc(seraAd('isitma', t.sera.isitma))}${t.sera.perde ? ' · enerji perdesi var' : ''}</b><p>${esc(S.isitmaNot)}</p></div></div>
      <div class="recs">${ilk3.map((r, i) => `<div class="rec ${i === 0 ? 'first' : ''}">
        <div class="rec-top"><span class="rec-rank">${i + 1}. ÖNERİ</span>${i === 0 ? '<span class="badge ok">En kârlı</span>' : ''}</div>
        <h3>${esc(r.urun)}</h3>
        <div class="rec-nums">
          <div><b>${fmt(r.verim)}</b><span>kg/da beklenen verim</span></div>
          <div><b class="${kr(r) >= 0 ? 'up' : 'down'}">${TL(kr(r))}</b><span>dekar başına kâr</span></div>
          <div><b>${TL(r.maliyet)}</b><span>üretim gideri / da</span></div>
          <div><b>${TL(r.isitma)}</b><span>ısıtma gideri / da</span></div>
        </div>
        <button class="btn ${i === 0 ? '' : 'ghost'}" type="button" data-soon>Bu ürünü dikiyorum</button>
      </div>`).join('')}</div>
      <div class="panel" style="margin-top:16px">
        <h2>Tüm sera ürünleri</h2><div class="sub">${esc(t.ad)} · ${fmt(t.dekar * 1000)} m² için, dekar başına kâra göre sıralı</div>
        <table class="tbl"><thead><tr><th>Ürün</th><th class="num">Verim</th><th class="num">Fiyat</th><th class="num">Gider</th><th class="num">Isıtma</th><th class="num">Kâr/da</th><th class="num">Sera toplam</th></tr></thead><tbody>
        ${hepsi.map(r => `<tr><td>${esc(r.urun)}${r.not ? `<div class="faint" style="font-size:.78rem">${esc(r.not)}</div>` : ''}</td><td class="num">${fmt(r.verim)}</td><td class="num">${fmt(r.fiyat, 2)} TL</td>
          <td class="num">${TL(r.maliyet)}</td><td class="num">${TL(r.isitma)}</td><td class="num ${kr(r) >= 0 ? 'up' : 'down'}">${TL(kr(r))}</td><td class="num">${TL(kr(r) * t.dekar)}</td></tr>`).join('')}
        </tbody></table>
        <p class="hint">Serada fiyat, hasadın hangi aya denk geldiğine çok bağlı. Fiyatlar hal fiyatlarından gelecek; kendi fiyatını yazabileceksin.</p>
      </div>`;
  }
  const kar = r => r.verim * r.fiyat - r.maliyet;

  function recCard(r, i) {
    return `<div class="rec ${i === 0 ? 'first' : ''}">
      <div class="rec-top"><span class="rec-rank">${i + 1}. ÖNERİ</span>${i === 0 ? '<span class="badge ok">En kârlı</span>' : ''}</div>
      <h3>${esc(r.urun)}</h3>
      <div class="rec-nums">
        <div><b>${fmt(r.verim)}</b><span>kg/da beklenen verim</span></div>
        <div><b class="${kar(r) >= 0 ? 'up' : 'down'}">${TL(kar(r))}</b><span>dekar başına kâr</span></div>
        <div><b>${fmt(r.fiyat, 2)} TL</b><span>kg fiyatı</span></div>
        <div><b>${TL(r.maliyet)}</b><span>dekar başına maliyet</span></div>
      </div>
      <button class="btn ${i === 0 ? '' : 'ghost'}" type="button" data-soon>Bu ürünü ekiyorum</button>
    </div>`;
  }

  // ================= Gerçek öneriler (verim modeli + tarla kuralları) =================
  const RE = {
    bakla: /Nohut|Mercimek|Fasulye|Soya|Yonca/,
    tahil: /Buğday|Arpa|Yulaf|Çavdar|Triticale|^Mısır|Çeltik/,
    cok: /Yonca|Lavanta/,
    sulu: /Çeltik|Pamuk|Şeker Pancarı|Soya|^Mısır|Patates|Soğan|Domates|Biber|Karpuz|Kavun|Patlıcan|Hıyar|Kabak|Lahana|Marul|Ispanak|Havuç|Çilek|Fasulye, Taze|Sarımsak|Yonca/
  };
  const YONTEM_K = { salma: 0.95, yagmurlama: 1.0, pivot: 1.0, damla: 1.08, toprakalti: 1.10 };
  // Sulama yöntemi etkisi; ürün grubuna göre (sebzede damlanın getirisi tarla ürününden fazladır)
  const SEBZE_GIBI = /Patates|Soğan|Sarımsak|Domates|Biber|Patlıcan|Hıyar|Kabak|Fasulye, Taze|Karpuz|Kavun|Lahana|Marul|Ispanak|Havuç|Çilek/;
  const YAPRAK_HASTALIK = /Domates|Biber|Patlıcan|Hıyar|Kavun|Karpuz|Çilek|Kabak/;
  function yontem(u, s) {
    const k = u.tuik, sebze = SEBZE_GIBI.test(k);
    if (s === 'kuru' || !s) return [1, ''];
    if (/Çeltik/.test(k)) return s === 'salma' ? [1, ''] : [0.3, 'Çeltik göllendirme (salma) ister.'];
    if (/Nohut|Mercimek/.test(k) && s === 'salma') return [0.6, 'Salma sulamada kök çürüklüğü riski artar.'];
    if (/Buğday|Arpa|Yulaf|Çavdar|Triticale/.test(k) && /damla|toprakalti/.test(s)) return [0.85, 'Sık ekilen üründe damla hattı genelde ekonomik değil.'];
    if (s === 'damla') return sebze ? [1.12, 'Damla sulama suyu ve gübreyi köke verir; sebzede verimi belirgin artırır.'] : [1.05, 'Damla sulama suyu ve gübreyi köke verir.'];
    if (s === 'toprakalti') return sebze ? [1.14, 'Toprak altı damla buharlaşmayı da azaltır; sebzede verimi artırır.'] : [1.07, 'Toprak altı damla suyu doğrudan köke verir.'];
    if (s === 'salma') return sebze ? [0.9, 'Salma sulamada su eşit dağılmaz, kök boğulabilir; sebzede verim düşer.'] : [0.96, 'Salma sulamada su kaybı ve eşitsiz dağılım olur.'];
    if (s === 'yagmurlama' || s === 'pivot') {
      if (YAPRAK_HASTALIK.test(k)) return [0.94, 'Yağmurlamada yapraklar ıslanır; mantar hastalığı riski artar.'];
      if (s === 'pivot' && sebze) return [0.97, 'Pivot geniş tarla ürünleri için uygundur; sebzede su dağılımı daha az hassastır.'];
      return [1, ''];
    }
    return [1, ''];
  }
  function nobet(u, once) {
    if (!once) return [1, ''];
    if (once === 'nadas') return [1.05, 'Tarla nadasta dinlenmiş.'];
    const k = u.tuik, o = once.tuik;
    if (o === k) {
      if (RE.cok.test(k)) return [1, ''];
      const sert = [[/Ayçiçeği/, 0.35, 'canavar otu ve hastalık birikir'], [/Şeker Pancarı/, 0.3, 'nematod çoğalır'], [/Patates|Domates|Biber|Patlıcan/, 0.45, 'toprak kaynaklı hastalıklar birikir'],
        [/Nohut|Mercimek|Fasulye/, 0.5, 'kök hastalıkları birikir'], [/Soğan|Sarımsak/, 0.45, 'soğan sineği ve hastalıklar birikir'], [/Kanola/, 0.45, 'sap ve kök hastalıkları birikir']].find(s => s[0].test(k));
      return [sert ? sert[1] : 0.8, `Geçen sezon da ${once.ad.toLocaleLowerCase('tr')} ekildi; ${sert ? sert[2] : 'hastalık ve zararlı riski artar'}.`];
    }
    if (RE.bakla.test(o) && RE.tahil.test(k)) return [1.1, 'Önceki baklagilin bıraktığı azottan yararlanır.'];
    if (RE.tahil.test(o) && RE.bakla.test(k)) return [1.05, 'Tahıldan sonra baklagil iyi bir ekim nöbetidir.'];
    if (RE.tahil.test(o) && RE.tahil.test(k)) return [0.92, 'Tahıl üstüne tahıl hastalık riskini artırır.'];
    return [1, ''];
  }
  // Kullanıcının toprak analizi: modele girmez, kurallarla değerlendirilir
  // Eşikler: Türkiye toprak analiz raporlarında kullanılan sınıflar (Olsen P, NH4OAc K, DTPA mikro elementler)
  const YUMRU_KOK = /Patates|Soğan|Sarımsak|Havuç|Şeker Pancarı/;
  const K_SEVER = /Patates|Şeker Pancarı|Domates|Biber|Patlıcan|Karpuz|Kavun|Çilek|Pamuk|Hıyar|Lahana/;
  const FE_HASSAS = /Soya|Fasulye|Nohut|Çilek|Mercimek/;
  // Değer arttıkça etki yumuşak değişir (eşik basamakları yerine): noktalar arasında doğrusal
  function egri(v, N) {
    if (v <= N[0][0]) return N[0][1];
    for (let i = 1; i < N.length; i++) if (v <= N[i][0]) { const [x0, y0] = N[i - 1], [x1, y1] = N[i]; return y0 + (y1 - y0) * (v - x0) / (x1 - x0); }
    return N[N.length - 1][1];
  }
  function analizK(u, d, sulu) {
    let k = 1; const not = [];
    if (!d) return [k, not];
    const has = x => d[x] != null && Number.isFinite(+d[x]), key = u.tuik, sebze = SEBZE_GIBI.test(key), bakla = RE.bakla.test(key);
    const uygula = (f, azNot, cokNot) => { if (Math.abs(f - 1) < 0.01) return; k *= f; not.push(f < 1 ? azNot : cokNot); };
    if (has('ph')) {
      const asitHassas = /Yonca|Şeker Pancarı|Arpa|Nohut|Mercimek|Buğday|Aspir|Lavanta|Lahana|Ispanak/.test(key);
      const bazHassas = /Patates|Çilek|Soya|Fasulye|Ispanak|Çeltik/.test(key), bazDayanikli = /Arpa|Şeker Pancarı|Pamuk|Yonca|Aspir/.test(key);
      const f = d.ph < 7 ? egri(d.ph, asitHassas ? [[5, 0.75], [6, 0.9], [6.5, 1]] : [[4.5, 0.8], [5.5, 0.92], [6, 1]])
        : egri(d.ph, bazHassas ? [[7.5, 1], [8.2, 0.92], [8.8, 0.82]] : bazDayanikli ? [[8.5, 1], [9.2, 0.92]] : [[8.2, 1], [9, 0.88]]);
      uygula(f, `pH ${fmt(d.ph, 1)}: ${d.ph < 7 ? 'bu ürün için asidik, kireçleme gerekebilir' : 'bu ürün için bazik, besin alımı zorlaşır'}.`, '');
    }
    if (has('ec')) {
      const hassas = /Fasulye|Mısır|Patates|Soğan|Nohut|Mercimek|Biber|Soya|Kavun|Karpuz|Çilek|Havuç|Marul/.test(key), dayanikli = /Arpa|Şeker Pancarı|Pamuk|Aspir|Çavdar/.test(key);
      uygula(egri(d.ec, hassas ? [[1, 1], [2, 0.9], [4, 0.7], [6, 0.5]] : dayanikli ? [[4, 1], [8, 0.85]] : [[2, 1], [4, 0.88], [8, 0.6]]),
        `Tuzluluk EC ${fmt(d.ec, 1)}: bu ürün tuza ${hassas ? 'hassas' : dayanikli ? 'dayanıklı ama bu seviye fazla' : 'orta dayanıklı'}.`, '');
    }
    if (has('om')) uygula(egri(d.om, sebze ? [[0.5, 0.88], [1, 0.92], [2, 0.98], [3, 1.02], [4, 1.03]] : [[0.5, 0.92], [1, 0.95], [2, 1], [3, 1.02]]),
      `Organik madde %${fmt(d.om, 1)}: düşük, ahır gübresi önerilir.`, `Organik madde %${fmt(d.om, 1)}: iyi.`);
    if (has('n') && !bakla) uygula(egri(d.n, [[0.03, 0.9], [0.05, 0.93], [0.09, 0.98], [0.15, 1], [0.2, 1.02]]),
      `Azot %${fmt(d.n, 2)}: düşük, azotlu gübreyi artır.`, `Azot %${fmt(d.n, 2)}: iyi.`);
    if (has('p')) uygula(egri(d.p, bakla || sebze ? [[2, 0.85], [5, 0.92], [8, 0.97], [15, 1], [25, 1.02]] : [[2, 0.9], [5, 0.95], [8, 0.98], [15, 1], [25, 1.01]]),
      `Fosfor ${fmt(d.p, 1)} ppm: düşük, fosforlu gübre önemli.`, `Fosfor ${fmt(d.p, 1)} ppm: iyi.`);
    if (has('k')) uygula(egri(d.k, K_SEVER.test(key) ? [[60, 0.8], [100, 0.86], [200, 0.95], [300, 1], [400, 1.02]] : [[60, 0.92], [100, 0.96], [150, 1]]),
      `Potasyum ${fmt(d.k)} ppm: ${K_SEVER.test(key) ? 'bu ürün potasyumu çok sever, ' : ''}potasyumlu gübre gerekir.`, `Potasyum ${fmt(d.k)} ppm: iyi.`);
    if (has('kirec')) {
      const N = FE_HASSAS.test(key) ? [[10, 1], [15, 0.96], [25, 0.9], [35, 0.84]] : /Patates|Havuç|Çilek|Mısır/.test(key) ? [[15, 1], [25, 0.94], [35, 0.88]] : null;
      if (N) uygula(egri(d.kirec, N), `Kireç %${fmt(d.kirec, 1)}: demir ve çinko alımı zorlaşır, yapraklarda sararma riski.`, '');
    }
    if (has('fe') && FE_HASSAS.test(key)) uygula(egri(d.fe, [[2, 0.88], [4.5, 1]]), `Demir ${fmt(d.fe, 1)} ppm: düşük, yapraklarda sararma riski.`, '');
    if (has('zn') && /Buğday|Mısır|Çeltik|Fasulye|Nohut/.test(key)) uygula(egri(d.zn, [[0.3, 0.9], [0.7, 1]]), `Çinko ${fmt(d.zn, 1)} ppm: düşük, çinkolu gübre gerekir.`, '');
    if (has('b') && /Şeker Pancarı|Ayçiçeği|Yonca|Kanola|Lahana/.test(key)) uygula(egri(d.b, [[0.2, 0.9], [0.5, 1]]), `Bor ${fmt(d.b, 1)} ppm: düşük, bor gübresi gerekir.`, '');
    if (has('b') && /Buğday|Arpa|Fasulye|Nohut|Mercimek/.test(key)) uygula(egri(d.b, [[3, 1], [5, 0.85]]), `Bor ${fmt(d.b, 1)} ppm: fazla, bu ürün bor fazlasına hassas.`, '');
    if (has('kil')) {
      const N = /Çeltik/.test(key) ? [[30, 0.95], [45, 1.05]] : YUMRU_KOK.test(key) ? [[35, 1], [45, 0.9], [60, 0.78]] : /Karpuz|Kavun|Çilek|Nohut|Mercimek/.test(key) ? [[40, 1], [55, 0.88]] : null;
      if (N) uygula(egri(d.kil, N), `Kil %${fmt(d.kil)}: ağır toprak, bu ürünün kök gelişimi zorlanır.`, `Kil %${fmt(d.kil)}: suyu tutar, bu ürün için uygun.`);
    }
    if (has('kum')) {
      const kumSever = /Karpuz|Havuç|Patates|Kavun|Sarımsak/.test(key);
      const N = /Çeltik/.test(key) ? [[50, 1], [70, 0.6]] : kumSever ? [[40, 1], [65, 1.04]] : !sulu && !/Çavdar/.test(key) ? [[55, 1], [70, 0.88], [85, 0.75]] : null;
      if (N) uygula(egri(d.kum, N), `Kum %${fmt(d.kum)}: toprak suyu tutmaz, verim düşer.`, `Kum %${fmt(d.kum)}: bu ürünün kök ve yumru gelişimine uygun.`);
    }
    // Eksikliklerin çoğu gübreyle giderilir; toplam etki sınırlı tutulur
    return [Math.min(1.12, Math.max(0.55, k)), not];
  }
  // Bu tarlanın defterdeki gerçek hasatları: tahminle oranı, az kayıtta temkinli
  function tarlaK(t, u, kod, sulu) {
    const ss = (K().gecmis || []).filter(s => s.tarla === t.id && s.verim > 0 && (urunBul(s.urun) || {}).tuik === u.tuik);
    if (!ss.length) return [1, ''];
    // o sezonun sulama yöntemi etkisi de hesaba katılır; yoksa aynı etki iki kez sayılır
    const logs = ss.map(s => { const m = VerimMotoru.tahmin(kod, u.tuik, s.sulama ? s.sulama !== 'kuru' : sulu); return m ? Math.log(s.verim / (m.verim * yontem(u, s.sulama)[0])) : 0; });
    const n = logs.length, k = Math.exp(logs.reduce((a, b) => a + b, 0) / n * n / (n + 2));
    return [k, `Bu tarlanın ${n} sezonluk kendi hasat kaydına göre düzeltildi.`];
  }
  const onceki = t => {
    const s = (K().gecmis || []).filter(x => x.tarla === t.id && x.urun).sort((a, b) => b.yil - a.yil)[0];
    if (!s) return null;
    return /nadas/i.test(s.urun) ? 'nadas' : urunBul(s.urun);
  };
  const fiyatK = u => (ORNEK_ACIK ? null : (VERI.fiyatlar || []).find(f => f.urun === u.ad)) || {};
  // İnternet fiyatları: günde bir kez yenilenir, hesap başına saklanır
  let INF = null, infYukleniyor = false;
  const infFiyat = u => (INF && INF.fiyatlar && INF.fiyatlar[u.ad]) || null;
  async function infYenile(il, zorla, sonra) {
    if (infYukleniyor) return;
    if (!INF) { const k = await window.krop.data.get('internetFiyat'); INF = k && typeof k === 'object' ? k : { fiyatlar: {} }; }
    const eski = !INF.zaman || Date.now() - new Date(INF.zaman).getTime() > 864e5;
    if (!zorla && !eski) { sonra && sonra(false); return; }
    infYukleniyor = true;
    try {
      const r = await window.krop.fiyat.internet(il || '');
      if (r && r.ok) { INF = { fiyatlar: r.fiyatlar, zaman: r.zaman }; await window.krop.data.set('internetFiyat', INF); }
      else if (zorla) toast((r && r.error) || 'Fiyatlar alınamadı.', 'err');
    } catch (e) { if (zorla) toast('Fiyatlar alınamadı.', 'err'); }
    infYukleniyor = false;
    sonra && sonra(true);
  }
  const yuzde = k => `%${fmt(Math.abs(k - 1) * 100)} ${k < 1 ? 'az' : 'fazla'}`;
  // Örnek veriler açıkken öneriler örnek çiftliğin tarlaları ve analizleriyle aynı hesapla çalışır
  const K = () => (ORNEK_ACIK ? ORNEK : VERI);
  let gSecim = { tarla: null, yuklu: null, ornek: null, analiz: undefined, sulama: null, mod: 'kar' };

  function hesap(t, kod, ayar) {
    const sulu = ayar.sulama && ayar.sulama !== 'kuru';
    const set = (K().toprakSetleri || []).find(x => x.id === ayar.analiz);
    const once = onceki(t);
    return URUNLER.filter(u => ayar.mod === 'yem' ? u.grup === 'yem' : u.grup !== 'yem').map(u => {
      const m = VerimMotoru.tahmin(kod, u.tuik, sulu);
      if (!m) return null;
      const uygunDegil = !sulu && !m.ayrimli && RE.sulu.test(u.tuik) || (!sulu && /Çeltik|Pamuk/.test(u.tuik));
      const pA = analizK(u, set && set.d, sulu), pS = yontem(u, ayar.sulama);
      const parca = [tarlaK(t, u, kod, sulu), pS, nobet(u, once), pA];
      const k = parca.reduce((a, p) => a * p[0], 1);
      const notlar = parca.flatMap(p => (Array.isArray(p[1]) ? p[1] : [p[1]])).filter(Boolean);
      const F = fiyatK(u), I = infFiyat(u), verim = m.verim * k;
      const fiyat = F.fiyat != null ? F.fiyat : I ? I.fiyat : null;
      const kar = fiyat != null && F.maliyet != null ? verim * fiyat - F.maliyet : null;
      const ort = Math.exp(VERIM_MODELI.medyan[VerimMotoru.usKod[`${u.tuik}|${m.ayrimli ? (sulu ? 'sulu' : 'kuru') : 'toplam'}`]]);
      return { u, m, k, kA: pA[0], kS: pS[0], verim, alt: m.alt * k, ust: m.ust * k, notlar, F, I, fiyat, kar, goreli: verim / ort, uygunDegil };
    }).filter(Boolean);
  }

  const guvenRozet = g => `<span class="badge ${g === 'yüksek' ? 'ok' : g === 'orta' ? 'high' : 'low'}" title="Tahminin güvenilirliği">Güven: ${g}</span>`;
  function gercekKart(r, i, karMod) {
    return `<div class="rec ${i === 0 ? 'first' : ''}">
      <div class="rec-top"><span class="rec-rank">${i + 1}. ÖNERİ</span>${guvenRozet(r.m.guven)}</div>
      <h3>${esc(r.u.ad)}</h3>${r.u.oynak ? '<p class="hint" style="margin:-4px 0 8px">Fiyatı yıldan yıla çok değişir.</p>' : ''}
      <div class="rec-nums">
        <div><b>${fmt(r.verim)}</b><span>kg/da beklenen verim</span></div>
        <div><b>${fmt(r.alt)}–${fmt(r.ust)}</b><span>olası aralık (kg/da)</span></div>
        ${karMod && r.kar != null ? `<div><b class="${r.kar >= 0 ? 'up' : 'down'}">${TL(r.kar)}</b><span>dekar başına kâr${r.F.fiyat == null ? ' (internet fiyatıyla)' : ''}</span></div>`
          : `<div><b>${r.goreli >= 1 ? '+' : '−'}%${fmt(Math.abs(r.goreli - 1) * 100)}</b><span>Türkiye ortalamasına göre</span></div>`}
      </div>
      ${Math.abs(r.k - 1) >= 0.03 || r.notlar.length ? `<p class="hint" style="margin:6px 0 0">${Math.abs(r.k - 1) >= 0.03 ? `İlçe beklentisinden ${yuzde(r.k)}. ` : ''}${esc(r.notlar.slice(0, 2).join(' '))}</p>` : ''}
      ${r.m.ekiliyor ? '' : '<p class="hint" style="margin:6px 0 0">Bu ilçede bu ürün yaygın ekilmiyor; tahmin yalnızca iklim ve topraktan.</p>'}
      <button class="btn ${i === 0 ? '' : 'ghost'}" type="button" data-ekiyorum="${esc(r.u.ad)}">Bu ürünü ekiyorum</button>
    </div>`;
  }

  function gercekSayfa(el) {
    const TA = (K().tarlalar || []).filter(x => x.tur !== 'sera');
    const ust = head('Ekin önerileri', 'Tarlanın ilçesine, sulamasına, ekim nöbetine ve toprak analizine göre.');
    if (!TA.length) {
      el.innerHTML = ust + bosDurum('oneri', 'Öneri için önce bir tarla ekle', 'Öneriler tarlanın ilçesine, sulama yöntemine ve toprak analizine göre hesaplanır. Seralar için öneriler daha sonra gelecek.',
        `<button class="btn" type="button" data-go="tarlalar">Tarla ve seralarım'a git</button>`);
      return;
    }
    if (!VerimMotoru) { el.innerHTML = ust + bosDurum('oneri', 'Verim modeli yüklenemedi', 'Model dosyası bulunamadı. Programı yeniden kurmayı dene.', ''); return; }
    const t = (gSecim.ornek === ORNEK_ACIK && TA.find(x => x.id === gSecim.tarla)) || TA[0];
    if (gSecim.yuklu !== t.id || gSecim.ornek !== ORNEK_ACIK) gSecim = { tarla: t.id, yuklu: t.id, ornek: ORNEK_ACIK, analiz: t.toprakSet || ((K().toprakSetleri || []).find(a => a.tarla === t.id && a.tur === 'toprak') || {}).id || null, sulama: t.sulama || 'kuru', mod: gSecim.mod };
    const kod = VerimMotoru.ilceBul(t);
    if (kod == null) {
      el.innerHTML = ust + bosDurum('oneri', 'Tarlanın konumu eksik', 'Öneri için tarlanın ilini ve ilçesini yaz ya da sınırını haritada çiz.', `<button class="btn" type="button" data-go="tarlalar">Tarlayı düzenle</button>`);
      return;
    }
    const I = VerimMotoru.ilce(kod);
    const analizler = (K().toprakSetleri || []).filter(a => a.tur === 'toprak');
    const once = onceki(t);
    el.innerHTML = ust + `
      <div class="panel" style="display:flex;gap:18px;align-items:flex-end;flex-wrap:wrap">
        <div style="min-width:220px;flex:1"><label>Tarla</label><select id="og-tarla">${TA.map(x => `<option value="${x.id}"${x.id === t.id ? ' selected' : ''}>${esc(x.ad)} · ${fmt(x.dekar, 1)} da</option>`).join('')}</select>
          <div class="faint" style="font-size:.76rem;margin-top:4px">${esc(I.ilce)}, ${esc(I.il)} için hesaplanıyor</div></div>
        <div style="min-width:220px;flex:1"><label>Toprak analizi</label><select id="og-analiz"><option value="">— Analiz kullanma —</option>${analizler.map(a => `<option value="${a.id}"${a.id === gSecim.analiz ? ' selected' : ''}>${esc(a.ad)}</option>`).join('')}</select></div>
        <div style="min-width:200px"><label>Sulama</label><select id="og-sulama">${SULAMA.map(s => `<option value="${s.id}"${s.id === gSecim.sulama ? ' selected' : ''}>${esc(s.ad)}</option>`).join('')}</select></div>
        <div><label>Ürün grubu</label><div class="seg small" id="og-mod">
          <button type="button" data-m="kar" aria-pressed="${gSecim.mod === 'kar'}">Satış için</button>
          <button type="button" data-m="yem" aria-pressed="${gSecim.mod === 'yem'}">Hayvan yemi</button></div></div>
      </div>
      <p class="hint" style="margin:-4px 0 12px">${once ? `Önceki ürün (defterden): <b>${once === 'nadas' ? 'nadas' : esc(once.ad)}</b>. ` : 'Bu tarla için defterde önceki sezon yok; ekim nöbeti hesaba katılmadı. '}Kendi fiyat ve giderlerini aşağıdaki tabloya yazarsan sıralama kâra göre yapılır.</p>
      <div id="og-body"></div>`;
    const body = el.querySelector('#og-body');
    const ciz = () => {
      const R = hesap(t, kod, gSecim), uygun = R.filter(r => !r.uygunDegil), disi = R.filter(r => r.uygunDegil);
      const fiyatli = uygun.filter(r => r.kar != null);
      const karMod = gSecim.mod === 'kar' && fiyatli.length >= 3;
      const sira = karMod ? (a, b) => (b.kar ?? -1e12) - (a.kar ?? -1e12) || b.goreli - a.goreli
        : gSecim.mod === 'yem' ? (a, b) => b.verim - a.verim : (a, b) => b.goreli - a.goreli;
      uygun.sort(sira);
      const altBaslik = karMod ? 'Giderini girdiğin ürünler dekar başına kâra göre sıralı'
        : gSecim.mod === 'yem' ? 'Hayvan yemi için amaç dekar başına en çok ürün'
        : 'Ürünler bu tarlada Türkiye ortalamasına göre ne kadar iyi verdiğine göre sıralı. Kâra göre sıralamak için en az 3 ürüne giderini yaz; fiyatını yazmazsan internet fiyatı kullanılır.';
      const aSet = (K().toprakSetleri || []).find(x => x.id === gSecim.analiz), hepsi = R.filter(r => !r.uygunDegil);
      const say = (f) => ({ az: hepsi.filter(r => f(r) < 0.995).length, cok: hepsi.filter(r => f(r) > 1.005).length });
      const sA = say(r => r.kA), sS = say(r => r.kS), sulAd = (SULAMA.find(x => x.id === gSecim.sulama) || {}).ad || gSecim.sulama;
      const etki = (o, n) => o.az || o.cok ? [o.az ? `${o.az} üründe düşürüyor` : '', o.cok ? `${o.cok} üründe artırıyor` : ''].filter(Boolean).join(', ') + (n - o.az - o.cok > 0 ? `, ${n - o.az - o.cok} ürünü etkilemiyor` : '') : 'hiçbir ürünü etkilemiyor';
      const ozet = `<div class="panel" style="padding:10px 14px;margin-bottom:10px;font-size:.86rem">
        <b>Seçimlerinin etkisi:</b> ${aSet ? `Toprak analizi (${esc(aSet.ad)}) ${etki(sA, hepsi.length)}.` : 'Toprak analizi seçilmedi; ilçe ortalaması kullanılıyor.'}
        ${gSecim.sulama && gSecim.sulama !== 'kuru' ? `Sulama (${esc(sulAd)}) ${etki(sS, hepsi.length)}.` : 'Kuru tarım: sulama isteyen ürünler aşağıda ayrı listelenir.'}
        <span class="faint">Ürünlerin satırında nedenleri yazar.</span></div>`;
      body.innerHTML = ozet + `
        <div class="recs" style="margin-top:6px">${uygun.slice(0, 3).map((r, i) => gercekKart(r, i, karMod)).join('')}</div>
        <div class="panel" style="margin-top:16px">
          <h2>Tüm ürünler</h2><div class="sub">${altBaslik}</div>
          <table class="tbl"><thead><tr><th>Ürün</th><th class="num">Beklenen verim</th><th class="num">Aralık</th><th>Güven</th>${gSecim.mod === 'kar' ? '<th class="num">İnternet (TL/kg)</th><th class="num">Fiyatın (TL/kg)</th><th class="num">Giderin (TL/da)</th><th class="num">Kâr/da</th>' : `<th class="num">${esc(t.ad)} toplam</th>`}</tr></thead><tbody>
          ${uygun.map(r => `<tr><td><b>${esc(r.u.ad)}</b>${r.u.oynak ? ' <span class="badge high" title="İzmir hal fiyatlarına göre son 10 yılda fiyatı yıldan yıla ortalama %20\'den fazla değişti">fiyatı oynak</span>' : ''}${Math.abs(r.k - 1) >= 0.03 ? `<div class="faint" style="font-size:.76rem">İlçe beklentisinden ${yuzde(r.k)}${r.notlar.length ? ' · ' + esc(r.notlar.join(' ')) : ''}</div>` : r.notlar.length ? `<div class="faint" style="font-size:.76rem">${esc(r.notlar.join(' '))}</div>` : ''}</td>
            <td class="num">${fmt(r.verim)} kg</td><td class="num faint">${fmt(r.alt)}–${fmt(r.ust)}</td><td>${guvenRozet(r.m.guven)}</td>
            ${gSecim.mod === 'kar' ? `<td class="num">${r.I ? `<span title="${esc(r.I.kaynak)} · ${esc(r.I.tarih)}">${fmt(r.I.fiyat, 2)}</span><div class="faint" style="font-size:.7rem">${r.I.tur === 'hal' ? 'hal, toptan' : 'borsa'} · ${esc(r.I.tarih.slice(8, 10) + '.' + r.I.tarih.slice(5, 7))}</div>` : '<span class="faint">—</span>'}</td>
              <td class="num"><input class="og-f" data-u="${esc(r.u.ad)}" data-a="fiyat" style="width:90px" value="${r.F.fiyat != null ? fmt(r.F.fiyat, 2) : ''}" placeholder="${r.I ? fmt(r.I.fiyat, 2) : '—'}"></td>
              <td class="num"><input class="og-f" data-u="${esc(r.u.ad)}" data-a="maliyet" style="width:100px" value="${r.F.maliyet != null ? fmt(r.F.maliyet) : ''}" placeholder="—"></td>
              <td class="num ${r.kar == null ? 'faint' : r.kar >= 0 ? 'up' : 'down'}">${r.kar == null ? '—' : TL(r.kar)}</td>`
              : `<td class="num">${fmt(r.verim * t.dekar / 1000, 1)} ton</td>`}</tr>`).join('')}
          </tbody></table>
          ${disi.length ? `<p class="hint">Kuru tarımda uygun değil (sulama ister): ${disi.map(r => esc(r.u.ad)).join(', ')}.</p>` : ''}
          <p class="hint">İnternet fiyatları ${INF && INF.zaman ? new Date(INF.zaman).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' tarihinde alındı' : 'henüz alınmadı'}: tarla ürünleri ticaret borsalarından (ilinde yakın zamanda işlem varsa onun borsası), sebzeler İzmir halinden. Hal fiyatları toptandır; üreticinin eline geçen genelde daha düşüktür. <button class="btn ghost" style="padding:4px 10px;font-size:.8rem;margin-left:6px" type="button" id="og-inf">Fiyatları yenile</button></p>
          <p class="hint">Beklenen verim; ${esc(VerimMotoru.kaynak)} verileriyle hesaplanır. Aralık, gerçekleşen verimin çoğu yılda düştüğü bandı gösterir. Bu tarlaya ait hasatları Defter'e yazdıkça tahmin tarlana göre düzelir.</p>
        </div>`;
    };
    ciz();
    infYenile(t.il || I.il, false, d => { if (d && el.isConnected) ciz(); });
    el.addEventListener('change', async e => {
      const id = e.target.id;
      if (id === 'og-tarla') { gSecim.tarla = +e.target.value; go('oneri'); return; }
      if (id === 'og-analiz') { gSecim.analiz = e.target.value ? +e.target.value : null; ciz(); return; }
      if (id === 'og-sulama') { gSecim.sulama = e.target.value; ciz(); return; }
      if (e.target.classList.contains('og-f')) {
        const u = e.target.dataset.u, a = e.target.dataset.a, v = sayiOku(e.target.value);
        if (Number.isNaN(v) || (v != null && v < 0)) { toast('Geçerli bir sayı yaz.', 'err'); return; }
        const eski = (VERI.fiyatlar || []).find(f => f.urun === u);
        const k = await kaydet('fiyat', Object.assign({}, eski || { urun: u }, { [a]: v }));
        if (k) ciz();
      }
    });
    el.addEventListener('click', async e => {
      const m = e.target.closest('[data-m]');
      if (m) { gSecim.mod = m.dataset.m; el.querySelectorAll('#og-mod [data-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === gSecim.mod))); ciz(); return; }
      if (e.target.id === 'og-inf') { e.target.disabled = true; e.target.textContent = 'Yenileniyor…'; infYenile(t.il || I.il, true, () => { if (el.isConnected) ciz(); }); return; }
      const ek = e.target.closest('[data-ekiyorum]');
      if (ek) {
        const r = hesap(t, kod, gSecim).find(x => x.u.ad === ek.dataset.ekiyorum);
        const yil = new Date().getMonth() >= 7 ? new Date().getFullYear() + 1 : new Date().getFullYear();
        const s = await kaydet('sezon', { yil, tarla: t.id, urun: r.u.ad, dekar: t.dekar, beklenen: Math.round(r.verim), sulama: gSecim.sulama, fiyat: r.fiyat ?? null });
        if (s) toast(`${r.u.ad}, ${yil} sezonu için Defter'e eklendi. Hasattan sonra gerçek verimi yazarsan tahminler tarlana göre düzelir.`);
      }
    });
  }

  PAGES.oneri = function (el) { gercekSayfa(el); };
})();
