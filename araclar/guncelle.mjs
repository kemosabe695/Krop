// Her gün GitHub tarafından çalıştırılır: borsa ve hal fiyatlarını toplayıp veri/fiyatlar.json'a yazar.
import fs from 'fs'; import { createRequire } from 'module';
const fiyat = createRequire(import.meta.url)('./fiyat.js');
const r = await fiyat.getir({ fetch }, null);
if (r.ok) { fs.mkdirSync('veri', { recursive: true }); fs.writeFileSync('veri/fiyatlar.json', JSON.stringify(r)); console.log(Object.keys(r.fiyatlar).length, 'ürün'); }
else { console.log('Fiyat alınamadı; eski dosya kalıyor.'); }
