import { SONUCLAR, durum, siralama, eslestir, onerilenTur, ornekKur, puanYaz, ORNEK } from './core.mjs';

const $ = id => document.getElementById(id);
const ANAHTAR = 'isvicre-turnuva-v1';
const kacama = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let veri = { oyuncular: [], turlar: [], uyarilar: [] };

function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); } catch { /* özel pencere */ } }
function yukle() {
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR) || 'null');
    if (!Array.isArray(d?.oyuncular)) return false;
    const n = Math.min(64, d.oyuncular.length);
    const oyuncular = d.oyuncular.slice(0, n).map((o, i) => ({ ad: String(o.ad ?? `Oyuncu ${i + 1}`).slice(0, 30), reyting: Number.isInteger(o.reyting) && o.reyting >= 0 && o.reyting <= 4000 ? o.reyting : 1500 }));
    const gecerli = i => Number.isInteger(i) && i >= 0 && i < n;
    const turlar = (Array.isArray(d.turlar) ? d.turlar : []).slice(0, 30).map(t => (Array.isArray(t) ? t : []).filter(m => gecerli(m?.b) && (m.s === null || gecerli(m.s))).map(m => ({ b: m.b, s: m.s, sonuc: m.s === null ? '1-0' : SONUCLAR.includes(m.sonuc) ? m.sonuc : null })));
    veri = { oyuncular, turlar, uyarilar: Array.isArray(d.uyarilar) ? d.uyarilar.slice(0, turlar.length).map(u => String(u ?? '').slice(0, 200)) : [] };
    return true;
  } catch { return false; }
}
const ornekVeri = () => {
  const turlar = ornekKur();
  const e = eslestir(ORNEK.oyuncular, turlar);
  return { oyuncular: structuredClone(ORNEK.oyuncular), turlar: [...turlar, e.maclar], uyarilar: ['', '', '', ''] };
};

const ad = i => (i === null ? 'bay' : kacama(veri.oyuncular[i]?.ad ?? '?'));
const sonTur = () => veri.turlar.at(-1);
const turBitti = t => !t || t.every(m => m.sonuc);
const basladi = () => veri.turlar.length > 0;

// ---------- Oyuncular ----------
function oyuncuCiz() {
  const kilit = basladi();
  $('oyuncular').innerHTML = veri.oyuncular.map((o, i) => `<tr><td class="no">${i + 1}</td>
    <td><input class="ad" data-i="${i}" value="${kacama(o.ad)}" maxlength="30" aria-label="${i + 1}. oyuncunun adı"></td>
    <td><input class="rey" data-i="${i}" inputmode="numeric" value="${o.reyting}" ${kilit ? 'disabled' : ''} aria-label="${kacama(o.ad)} reytingi"></td>
    <td><button class="kucuk" data-sil="${i}" ${kilit ? 'disabled' : ''} aria-label="${kacama(o.ad)} sil">×</button></td></tr>`).join('');
  $('oyuncuEkle').disabled = kilit;
  $('oyuncuNot').textContent = kilit
    ? 'Turnuva başladı; oyuncu eklemek ya da reyting değiştirmek için turları silmen gerekir. Adlar her zaman değişebilir.'
    : `${veri.oyuncular.length} oyuncu için önerilen tur sayısı: ${onerilenTur(veri.oyuncular.length)}. Reyting, ilk turdaki sırayı belirler.`;
  $('oyuncular').querySelectorAll('input.ad').forEach(e => { e.oninput = () => { veri.oyuncular[+e.dataset.i].ad = e.value.trim() || `Oyuncu ${+e.dataset.i + 1}`; kaydet(); turnuvaCiz(); }; });
  $('oyuncular').querySelectorAll('input.rey').forEach(e => {
    e.oninput = () => {
      const v = Number(e.value), iyi = e.value.trim() !== '' && Number.isInteger(v) && v >= 0 && v <= 4000;
      e.classList.toggle('hatali', !iyi);
      if (iyi) { veri.oyuncular[+e.dataset.i].reyting = v; kaydet(); turnuvaCiz(); }
    };
  });
  $('oyuncular').querySelectorAll('[data-sil]').forEach(b => { b.onclick = () => { veri.oyuncular.splice(+b.dataset.sil, 1); kaydet(); ciz(); }; });
}
$('oyuncuEkle').onclick = () => { if (veri.oyuncular.length < 64) { veri.oyuncular.push({ ad: `Oyuncu ${veri.oyuncular.length + 1}`, reyting: 1500 }); kaydet(); ciz(); } };
$('ornek').onclick = () => { veri = ornekVeri(); kaydet(); ciz(); };
$('temizle').onclick = () => {
  if (!basladi() || confirm('Bütün turlar ve sonuçlar silinsin mi? Oyuncular kalır.')) { veri.turlar = []; veri.uyarilar = []; kaydet(); ciz(); }
};

