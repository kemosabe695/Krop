/* Krop+ arayüzü: açılış, internet kontrolü, giriş/kayıt, menü ve sayfalar. */
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = iso => iso ? new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toLocaleUpperCase('tr-TR');

const state = { user: null, settings: null, page: 'genel', online: true, weather: null, weatherIl: null };
const avatarHTML = (u, cls) => u && u.avatar
  ? `<img class="avatar ${cls || ''}" src="${esc(u.avatar)}" alt="">`
  : `<div class="avatar ${cls || ''}">${esc(initials(u ? u.displayName : '?'))}</div>`;
// Bulunma eki: Konya'da, İzmir'de, Muş'ta, Tokat'ta
function bulunma(ad) {
  const k = ad.toLocaleLowerCase('tr-TR');
  const sesli = [...k].reverse().find(c => 'aeıioöuü'.includes(c)) || 'a';
  const sert = 'çfhkpsşt'.includes(k[k.length - 1]);
  return ad + "'" + (sert ? 't' : 'd') + ('aıou'.includes(sesli) ? 'a' : 'e');
}
const ilSecenek = sel => '<option value="">İl seç…</option>' + window.ILLER.map(i => `<option${i.ad === sel ? ' selected' : ''}>${esc(i.ad)}</option>`).join('');

// ---------- Saat ----------
function tickClock() {
  const d = new Date();
  const hm = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  $('auth-clock').textContent = hm;
  $('auth-date').textContent = d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('tb-clock').textContent = state.user ? hm : '';
}

// ---------- Hava durumu ----------
async function refreshWeather() {
  const ilAd = state.user ? state.user.il : await window.krop.app.lastIl();
  const il = ilAd && Hava.ilBul(ilAd);
  if (!il) { state.weather = null; state.weatherIl = null; renderWeatherBits(); return; }
  const w = await window.krop.weather.get(il.lat, il.lon);
  state.weather = w; state.weatherIl = il.ad; state.weatherFail = !w;
  renderWeatherBits();
}
function weatherNow() {
  const w = state.weather;
  if (!w || !w.current) return null;
  const k = Hava.kod(w.current.weather_code, w.current.is_day);
  return { il: state.weatherIl, t: Math.round(w.current.temperature_2m), his: Math.round(w.current.apparent_temperature), ad: k.ad, icon: k.icon,
    nem: w.current.relative_humidity_2m, ruzgar: Math.round(w.current.wind_speed_10m),
    max: Math.round(w.daily.temperature_2m_max[0]), min: Math.round(w.daily.temperature_2m_min[0]),
    yagis: w.daily.precipitation_sum[0], yagisOlas: w.daily.precipitation_probability_max[0], daily: w.daily };
}
function genelHavaHTML() {
  if (!state.user) return '';
  if (!state.user.il) return `
    <div class="hava-panel empty-hava">
      <div class="hp-ico">${icon('konum')}</div>
      <div><b>Hava durumunu görmek için ilini seç</b><span>Sonra Hesabım sayfasından değiştirebilirsin.</span></div>
      <select id="genel-il" aria-label="İl">${ilSecenek('')}</select>
    </div>`;
  const n = weatherNow();
  if (!n) return `<div class="hava-panel"><div class="hp-main"><span class="hp-desc">${esc(state.user.il)} için hava durumu ${state.weatherFail ? 'şu an alınamadı, birazdan tekrar denenecek' : 'yükleniyor…'}</span></div></div>`;
  const yagis = n.yagis > 0.2 ? `${n.yagis.toFixed(1).replace('.', ',')} mm yağış bekleniyor` : (n.yagisOlas >= 30 ? `yağış ihtimali %${n.yagisOlas}` : 'yağış beklenmiyor');
  const gunler = [1, 2].map(i => {
    const k = Hava.kod(n.daily.weather_code[i], 1);
    const gun = new Date(n.daily.time[i] + 'T12:00').toLocaleDateString('tr-TR', { weekday: 'long' });
    return `<div class="hp-day">${icon(k.icon)}<div><b>${esc(gun)}</b><span>${Math.round(n.daily.temperature_2m_max[i])}° / ${Math.round(n.daily.temperature_2m_min[i])}° · ${esc(k.ad)}</span></div></div>`;
  }).join('');
  return `
    <div class="hava-panel">
      <div class="hp-main">
        <div class="hp-big">${icon(n.icon)}<span class="hp-t">${n.t}°</span></div>
        <div class="hp-txt">
          <div class="hp-line">${esc(bulunma(n.il))} şu an <b>${n.t}°</b>, ${esc(n.ad.toLocaleLowerCase('tr-TR'))}.</div>
          <div class="hp-desc">Bugün en yüksek ${n.max}°, en düşük ${n.min}°; ${esc(yagis)}. Rüzgâr ${n.ruzgar} km/sa, nem %${n.nem}.</div>
        </div>
      </div>
      <div class="hp-days">${gunler}</div>
    </div>`;
}
function renderWeatherBits() {
  const n = weatherNow();
  $('auth-weather').innerHTML = n ? `${icon(n.icon)}<span>${esc(n.il)} · ${n.t}° · ${esc(n.ad)}</span>` : '';
  $('tb-weather').innerHTML = state.user && n ? `${icon(n.icon)}${esc(n.il)} ${n.t}°` : '';
  const box = document.getElementById('genel-hava');
  if (box) box.innerHTML = genelHavaHTML();
}

