// Telefon: açılır menü ve "Ana ekrana ekle"
'use strict';
(function () {
  const tb = document.getElementById('titlebar');
  const b = document.createElement('button');
  b.id = 'menu-btn'; b.type = 'button'; b.setAttribute('aria-label', 'Menü');
  b.innerHTML = '<svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  tb.insertBefore(b, tb.firstChild);
  const perde = document.createElement('div'); perde.id = 'menu-perde'; document.body.appendChild(perde);
  const kapat = () => document.body.classList.remove('menu-acik');
  b.addEventListener('click', () => { if (!document.getElementById('screen-app').hidden) document.body.classList.toggle('menu-acik'); });
  perde.addEventListener('click', kapat);
  document.getElementById('sidebar').addEventListener('click', e => { if (e.target.closest('.nav-item, #me')) setTimeout(kapat, 60); });
  // İçerik değişince en üste kaydır
  new MutationObserver(() => kapat()).observe(document.getElementById('content'), { childList: true });

  // Çevrimdışı çalışma ve ana ekrana ekleme için
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  const yuklu = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let istem = null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function goster(metin, dugme) {
    if (yuklu || document.getElementById('ana-ekran')) return;
    try { if (localStorage.getItem('kropplus.anaEkranKapali')) return; } catch (e) {}
    const d = document.createElement('div'); d.id = 'ana-ekran';
    d.innerHTML = `<span class="logo-mark"></span><div><b>Krop+'ı ana ekrana ekle</b>${metin}</div>${dugme ? '<button class="btn" type="button">Ekle</button>' : ''}<button class="kapat" type="button" aria-label="Kapat">×</button>`;
    document.body.appendChild(d);
    d.querySelector('.kapat').addEventListener('click', () => { d.remove(); try { localStorage.setItem('kropplus.anaEkranKapali', '1'); } catch (e) {} });
    const ek = d.querySelector('.btn');
    if (ek) ek.addEventListener('click', async () => { if (!istem) return; istem.prompt(); await istem.userChoice.catch(() => {}); istem = null; d.remove(); });
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); istem = e; goster('Uygulama gibi tam ekran açılır.', true); });
  if (ios) setTimeout(() => goster('Safari\'de alttaki <b style="display:inline">Paylaş</b> düğmesine, sonra <b style="display:inline">Ana Ekrana Ekle</b>\'ye dokun.', false), 2500);
})();