// ---------- Turlar ----------
$('eslestir').onclick = () => {
  if (veri.oyuncular.length < 2 || !turBitti(sonTur())) return;
  const { maclar, tekrarVar, renkGevsedi } = eslestir(veri.oyuncular, veri.turlar);
  veri.turlar.push(maclar);
  veri.uyarilar.push(tekrarVar ? 'Başka yol kalmadığı için bu turda en az bir rövanş var.' : renkGevsedi ? 'Bu turda renk kuralı gevşetildi; bir oyuncu aynı renge 3 fazla düşebilir.' : '');
  kaydet(); ciz();
};
$('geriAl').onclick = () => { veri.turlar.pop(); veri.uyarilar.pop(); kaydet(); ciz(); };

function turnuvaCiz() {
  const n = veri.oyuncular.length, oneri = onerilenTur(n), k = veri.turlar.length;
  const sira = siralama(veri.oyuncular, veri.turlar.map(t => t.filter(m => m.sonuc)));
  const d = durum(veri.oyuncular, veri.turlar);
  const t = sonTur();
  const eksik = t ? t.filter(m => !m.sonuc).length : 0;

  // Özet
  const lider = sira.filter(o => o.yer === 1);
  $('ozet').innerHTML = `<h2>${k ? `${k}. tur${eksik ? ' oynanıyor' : ' bitti'}` : 'Turnuva başlamadı'}</h2>
    <div class="dev">${k && lider.length ? lider.map(o => kacama(o.ad)).join(' ve ') : `${n} oyuncu`} ${k && lider.length ? `<small>${puanYaz(lider[0].puan)} puanla önde</small>` : ''}</div>
    ${k && lider.length === 1 && sira[1] && sira[1].puan === lider[0].puan ? `<p class="not">${kacama(sira[1].ad)} ile puanlar eşit; öndelik Buchholz${sira[1].buchholz === lider[0].buchholz ? ' ve sonraki ölçüler' : ''} ile.</p>` : ''}
    <div class="kutular">
      <div><b>${k} / ${oneri}</b><span>tur (önerilen ${oneri})</span></div>
      <div><b>${eksik || '—'}</b><span>sonucu bekleyen masa</span></div>
      <div><b>${n % 2 ? 'var' : 'yok'}</b><span>bay (tek sayıda oyuncu)</span></div>
    </div>`;

  // Bu tur
  $('turBaslik').textContent = t ? `${k}. tur` : 'İlk tur';
  $('masalar').innerHTML = t
    ? (veri.uyarilar[k - 1] ? `<p class="uyari-satir">⚠️ ${kacama(veri.uyarilar[k - 1])}</p>` : '')
      + t.map((m, j) => m.s === null
        ? `<div class="masa bay"><span class="no">—</span><span class="b">${ad(m.b)}</span><span class="orta">bay · 1 puan</span><span></span></div>`
        : `<div class="masa${m.sonuc ? ' bitti' : ''}"><span class="no">${j + 1}</span>
          <span class="b"><i class="tas beyaz"></i>${ad(m.b)} <small>${puanYaz(puanOnce(d, m.b))}</small></span>
          <span class="orta">${SONUCLAR.map(s => `<button class="sonuc${m.sonuc === s ? ' secili' : ''}" data-j="${j}" data-s="${s}" aria-pressed="${m.sonuc === s}" aria-label="${ad(m.b)} – ${ad(m.s)}: ${s}">${s}</button>`).join('')}</span>
          <span class="s"><i class="tas siyah"></i>${ad(m.s)} <small>${puanYaz(puanOnce(d, m.s))}</small></span></div>`).join('')
    : `<p class="not">${n < 2 ? 'En az iki oyuncu ekle.' : '“Sonraki turu eşleştir”e basınca ilk tur eşleşmeleri çıkar.'}</p>`;
  $('masalar').querySelectorAll('button.sonuc').forEach(b => {
    b.onclick = () => { const m = t[+b.dataset.j]; m.sonuc = m.sonuc === b.dataset.s ? null : b.dataset.s; kaydet(); turnuvaCiz(); };
  });
  $('eslestir').disabled = n < 2 || !turBitti(t);
  $('eslestir').textContent = !turBitti(t) ? `${eksik} sonuç bekleniyor` : k >= oneri && k > 0 ? 'Bir tur daha eşleştir' : 'Sonraki turu eşleştir';
  $('geriAl').disabled = !k;

  // Sıralama
  const bitenler = veri.turlar.map(t => t.filter(m => m.sonuc));
  const dd = durum(veri.oyuncular, bitenler);
  $('siralama').innerHTML = `<thead><tr><th>Yer</th><th>Oyuncu</th><th>Puan</th><th>BH</th><th>BH−1</th><th>SB</th><th>G</th><th>Renk</th></tr></thead><tbody>`
    + sira.map(o => `<tr class="${o.yer === 1 && k ? 'lider' : ''}"><td>${o.yer}</td><td><b>${kacama(o.ad)}</b> <small>${o.reyting}</small>${o.bay ? ' <span class="rozet">bay</span>' : ''}</td>
      <td><b>${puanYaz(o.puan)}</b></td><td>${puanYaz(o.buchholz)}</td><td>${puanYaz(o.buchholzKesik)}</td><td>${sbYaz(o.sb)}</td><td>${o.galibiyet}</td>
      <td class="${Math.abs(dd[o.i].renk) >= 2 ? 'uyari' : ''}">${dd[o.i].renk > 0 ? '+' : ''}${dd[o.i].renk}</td></tr>`).join('') + '</tbody>';

  // Geçmiş
  $('gecmis').innerHTML = veri.turlar.length > 1
    ? veri.turlar.slice(0, -1).map((tur, i) => `<details${i === veri.turlar.length - 2 ? ' open' : ''}><summary>${i + 1}. tur</summary><ul>${tur.map(m => (m.s === null ? `<li>${ad(m.b)} <span class="not">bay</span></li>` : `<li>${ad(m.b)} <b>${m.sonuc}</b> ${ad(m.s)}</li>`)).join('')}</ul></details>`).reverse().join('')
    : '<p class="not">Biten turlar burada görünür.</p>';
}
// Bu turdan önceki puan (masada yanında yazar)
function puanOnce(d, i) {
  let p = d[i].puan;
  const t = sonTur(), m = t?.find(x => x.b === i || x.s === i);
  if (m?.sonuc) p -= m.sonuc === '½-½' ? 0.5 : (m.sonuc === '1-0') === (m.b === i) ? 1 : 0;
  return p;
}
const sbYaz = v => (Number.isInteger(v) ? String(v) : v.toLocaleString('tr-TR', { maximumFractionDigits: 2 }));

function ciz() { oyuncuCiz(); turnuvaCiz(); }

// ---------- Başlangıç ----------
if (new URLSearchParams(location.search).has('ornek') || !yukle()) veri = ornekVeri();
ciz();
