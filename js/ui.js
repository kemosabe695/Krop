/* Ortak arayüz yardımcıları: sayı biçimleri, pencere (dialog), basit SVG grafikler. */
'use strict';
const fmt = (v, d = 0) => (v == null || isNaN(v)) ? '—' : Number(v).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
const TL = v => fmt(Math.round(v)) + ' TL';
const previewNote = () => ORNEK_ACIK ? '<span class="preview-note">Önizleme · örnek veriler</span>' : GERCEK_SAYFALAR.has(state.page) ? '' : '<span class="preview-note">Önizleme</span>';
const head = (title, sub, actions, preview = true) => `
  <header class="page-head row">
    <div><h1>${esc(title)}${preview ? previewNote() : ''}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
    ${actions ? `<div class="actions">${actions}</div>` : ''}
  </header>`;
// Veri yokken sayfanın gövdesi: simge, başlık, kısa açıklama ve ilk adım düğmeleri.
const bosDurum = (ikon, baslik, metin, dugmeler = '') => `
  <div class="panel bos-durum">
    <div class="bos-ico">${icon(ikon)}</div>
    <h2>${esc(baslik)}</h2><p>${esc(metin)}</p>
    ${dugmeler ? `<div class="bos-dug">${dugmeler}</div>` : ''}
  </div>`;
const soon = msg => toast(msg || 'Bu özellik sonraki adımda çalışır hale gelecek.');

function openModal({ title, body, ok = 'Kaydet', onOk }) {
  const d = document.createElement('dialog');
  d.className = 'modal';
  d.innerHTML = `
    <div class="modal-head"><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-x aria-label="Kapat">✕</button></div>
    <form method="dialog" class="modal-body">${body}</form>
    <div class="modal-foot"><button type="button" class="btn ghost" data-x>Vazgeç</button><button type="button" class="btn" data-ok>${esc(ok)}</button></div>`;
  document.body.appendChild(d);
  d.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) d.close();
    if (e.target.closest('[data-ok]')) { if (!onOk || onOk(d) !== false) d.close(); }
  });
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return d;
}

// Çubuk grafik: series = [{ ad, renk, values }], labels = x etiketleri
function barChart({ labels, series, h = 260, W = 520, fmtY = v => fmt(v) }) {
  const pad = { l: 46, r: 8, t: 10, b: 24 }, iw = W - pad.l - pad.r, ih = h - pad.t - pad.b;
  const max = Math.max(1, ...series.flatMap(s => s.values)) * 1.1;
  const gw = iw / labels.length, bw = Math.min(18, (gw - 8) / series.length);
  const ticks = [0, .25, .5, .75, 1].map(f => f * max);
  let g = ticks.map(t => { const y = pad.t + ih - t / max * ih; return `<line class="axis" x1="${pad.l}" x2="${W - pad.r}" y1="${y}" y2="${y}" stroke-dasharray="${t ? '2 4' : ''}"/><text class="lbl" x="${pad.l - 6}" y="${y + 4}" text-anchor="end">${fmtY(t)}</text>`; }).join('');
  labels.forEach((lb, i) => {
    const x0 = pad.l + i * gw + (gw - bw * series.length) / 2;
    series.forEach((s, j) => {
      const v = s.values[i] || 0, bh = v / max * ih;
      g += `<rect x="${x0 + j * bw}" y="${pad.t + ih - bh}" width="${bw - 2}" height="${bh}" rx="3" fill="${s.renk}"><title>${esc(lb)} ${esc(s.ad)}: ${fmtY(v)}</title></rect>`;
    });
    g += `<text class="lbl" x="${pad.l + i * gw + gw / 2}" y="${h - 6}" text-anchor="middle">${esc(lb)}</text>`;
  });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${h}" role="img">${g}</svg>
    ${series.length > 1 ? `<div class="legend">${series.map(s => `<span><i style="background:${s.renk}"></i>${esc(s.ad)}</span>`).join('')}</div>` : ''}</div>`;
}

// Çizgi + çubuk karışık: sıcaklık çizgisi (sol eksen), yağış çubuğu (sağ eksen)
function tempRainChart({ labels, tmax, tmin, rain, h = 280, W = 1040, step }) {
  const pad = { l: 36, r: 36, t: 12, b: 24 }, iw = W - pad.l - pad.r, ih = h - pad.t - pad.b;
  const lo = Math.floor(Math.min(...tmin) / 5) * 5, hi = Math.ceil(Math.max(...tmax) / 5) * 5, rmax = Math.max(10, ...rain) * 1.2;
  const X = i => pad.l + (i + .5) * iw / labels.length, Y = t => pad.t + ih - (t - lo) / (hi - lo) * ih, R = r => r / rmax * ih;
  let g = '';
  for (let t = lo; t <= hi; t += 5) g += `<line class="axis" x1="${pad.l}" x2="${W - pad.r}" y1="${Y(t)}" y2="${Y(t)}" stroke-dasharray="${t === 0 ? '' : '2 4'}"/><text class="lbl" x="${pad.l - 6}" y="${Y(t) + 4}" text-anchor="end">${t}°</text>`;
  const bw = Math.max(2, Math.min(14, iw / labels.length * .6));
  rain.forEach((r, i) => { if (r > 0) g += `<rect x="${X(i) - bw / 2}" y="${pad.t + ih - R(r)}" width="${bw}" height="${R(r)}" rx="2" fill="#5aa0d8" opacity=".75"><title>${esc(labels[i])}: ${fmt(r, 1)} mm</title></rect>`; });
  const line = (arr, c) => `<polyline fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" points="${arr.map((t, i) => X(i) + ',' + Y(t)).join(' ')}"/>`;
  g += line(tmax, '#e8b04a') + line(tmin, '#7fb7e6');
  step = step || Math.max(1, Math.ceil(labels.length / 10));
  labels.forEach((lb, i) => { if (i % step === 0) g += `<text class="lbl" x="${X(i)}" y="${h - 6}" text-anchor="middle">${esc(lb)}</text>`; });
  g += `<text class="lbl" x="${W - pad.r + 6}" y="${pad.t + ih + 4}">mm</text><text class="lbl" x="${W - pad.r + 6}" y="${pad.t + 10}">${Math.round(rmax)}</text>`;
  return `<div class="chart"><svg viewBox="0 0 ${W} ${h}" role="img">${g}</svg>
    <div class="legend"><span><i style="background:#e8b04a"></i>En yüksek</span><span><i style="background:#7fb7e6"></i>En düşük</span><span><i style="background:#5aa0d8"></i>Yağış</span></div></div>`;
}

// Toprak değeri durumu: düşük / yeterli / yüksek; boşsa "Girilmedi"
function toprakDurum(v, lo, hi, ortalama) {
  if (v == null || v === '') return ortalama != null ? '<span class="badge none">İl ortalaması</span>' : '<span class="badge none">Hesaba katılmaz</span>';
  if (lo != null && v < lo) return '<span class="badge low">Düşük</span>';
  if (hi != null && v > hi) return '<span class="badge high">Yüksek</span>';
  if (lo == null && hi == null) return '';
  return '<span class="badge ok">Yeterli</span>';
}
const sayiTR = v => v == null ? '' : Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