// ---------- Ekranlar ----------
function showScreen(name) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== 'screen-' + name;
}
function toast(msg, kind) {
  const t = document.createElement('div');
  t.className = 'toast ' + (kind || '');
  t.textContent = msg;
  $('toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3000);
}

// ---------- Görünüm ayarları ----------
// Renk şemaları: ad, açıklama, koyu mu, önizleme renkleri [yan menü, zemin, kart, vurgu], üst çubuk
const SEMALAR = [
  { id: 'filiz', ad: 'Filiz', ac: 'Koyu zemin, yaprak yeşili', koyu: true, on: ['#0e1215', '#12161a', '#232a30', '#5fbf6a'], tb: ['#0e1215', '#cfd8d2'] },
  { id: 'krem', ad: 'Krem', ac: 'Açık krem, zeytin yeşili', koyu: false, on: ['#e9e1d0', '#f5f0e6', '#fffdf8', '#5b7a2e'], tb: ['#e9e1d0', '#2a2620'] },
  { id: 'beyaz', ad: 'Beyaz', ac: 'Bembeyaz, sade', koyu: false, on: ['#f7f8f7', '#ffffff', '#f3f4f3', '#2f8f3d'], tb: ['#f7f8f7', '#161a17'] },
  { id: 'siyah', ad: 'Siyah', ac: 'Tam siyah, göz yormaz', koyu: true, on: ['#050505', '#000000', '#1a1a1a', '#5fbf6a'], tb: ['#050505', '#d9d9d9'] }
];

function applyAppearance(s) {
  const root = document.documentElement;
  const sema = SEMALAR.find(x => x.id === s.scheme) || SEMALAR[0];
  root.dataset.scheme = sema.id;
  root.style.fontSize = (16 * (+s.fontScale || 100) / 100) + 'px';
  root.dataset.compact = s.sidebarCompact;
  window.krop.window.setTheme({ color: sema.tb[0], symbolColor: sema.tb[1], dark: sema.koyu });
}

// ---------- İnternet ----------
let netTimer = null;
async function ensureOnline() {
  const ok = await window.krop.net.check();
  state.online = ok;
  return ok;
}
function watchNetwork() {
  clearInterval(netTimer);
  netTimer = setInterval(async () => {
    const was = state.online;
    const ok = await ensureOnline();
    if (was && !ok) showScreen('offline');
    if (!was && ok) afterOnline();
  }, 15000);
}
async function afterOnline() {
  refreshWeather();
  if (state.user) { showScreen('app'); return; }
  await window.krop.auth.resume();
  showAuth();
}

// ---------- Giriş / kayıt ----------
let authMode = 'login';
function setAuthMode(m) {
  authMode = m;
  for (const b of document.querySelectorAll('.auth-card [data-mode]')) b.setAttribute('aria-selected', String(b.dataset.mode === m));
  for (const el of document.querySelectorAll('.reg-only')) el.hidden = m !== 'register';
  for (const el of document.querySelectorAll('.login-only')) el.hidden = m !== 'login';
  $('a-pass').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  $('a-submit').textContent = m === 'login' ? 'Giriş yap' : 'Hesap oluştur';
  $('a-err').textContent = '';
  $('a-ok').textContent = '';
  $('a-hint').textContent = m === 'register' ? 'Hesabın yalnızca bu telefonda saklanır. Şifren düz metin olarak tutulmaz.' : 'Denemek için: kullanıcı adı admin, şifre admin123';
}
async function showAuth() {
  showScreen('auth');
  const info = await window.krop.app.info();
  $('auth-version').textContent = 'Krop+ ' + info.version;
  setAuthMode(info.userCount === 0 ? 'register' : 'login');
  const last = info.userCount ? await window.krop.app.lastUser() : '';
  $('a-user').value = last || '';
  $('a-remember').checked = last !== '';
  (last ? $('a-pass') : $('a-user')).focus();
}
async function submitAuth(e) {
  e.preventDefault();
  const username = $('a-user').value.trim(), password = $('a-pass').value, remember = $('a-remember').checked;
  const err = $('a-err');
  $('a-ok').textContent = '';
  if (!username || !password) { err.textContent = 'Kullanıcı adı ve şifre gerekli.'; return; }
  let res;
  if (authMode === 'register') {
    if (password !== $('a-pass2').value) { err.textContent = 'Şifreler aynı değil.'; return; }
    res = await window.krop.auth.register({ username, password, displayName: $('a-name').value });
    if (!res.ok) { err.textContent = res.error; return; }
    $('auth-form').reset(); $('a-remember').checked = true;
    setAuthMode('login');
    $('a-user').value = res.username;
    $('a-ok').textContent = 'Hesabın oluşturuldu. Şimdi şifrenle giriş yapabilirsin.';
    $('a-pass').focus();
    return;
  } else {
    res = await window.krop.auth.login({ username, password, rememberUser: remember });
  }
  if (!res.ok) { err.textContent = res.error; return; }
  $('auth-form').reset(); $('a-remember').checked = true;
  enterApp(res.user);
}

async function enterApp(user) {
  state.user = user;
  state.settings = await window.krop.settings.get();
  applyAppearance(state.settings);
  ornekVeri(state.settings.ornek === 'true');
  await veriYukle();
  renderMe();
  buildNav();
  showScreen('app');
  go(state.settings.kurulum === 'true' ? 'genel' : 'kurulum');
  otoYedekDenetle();
  tickClock();
  refreshWeather();
}
// Otomatik yedek açıksa ve süresi dolduysa alır; kapalıysa ana süreç hiçbir şey yapmaz.
async function otoYedekDenetle() {
  if (!state.user) return;
  try { const r = await window.krop.yedek.otoDenetle(false); if (r && !r.ok) toast(r.error, 'err'); } catch (e) {}
}
setInterval(otoYedekDenetle, 3 * 3600e3);

async function logout() {
  await window.krop.auth.logout();
  state.user = null; state.settings = null; veriTemizle();
  applyAppearance({ scheme: 'filiz', fontScale: '100', sidebarCompact: 'false' });
  tickClock();
  showAuth();
  refreshWeather();
}

// ---------- Menü ----------
const NAV = [
  { id: 'genel', ad: 'Genel bakış' },
  { id: 'oneri', ad: 'Ekin önerileri' },
  { id: 'tarlalar', ad: 'Tarla ve seralarım' },
  { id: 'toprak', ad: 'Toprak analizleri' },
  { id: 'hava', ad: 'Hava ve uyarılar' },
  { id: 'hatirlatici', ad: 'Hatırlatıcılar' },
  { id: 'gecmis', ad: 'Defter' },
  { id: 'hayvanlar', ad: 'Hayvanlar' },
  { id: 'maliyet', ad: 'Maliyetler' },
  { id: 'nis', ad: 'Niş ürünler' },
  { sep: true },
  { id: 'ayarlar', ad: 'Ayarlar' },
  { id: 'hesap', ad: 'Hesabım' }
];
function buildNav() {
  $('nav').innerHTML = NAV.map(n => n.sep ? '<div class="nav-sep"></div>' :
    `<button type="button" class="nav-item" data-page="${n.id}" title="${esc(n.ad)}">${icon(n.id)}<span>${esc(n.ad)}</span></button>`).join('');
}
function renderMe() {
  $('me-avatar').outerHTML = avatarHTML(state.user).replace('class="avatar ', 'id="me-avatar" class="avatar ');
  $('me-name').textContent = state.user.displayName;
  $('me-user').textContent = '@' + state.user.username;
  $('me-settings').innerHTML = icon('ayarlar');
}
function go(page) {
  state.page = page;
  for (const b of document.querySelectorAll('.nav-item')) b.classList.toggle('active', b.dataset.page === page);
  const fn = PAGES[page] || PAGES.yakinda;
  // Her sayfa temiz bir alana çizilir; önceki sayfanın olay dinleyicileri kalmaz.
  const old = $('content'), el = old.cloneNode(false);
  old.replaceWith(el);
  fn(el, page);
  el.scrollTop = 0;
}

// ---------- Sayfalar ----------
const pageHead = (title, sub) => `<header class="page-head"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</header>`;

const YAKINDA = {
  oneri: ['Ekin önerileri', 'Tarlanın ilçesine, sulama yöntemine, ekim nöbetine, toprak analizine ve senin yazdığın fiyatlara göre en kârlı ürünü (yem bitkilerinde en yüksek verimi) önerir. Dekar başına verim tahmini de burada.', 'Tarlana göre en kârlı ürün ve dekar başına verim.'],
  tarlalar: ['Tarla ve seralarım', 'Tarlanı haritada çiz, alanı dekar olarak otomatik hesaplansın. Her tarlanın toprak analizi, sulama yöntemi ve hava verisi ayrı tutulur.', 'Tarla ve seralarını haritada işaretle, toprak, sulama ve sera bilgilerini gir.'],
  hava: ['Hava ve uyarılar', 'Tarlanın konumuna göre son haftaların sıcaklık ve yağışı, önümüzdeki günlerin tahmini; don riski, ilaçlamaya uygun günler ve sulama zamanı uyarıları.', 'Don, ilaçlama ve sulama için uyarılar.'],
  gecmis: ['Defter', 'Geçmiş sezonlarda ne ektiğini, ne kadar alanda ne kadar verim aldığını gir. Öneriler ve verim tahmini senin tarlana göre ayarlanır.', 'Geçmiş sezonların ekimi ve hasatları.'],
  hayvanlar: ['Hayvanlar', 'Bu bölüm yeniden tasarlanacak: hayvanlar yaş ve ağırlık gruplarına göre kaydedilecek, gübre ve yem hesabı bu gruplara göre yapılacak.', 'Hayvanlar, gübre ve yem hesabı.'],
  maliyet: ['Maliyetler', 'Gelir ve gider kayıtları, kategori ve ay bazında özet.', 'Gelir ve giderlerin özeti.'],
  nis: ['Niş ürünler', 'Mikro filiz kâr hesaplayıcı, nadir baharatlar ve tıbbi-aromatik bitkiler.', 'Mikro filiz, baharat ve tıbbi bitkiler.']
};

// Genel bakış: kısa özet panelleri (ayrıntı kendi sayfalarında)
const HT_IKON = { don: ['w_kar', 'risk'], ilac: ['w_gunes', 'good'], sulama: ['su', 'info'], genel: ['hatirlatici', 'warn'] };
const ozPanel = (ikon, baslik, sayfa, ic) => `
  <div class="panel oz-panel">
    <div class="oz-head"><h2>${ikon}${esc(baslik)} ${!ORNEK_ACIK && GERCEK_SAYFALAR.has(sayfa) ? '' : '<span class="tag">Önizleme</span>'}</h2><button type="button" class="btn ghost" data-go="${sayfa}">Aç</button></div>
    ${ic}
  </div>`;
const ozBos = (metin, sayfa, dugme) => `<p class="oz-bos">${esc(metin)}</p><button type="button" class="btn ghost" data-go="${sayfa}">${esc(dugme)}</button>`;
const ozSayilar = liste => `<div class="oz-stats">${liste.map(([b, s, cls]) => `<div><b class="${cls || ''}">${b}</b><span>${s}</span></div>`).join('')}</div>`;

function genelPaneller() {
  if (typeof ORNEK === 'undefined') return '';
  // Hatırlatıcılar
  const hl = ORNEK.hatirlaticilar.filter(h => h.acik).slice(0, 3);
  const hat = ozPanel(icon('hatirlatici'), 'Yaklaşan hatırlatıcılar', 'hatirlatici',
    (bildirimIzni() ? '' : `<p class="hint" style="margin:0 0 10px">Bildirimler kapalı. <a href="#" data-go="ayarlar">Ayarlar'dan aç</a></p>`) +
    (hl.length ? '' : '<p class="oz-bos">Yaklaşan hatırlatıcı yok.</p>') + `<div class="stack" style="gap:8px">${hl.map(h => { const [ic, cls] = HT_IKON[h.tur] || HT_IKON.genel; return `
      <div class="alert ${cls}" style="padding:9px 12px;align-items:center"><div class="a-ico" style="width:30px;height:30px">${icon(ic)}</div>
        <div style="min-width:0"><b style="font-size:.9rem">${esc(h.baslik)}</b><p style="font-size:.8rem">${esc(h.zaman)}</p></div></div>`; }).join('')}</div>`);
  // Tarla ve seralar
  const T = ORNEK.tarlalar, tarla = T.filter(t => t.tur !== 'sera'), sera = T.filter(t => t.tur === 'sera');
  const tar = ozPanel(icon('tarlalar'), 'Tarla ve seralar', 'tarlalar', !T.length ? ozBos('Henüz tarla ya da sera eklemedin.', 'tarlalar', '+ Tarla ya da sera ekle') :
    ozSayilar([[fmt(tarla.length) + ' tarla', fmt(tarla.reduce((s, t) => s + t.dekar, 0), 1) + ' dekar'], [fmt(sera.length) + ' sera', fmt(sera.reduce((s, t) => s + t.dekar, 0) * 1000) + ' m²']]) +
    `<p class="oz-line">Bu sezon: ${T.map(t => esc((t.urun || '').replace(/\s*\(.*\)/, ''))).filter((v, i, a) => v && a.indexOf(v) === i).join(', ') || '—'}</p>`);
  // Hayvanlar
  const o = window.hayvanOzet ? hayvanOzet() : null;
  const hay = o ? ozPanel(icon('hayvanlar'), 'Hayvanlar', 'hayvanlar', !ORNEK.hayvanlar.length ? ozBos('Henüz hayvan grubu eklemedin.', 'hayvanlar', '+ Hayvan grubu ekle') :
    ozSayilar([[fmt(o.hayvan), 'hayvan' + (o.kovan ? ` · ${fmt(o.kovan)} kovan` : '')], [fmt(o.gunYem) + ' kg', 'günlük yem'], [TL(o.ayMal), 'aylık yem gideri']]) +
    (o.olay ? `<p class="oz-line">${esc(o.olay)}.</p>` : '')) : '';
  // Maliyetler
  const K = window.maliyetKayitlari ? maliyetKayitlari() : ORNEK.maliyet, gid = K.filter(k => k.tur === 'gider').reduce((s, k) => s + k.tutar, 0), gel = K.filter(k => k.tur === 'gelir').reduce((s, k) => s + k.tutar, 0);
  const kat = {}; K.filter(k => k.tur === 'gider').forEach(k => { kat[k.kat] = (kat[k.kat] || 0) + k.tutar; });
  const enb = Object.entries(kat).sort((a, b) => b[1] - a[1])[0];
  const mal = ozPanel(icon('maliyet'), 'Maliyetler', 'maliyet', !K.length ? ozBos('Henüz gelir ya da gider girmedin.', 'maliyet', '+ Kayıt ekle') :
    ozSayilar([[TL(gel), 'gelir', 'up'], [TL(gid), 'gider', 'down'], [TL(gel - gid), 'net']]) +
    (enb ? `<p class="oz-line">En büyük gider: ${esc(enb[0])} (${TL(enb[1])})</p>` : ''));
  // Defter
  const G = ORNEK.gecmis, fs = G.filter(g => g.verim && g.beklenen).map(g => (g.verim / g.beklenen - 1) * 100), ort = fs.length ? Math.round(fs.reduce((a, b) => a + b, 0) / fs.length) : 0;
  const HS = ORNEK.hayvansal || [], sonAy = HS.length ? HS[0].ay : null, buAy = HS.filter(h => h.ay === sonAy);
  const def = ozPanel(icon('gecmis'), 'Defter', 'gecmis', !G.length && !HS.length ? ozBos('Defterin henüz boş.', 'gecmis', '+ Kayıt ekle') :
    ozSayilar([[fmt(G.length), 'kayıtlı sezon'], fs.length ? [ort === 0 ? 'Beklendiği gibi' : `%${Math.abs(ort)} ${ort > 0 ? 'fazla' : 'az'}`, 'hasatlar, beklenene göre', ort >= 0 ? 'up' : 'down'] : [fmt(HS.length), 'hayvansal ürün kaydı']]) +
    (buAy.length ? `<p class="oz-line">${esc(new Date(sonAy + '-15').toLocaleDateString('tr-TR', { month: 'long' }))}: ${Object.values(buAy.reduce((o, h) => { const k = h.urun + h.birim; (o[k] = o[k] || { ...h, miktar: 0 }).miktar += h.miktar; return o; }, {})).map(h => `${fmt(h.miktar)} ${esc(h.birim)} ${esc(h.urun.toLocaleLowerCase('tr-TR'))}`).join(', ')}</p>` : ''));
  return `<div class="genel-grid">
    ${hat}<div class="panel oz-panel oz-hava" id="genel-hava">${genelHavaHTML()}</div>
    ${tar}${hay}
    ${mal}${def}
  </div>`;
}

const PAGES = {
  genel(el) {
    const saat = new Date().getHours();
    const selam = saat < 6 ? 'İyi geceler' : saat < 12 ? 'Günaydın' : saat < 18 ? 'İyi günler' : 'İyi akşamlar';
    const ad = state.user.displayName.split(' ')[0];
    el.innerHTML = `<header class="page-head"><h1>${esc(selam)}, ${esc(ad)}</h1>
        <label class="ornek-kisayol" title="Uygulamayı denemek için örnek bir çiftliğin verilerini göster. Kendi kayıtların etkilenmez.">
          <span>Örnek veriler</span><span class="switch"><input type="checkbox" id="genel-ornek" ${ORNEK_ACIK ? 'checked' : ''}><span></span></span></label></header>
      ${genelPaneller()}`;
    el.querySelector('#genel-ornek').addEventListener('change', async e => {
      const r = await window.krop.settings.set('ornek', e.target.checked ? 'true' : 'false');
      if (r && r.ok) state.settings = r.settings;
      ornekVeri(e.target.checked);
      toast(e.target.checked ? 'Örnek veriler gösteriliyor. Bu sırada kayıt yapılamaz.' : 'Kendi kayıtların gösteriliyor.');
      go('genel');
    });
    el.addEventListener('change', async e => {
      if (e.target.id !== 'genel-il') return;
      const r = await window.krop.auth.setIl(e.target.value);
      if (r.ok) { state.user = r.user; refreshWeather(); }
    });
  },

  yakinda(el, page) {
    const [t, d] = YAKINDA[page] || ['Yakında', ''];
    el.innerHTML = pageHead(t) + `
      <div class="empty">
        ${icon(page, 'big')}
        <p>${esc(d)}</p>
        <span class="tag">Bu bölüm hazırlanıyor</span>
      </div>`;
  },

  // İlk girişte bir kez: il, nasıl başlamak istediği. Sonra Ayarlar'dan değiştirilebilir.
  kurulum(el) {
    let ornek = state.settings.ornek === 'true';
    const ad = state.user.displayName.split(' ')[0];
    el.innerHTML = `<div class="kurulum">
      <div class="kr-ust"><div class="kr-logo">${icon('genel')}</div><h1>Krop+'a hoş geldin, ${esc(ad)}</h1>
        <p>İki kısa soru, sonra başlıyoruz. İkisini de sonra değiştirebilirsin.</p></div>
      <div class="panel">
        <div class="kr-adim"><span>1</span><div style="flex:1"><b>Çiftliğin hangi ilde?</b><p>Hava durumu, uyarılar ve ekin önerileri buna göre gelir.</p>
          <select id="kr-il" style="max-width:320px">${ilSecenek(state.user.il || '')}</select></div></div>
        <div class="kr-adim"><span>2</span><div style="flex:1"><b>Nasıl başlamak istersin?</b>
          <div class="choice-grid kr-sec" style="margin-top:10px">
            <button type="button" class="choice" data-ornek="false" aria-pressed="${!ornek}"><div><b>Boş başla</b><br><span>Kendi tarla, sera ve hayvanlarımı ekleyeceğim.</span></div></button>
            <button type="button" class="choice" data-ornek="true" aria-pressed="${ornek}"><div><b>Önce örnek bir çiftlikle gez</b><br><span>Sayfalar örnek verilerle dolu gelir; Ayarlar'dan kapatırsın.</span></div></button>
          </div></div></div>
        <div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="btn" type="button" id="kr-basla">Başla</button></div>
      </div></div>`;
    el.addEventListener('click', async e => {
      const c = e.target.closest('[data-ornek]');
      if (c) { ornek = c.dataset.ornek === 'true'; for (const b of el.querySelectorAll('[data-ornek]')) b.setAttribute('aria-pressed', String(b === c)); }
      if (e.target.closest('#kr-basla')) {
        const il = el.querySelector('#kr-il').value;
        if (!il) { toast('Önce ilini seç.', 'err'); return; }
        if (il !== state.user.il) { const r = await window.krop.auth.setIl(il); if (r.ok) state.user = r.user; }
        await window.krop.settings.set('ornek', String(ornek));
        const r = await window.krop.settings.set('kurulum', 'true');
        if (r.ok) state.settings = r.settings;
        ornekVeri(ornek); refreshWeather(); go('genel');
      }
    });
  },

  ayarlar(el) {
    const s = state.settings;
    const FS = [['90', 'Küçük'], ['100', 'Normal'], ['112', 'Büyük'], ['125', 'Çok büyük']];
    el.innerHTML = pageHead('Ayarlar', 'Ayarlar hesabına kaydedilir; başka biri kendi hesabıyla girdiğinde kendi ayarlarını görür.') + `
      <div class="panel">
        <h2>Görünüm</h2>
        <div class="field" style="display:block">
          <div class="field-l"><b>Renk şeması</b><span>Tüm uygulamanın renkleri</span></div>
          <div class="choice-grid" data-set="scheme">
            ${SEMALAR.map(x => `<button type="button" class="choice" data-v="${x.id}">
              <div class="scheme-prev" style="background:${x.on[1]}">
                <div class="sp-side" style="background:${x.on[0]}"><i style="background:${x.on[3]}"></i><i style="background:${x.tb[1]}"></i><i style="background:${x.tb[1]}"></i></div>
                <div class="sp-main"><div class="sp-card" style="background:${x.on[2]}"></div><div class="sp-btn" style="background:${x.on[3]}"></div></div>
              </div>
              <div><b>${esc(x.ad)}</b><br><span>${esc(x.ac)}</span></div>
            </button>`).join('')}
          </div>
        </div>
        <div class="field">
          <div class="field-l"><b>Yazı boyutu</b><span>Tüm uygulamada</span></div>
          <div class="seg small" data-set="fontScale">
            ${FS.map(([v, ad]) => `<button type="button" data-v="${v}">${ad}</button>`).join('')}
          </div>
        </div>
        <div class="field">
          <div class="field-l"><b>Dar menü</b><span>Sol menüde yalnızca ikonlar</span></div>
          <label class="switch"><input type="checkbox" id="set-compact" ${s.sidebarCompact === 'true' ? 'checked' : ''}><span></span></label>
        </div>
      </div>
      <div class="panel">
        <h2>Bildirimler</h2>
        <div class="field">
          <div class="field-l"><b>Bildirimlere izin ver</b><span>Kapalıyken hatırlatıcılar telefon bildirimi gönderemez.</span></div>
          <label class="switch"><input type="checkbox" id="set-notif" ${s.notifications === 'true' ? 'checked' : ''}><span></span></label>
        </div>
        <div class="field">
          <div class="field-l"><b>Kapatınca arka planda çalışmaya devam et</b><span>Krop+ saatin yanındaki sistem tepsisinde kalır; hatırlatıcılar pencere kapalıyken de gelir. Tamamen kapatmak için tepsideki simgeye sağ tıkla → Çık.</span></div>
          <label class="switch"><input type="checkbox" id="set-arkaplan"><span></span></label>
        </div>
        <div class="field">
          <div class="field-l"><b>Windows açılınca arka planda başlat</b><span>Bilgisayar yeniden başlasa da hatırlatıcılar kaçmaz. Pencere açılmaz, yalnızca tepside durur.</span></div>
          <label class="switch"><input type="checkbox" id="set-acilis"><span></span></label>
        </div>
      </div>
      <div class="panel">
        <h2>Veriler</h2>
        <div class="field">
          <div class="field-l"><b>Örnek verileri göster</b><span>Açıkken sayfalar örnek bir çiftliğin verileriyle dolu görünür. Kendi kayıtların etkilenmez.</span></div>
          <label class="switch"><input type="checkbox" id="set-ornek" ${s.ornek === 'true' ? 'checked' : ''}><span></span></label>
        </div>
        <div class="field" style="display:block">
          <div class="field-l"><b>Yedekleme</b><span id="yd-son">Yükleniyor…</span></div>
          <div class="yd-icerik" id="yd-icerik"></div>
          <p class="hint">Şifren ve kullanıcı adın yedeğe girmez.</p>
          <div class="yd-dug"><button class="btn" type="button" id="yd-al">Yedek al</button><button class="btn ghost" type="button" id="yd-yukle">Yedekten geri yükle</button></div>
        </div>
        <div class="field" style="display:block">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
            <div class="field-l"><b>Otomatik yedek</b><span>Açarsan Krop+ seçtiğin sıklıkta kendiliğinden yedek alır.</span></div>
            <div class="seg small" data-set="otoYedek">${[['kapali', 'Kapalı'], ['gunluk', 'Günlük'], ['haftalik', 'Haftalık'], ['aylik', 'Aylık']].map(([v, ad]) => `<button type="button" data-v="${v}">${ad}</button>`).join('')}</div>
          </div>
          <div id="oto-bilgi" class="oto-bilgi"></div>
        </div>
      </div>
      <div class="panel">
        <h2>Uygulama</h2>
        <div class="field"><div class="field-l"><b>Sürüm</b><span id="set-ver"></span></div></div>
        <div class="field" style="display:block">
          <div class="field-l"><b>Sürüm notları</b><span>Her sürümde neler değişti</span></div>
          <div class="surum-notlari">${(window.SURUM_NOTLARI || []).slice(0, 3).map(n => `
            <div class="sn"><div class="sn-h"><b>${esc(n.surum)}</b><span>${esc(new Date(n.tarih + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }))}</span></div>
              <ul>${n.notlar.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
        </div>
      </div>`;
    const mark = () => {
      for (const g of el.querySelectorAll('[data-set]')) for (const b of g.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', String(state.settings[g.dataset.set] === b.dataset.v));
    };
    const save = async (key, value) => {
      const r = await window.krop.settings.set(key, value);
      if (r.ok) { state.settings = r.settings; applyAppearance(state.settings); mark(); }
    };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); const g = b && b.closest('[data-set]');
      if (g) save(g.dataset.set, b.dataset.v);
    });
    el.querySelector('#set-compact').addEventListener('change', e => save('sidebarCompact', e.target.checked ? 'true' : 'false'));
    el.querySelector('#set-notif').addEventListener('change', async e => {
      await save('notifications', e.target.checked ? 'true' : 'false');
      if (e.target.checked) bildirimGonder('Krop+', 'Bildirimler açıldı. Hatırlatıcıların bu şekilde gelecek.');
      else toast('Bildirimler kapatıldı. Hatırlatıcılar bildirim göndermeyecek.');
    });
    window.krop.uygulama.arkaplan().then(a => { const x = el.querySelector('#set-arkaplan'), y = el.querySelector('#set-acilis'); if (x) x.checked = a.arkaplan; if (y) { y.checked = a.acilis; y.disabled = !a.arkaplan || a.tasinabilir; if (a.tasinabilir) y.closest('.set-row, label, div').title = 'Taşınabilir sürümde (USB bellek) kullanılamaz'; } });
    el.querySelector('#set-arkaplan').addEventListener('change', async e => {
      const a = await window.krop.uygulama.arkaplanAyarla({ arkaplan: e.target.checked, acilis: e.target.checked ? undefined : false });
      el.querySelector('#set-acilis').checked = a.acilis; el.querySelector('#set-acilis').disabled = !a.arkaplan || a.tasinabilir;
      toast(a.arkaplan ? 'Krop+ kapatınca tepside çalışmaya devam edecek.' : 'Krop+ kapatınca tamamen kapanacak; hatırlatıcılar yalnızca açıkken gelir.');
    });
    el.querySelector('#set-acilis').addEventListener('change', async e => {
      const a = await window.krop.uygulama.arkaplanAyarla({ acilis: e.target.checked });
      toast(a.acilis ? 'Krop+ Windows açılınca arka planda başlayacak.' : 'Windows açılışında başlatma kapatıldı.');
    });
    el.querySelector('#set-ornek').addEventListener('change', async e => {
      await save('ornek', e.target.checked ? 'true' : 'false');
      ornekVeri(e.target.checked);
      toast(e.target.checked ? 'Örnek veriler gösteriliyor.' : 'Örnek veriler kapatıldı. Sayfalar artık yalnızca senin kayıtlarını gösterir.');
    });
    const icerikListe = l => l.map(x => `<span class="yd-oge">${icon('gecmis')}${esc(x.ad)}${x.adet != null ? ` <b>${fmt(x.adet)}</b>` : ''}</span>`).join('');
    const sonYaz = t => { const n = el.querySelector('#yd-son'); if (n) n.textContent = t ? 'Son yedek: ' + fmtDate(t) : 'Henüz yedek almadın. Kayıtlarını kaybetmemek için ara sıra yedek al.'; };
    window.krop.yedek.icerik().then(r => { const n = el.querySelector('#yd-icerik'); if (n) n.innerHTML = '<div class="faint" style="font-size:.8rem;margin:10px 0 6px">Yedeğe girenler</div>' + icerikListe(r.icerik); sonYaz(r.son); });
    el.querySelector('#yd-al').addEventListener('click', async () => {
      const r = await window.krop.yedek.al();
      if (r.ok) { sonYaz(r.son); toast(`Yedek kaydedildi: ${r.dosya}`); } else if (!r.canceled) toast(r.error, 'err');
    });
    el.querySelector('#yd-yukle').addEventListener('click', async () => {
      const r = await window.krop.yedek.sec();
      if (!r.ok) { if (!r.canceled) toast(r.error, 'err'); return; }
      openModal({ title: 'Yedekten geri yükle', ok: 'Geri yükle', body: `
        <p style="margin-top:0">${esc(fmtDate(r.tarih))} tarihli yedek${r.kaynak ? ` · <b>@${esc(r.kaynak)}</b> hesabından` : ''}${r.surum ? ` · Krop+ ${esc(r.surum)}` : ''}</p>
        <div class="yd-icerik">${icerikListe(r.icerik)}</div>
        <div class="alert warn" style="margin-top:14px"><div class="a-ico">${icon('uyari')}</div><div><b>Bu hesaptaki ayarlar ve kayıtlar yedektekilerle değiştirilecek.</b>
          <p>Ne olur ne olmaz diye şu anki halinin bir kopyası önce otomatik olarak saklanır.</p></div></div>`,
        onOk: () => { (async () => {
          const y = await window.krop.yedek.yukle();
          if (!y.ok) { toast(y.error, 'err'); return; }
          state.user = y.user; state.settings = y.settings;
          applyAppearance(state.settings); ornekVeri(state.settings.ornek === 'true'); await veriYukle(); renderMe(); refreshWeather();
          go('ayarlar'); toast('Yedek geri yüklendi.');
        })(); }
      });
    });
    const otoGoster = async () => {
      const d = await window.krop.yedek.otoDurum(), n = el.querySelector('#oto-bilgi'); if (!n) return;
      n.hidden = d.secim === 'kapali';
      n.innerHTML = `<div><span class="faint">Klasör:</span> ${esc(d.klasor)}</div>
        <div><span class="faint">Son otomatik yedek:</span> ${d.son ? esc(fmtDate(d.son)) : 'henüz yok'}</div>
        <p class="hint" style="margin:6px 0 8px">Yalnızca son 5 otomatik yedek saklanır, eskiler silinir; böylece yer kaplamaz.</p>
        <button class="btn ghost" type="button" id="oto-klasor">Klasörü değiştir</button>`;
    };
    otoGoster();
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-set="otoYedek"] [data-v]');
      if (b) {
        // Ayar önce yazılır; açıldıysa ilk yedek hemen alınır
        await window.krop.settings.set('otoYedek', b.dataset.v);
        if (b.dataset.v !== 'kapali') { const r = await window.krop.yedek.otoDenetle(true); if (!r.ok) toast(r.error, 'err'); else toast('Otomatik yedek açıldı; ilk yedek alındı.'); }
        else toast('Otomatik yedek kapatıldı.');
        otoGoster();
      }
      if (e.target.closest('#oto-klasor')) {
        const r = await window.krop.yedek.otoKlasorSec();
        if (r.ok) { toast('Yedek klasörü değiştirildi.'); otoGoster(); }
      }
    });
    window.krop.app.info().then(i => { const v = el.querySelector('#set-ver'); if (v) v.textContent = 'Krop+ ' + i.version; });
    mark();
  },

  hesap(el) {
    const u = state.user;
    el.innerHTML = pageHead('Hesabım') + `
      <div class="panel profile">
        <div class="avatar-edit">
          ${avatarHTML(u, 'big')}
          <button type="button" class="avatar-btn" id="av-pick" title="Profil resmi seç" aria-label="Profil resmi seç">${icon('kamera')}</button>
        </div>
        <div class="p-info">
          <div class="p-name">${esc(u.displayName)}</div>
          <div class="p-user">@${esc(u.username)}</div>
          <div class="p-meta">Üyelik: ${esc(fmtDate(u.createdAt))} · Son giriş: ${esc(fmtDate(u.lastLogin))}</div>
        </div>
        <div class="p-actions">
          <button type="button" class="btn ghost" id="av-pick2">Fotoğraf seç</button>
          ${u.avatar ? '<button type="button" class="btn ghost" id="av-del">Kaldır</button>' : ''}
        </div>
      </div>
      <div class="two">
        <form class="panel" id="f-profile" novalidate>
          <h2>Profil</h2>
          <label for="p-name">Görünen ad</label>
          <input id="p-name" maxlength="60" value="${esc(u.displayName)}">
          <label for="p-il">İl (hava durumu için)</label>
          <select id="p-il">${ilSecenek(u.il)}</select>
          <div class="err" id="p-err"></div>
          <button class="btn" type="submit">Kaydet</button>
        </form>
        <form class="panel" id="f-pass" novalidate>
          <h2>Şifre değiştir</h2>
          <label for="pw-cur">Mevcut şifre</label><input id="pw-cur" type="password" autocomplete="current-password">
          <label for="pw-new">Yeni şifre</label><input id="pw-new" type="password" autocomplete="new-password">
          <label for="pw-new2">Yeni şifre (tekrar)</label><input id="pw-new2" type="password" autocomplete="new-password">
          <div class="err" id="pw-err"></div>
          <button class="btn" type="submit">Şifreyi değiştir</button>
        </form>
      </div>
      <div class="panel">
        <h2>Oturum</h2>
        <div class="field">
          <div class="field-l"><b>Çıkış yap</b><span>Giriş ekranına dönersin.</span></div>
          <button class="btn ghost" type="button" id="btn-logout">${icon('cikis')} Çıkış yap</button>
        </div>
      </div>
      <form class="panel danger" id="f-del" novalidate>
        <h2>Hesabı sil</h2>
        <p class="hint">Hesabın ve bu hesaba ait tüm ayarlar kalıcı olarak silinir. Bu işlem geri alınamaz.</p>
        <div class="row">
          <input id="del-pass" type="password" placeholder="Onaylamak için şifren" autocomplete="current-password">
          <button class="btn danger" type="submit">Hesabı kalıcı olarak sil</button>
        </div>
        <div class="err" id="del-err"></div>
      </form>`;

    el.querySelector('#f-profile').addEventListener('submit', async e => {
      e.preventDefault();
      const r = await window.krop.auth.updateProfile({ displayName: el.querySelector('#p-name').value, il: el.querySelector('#p-il').value });
      if (!r.ok) { el.querySelector('#p-err').textContent = r.error; return; }
      state.user = r.user; renderMe(); go('hesap'); refreshWeather(); toast('Profil kaydedildi.', 'ok');
    });
    const pick = async () => {
      const r = await window.krop.auth.pickAvatar();
      if (r.canceled) return;
      if (!r.ok) { toast(r.error, 'warn'); return; }
      state.user = r.user; renderMe(); go('hesap'); toast('Profil resmi güncellendi.', 'ok');
    };
    el.querySelector('#av-pick').addEventListener('click', pick);
    el.querySelector('#av-pick2').addEventListener('click', pick);
    const del = el.querySelector('#av-del');
    if (del) del.addEventListener('click', async () => {
      const r = await window.krop.auth.removeAvatar();
      if (r.ok) { state.user = r.user; renderMe(); go('hesap'); }
    });
    el.querySelector('#f-pass').addEventListener('submit', async e => {
      e.preventDefault();
      const cur = el.querySelector('#pw-cur').value, nx = el.querySelector('#pw-new').value, nx2 = el.querySelector('#pw-new2').value;
      const err = el.querySelector('#pw-err');
      if (nx !== nx2) { err.textContent = 'Yeni şifreler aynı değil.'; return; }
      const r = await window.krop.auth.changePassword({ current: cur, next: nx });
      if (!r.ok) { err.textContent = r.error; return; }
      e.target.reset(); err.textContent = ''; toast('Şifre değiştirildi.', 'ok');
    });
    el.querySelector('#btn-logout').addEventListener('click', logout);
    el.querySelector('#f-del').addEventListener('submit', async e => {
      e.preventDefault();
      const r = await window.krop.auth.deleteAccount({ password: el.querySelector('#del-pass').value });
      if (!r.ok) { el.querySelector('#del-err').textContent = r.error; return; }
      state.user = null; toast('Hesap silindi.'); showAuth();
    });
  }
};

// ---------- Bildirim ----------
// Yalnızca kullanıcı Ayarlar'dan izin verdiyse telefon bildirimi gösterir.
function bildirimIzni() { return !!(state.settings && state.settings.notifications === 'true'); }
function bildirimGonder(baslik, govde) {
  if (!bildirimIzni()) return false;
  try { window.krop.bildirim(baslik, govde); return true; }
  catch (e) { toast('Bildirim gösterilemedi: ' + e.message, 'warn'); return false; }
}

// ---------- Olaylar ----------
document.querySelector('.auth-card .seg').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setAuthMode(b.dataset.mode); });
$('auth-form').addEventListener('submit', submitAuth);
$('nav').addEventListener('click', e => { const b = e.target.closest('[data-page]'); if (b) go(b.dataset.page); });
$('me-settings').addEventListener('click', () => go('ayarlar'));
$('me').addEventListener('click', e => { if (!e.target.closest('#me-settings')) go('hesap'); });
document.addEventListener('click', e => { const k = e.target.closest('[data-tikla]'); if (k) { const h = $(k.dataset.tikla); if (h) h.click(); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b && state.user) go(b.dataset.go); });
$('btn-retry').addEventListener('click', async () => {
  $('btn-retry').disabled = true;
  if (await ensureOnline()) afterOnline(); else toast('Hâlâ bağlantı yok.', 'warn');
  $('btn-retry').disabled = false;
});

// ---------- Açılış ----------
(async function boot() {
  document.documentElement.dataset.platform = window.krop.platform;
  tickClock();
  setInterval(tickClock, 1000);
  setInterval(() => { if (state.online) refreshWeather(); }, 10 * 60 * 1000);
  setInterval(() => { if (state.online && state.weatherFail) refreshWeather(); }, 60 * 1000);
  const ok = await ensureOnline();
  watchNetwork();
  if (!ok) { showScreen('offline'); return; }
  afterOnline();
})();

// Ana süreç bir sayfaya gitmeyi isteyebilir (ör. bildirime tıklanınca Hatırlatıcılar)
window.krop.on('git', sayfa => { if (state.user && typeof sayfa === 'string' && PAGES[sayfa]) go(sayfa); });
