// İsviçre Turnuvası: her turda oyuncuları puanı yakın olanlarla eşleştirir, kimse aynı rakiple iki kez karşılaşmaz.
// Satranç ve e-spor turnuvalarında kullanılan sistemin sade bir hali (FIDE'nin Hollanda sisteminin tam kuralları değil).
//
// oyuncular: [{ ad, reyting }]  (dizideki sırası kimliği)
// turlar:    [[{ b: beyaz, s: siyah ya da null (bay), sonuc: '1-0' | '0-1' | '½-½' | null }]]

export const SONUCLAR = ['1-0', '½-½', '0-1'];
const puanlari = sonuc => (sonuc === '1-0' ? [1, 0] : sonuc === '0-1' ? [0, 1] : sonuc === '½-½' ? [0.5, 0.5] : [0, 0]);

// Her oyuncunun puanı, rakipleri, renkleri ve bay geçmişi
export function durum(oyuncular, turlar) {
  const d = oyuncular.map((o, i) => ({ i, ad: o.ad, reyting: o.reyting, puan: 0, rakipler: [], renk: 0, renkler: [], bay: 0, galibiyet: 0, maclar: [] }));
  for (const tur of turlar) {
    for (const m of tur) {
      if (m.s === null) {
        // Bay: maç oynanmadan 1 puan
        d[m.b].puan += 1; d[m.b].bay++; d[m.b].maclar.push({ rakip: null, puan: 1 });
        continue;
      }
      if (!m.sonuc) { d[m.b].rakipler.push(m.s); d[m.s].rakipler.push(m.b); d[m.b].renk++; d[m.s].renk--; d[m.b].renkler.push(1); d[m.s].renkler.push(-1); continue; }
      const [pb, ps] = puanlari(m.sonuc);
      d[m.b].puan += pb; d[m.s].puan += ps;
      d[m.b].rakipler.push(m.s); d[m.s].rakipler.push(m.b);
      d[m.b].renk++; d[m.s].renk--;
      d[m.b].renkler.push(1); d[m.s].renkler.push(-1);
      if (pb === 1) d[m.b].galibiyet++; if (ps === 1) d[m.s].galibiyet++;
      d[m.b].maclar.push({ rakip: m.s, puan: pb }); d[m.s].maclar.push({ rakip: m.b, puan: ps });
    }
  }
  return d;
}

// Eşitlik bozma: Buchholz (rakiplerin puan toplamı), en düşüğü atılmış Buchholz, Sonneborn-Berger
// (yenilen rakiplerin puanı + berabere kalınanların puanının yarısı). Bay rakip sayılmaz.
export function siralama(oyuncular, turlar) {
  const d = durum(oyuncular, turlar);
  for (const o of d) {
    const rp = o.maclar.filter(m => m.rakip !== null).map(m => d[m.rakip].puan);
    o.buchholz = rp.reduce((a, b) => a + b, 0);
    o.buchholzKesik = rp.length > 1 ? o.buchholz - Math.min(...rp) : o.buchholz;
    o.sb = o.maclar.filter(m => m.rakip !== null).reduce((a, m) => a + m.puan * d[m.rakip].puan, 0);
  }
  const sirali = d.slice().sort((a, b) => b.puan - a.puan || b.buchholz - a.buchholz || b.sb - a.sb || b.galibiyet - a.galibiyet || b.reyting - a.reyting || a.i - b.i);
  // Yer: bütün ölçüler eşitse aynı yer
  sirali.forEach((o, k) => {
    const onceki = sirali[k - 1];
    o.yer = onceki && onceki.puan === o.puan && onceki.buchholz === o.buchholz && onceki.sb === o.sb && onceki.galibiyet === o.galibiyet ? onceki.yer : k + 1;
  });
  return sirali;
}

// Sıra: puan, sonra reyting (eşleştirme bu sırayla yapılır)
function eslestirmeSirasi(d) { return d.slice().sort((a, b) => b.puan - a.puan || b.reyting - a.reyting || a.i - b.i); }

// Yeni tur eşleştirmesi. Dönüş: { maclar, tekrarVar } — tekrarVar: başka yol kalmadığı için bir rövanş gerekti
export function eslestir(oyuncular, turlar) {
  const d = durum(oyuncular, turlar);
  let liste = eslestirmeSirasi(d);
  const maclar = [];

  // Tek sayıdaysa: bay, daha önce bay almamış en alttaki oyuncuya
  if (liste.length % 2 === 1) {
    const aday = [...liste].reverse().find(o => o.bay === 0) ?? liste[liste.length - 1];
    maclar.push({ b: aday.i, s: null, sonuc: '1-0' });
    liste = liste.filter(o => o !== aday);
  }

  // Puan gruplarında "üst yarı alt yarıyla" tercihi: her oyuncu için gruptaki konumu
  const gruplar = new Map();
  for (const o of liste) { if (!gruplar.has(o.puan)) gruplar.set(o.puan, []); gruplar.get(o.puan).push(o); }
  const konum = new Map(), grupBoyu = new Map();
  for (const g of gruplar.values()) g.forEach((o, k) => { konum.set(o.i, k); grupBoyu.set(o.i, g.length); });

  const oynadi = (a, b) => a.rakipler.includes(b.i);
  // Renk kuralı: ikisi de aynı renge 2 fazla düşmüşse birinin farkı 3'e çıkar; bunu (mümkünse) hiç kurmam
  const renkUyar = (a, b) => !(a.renk >= 2 && b.renk >= 2) && !(a.renk <= -2 && b.renk <= -2);
  const tercih = (a, b) => {
    // Önce puan farkı küçük olsun; aynı gruptaysa a'nın ideal rakibi grubun yarısı kadar aşağıdaki
    const fark = Math.abs(a.puan - b.puan);
    const ideal = konum.get(a.i) + Math.floor(grupBoyu.get(a.i) / 2);
    const sapma = a.puan === b.puan ? Math.abs(konum.get(b.i) - ideal) : 0;
    return fark * 1000 + sapma;
  };

  let deneme = 0;
  const SINIR = 200000;
  function ara(kalan, izinTekrar, renkSart) {
    if (!kalan.length) return [];
    if (++deneme > SINIR) return null;
    const [a, ...digerleri] = kalan;
    const adaylar = digerleri.filter(b => (izinTekrar || !oynadi(a, b)) && (!renkSart || renkUyar(a, b))).sort((x, y) => tercih(a, x) - tercih(a, y));
    for (const b of adaylar) {
      const devam = ara(digerleri.filter(o => o !== b), izinTekrar, renkSart);
      if (devam) return [[a, b], ...devam];
    }
    return null;
  }
  // Önce rövanşsız ve renk kuralına uygun; olmazsa renk kuralını, en son rövanş yasağını gevşetirim
  let ciftler = null, tekrarVar = false, renkGevsedi = false;
  for (const [izin, renk] of [[false, true], [false, false], [true, false]]) {
    deneme = 0;
    ciftler = ara(liste, izin, renk);
    if (ciftler) { tekrarVar = izin; renkGevsedi = !renk; break; }
  }

  const turNo = turlar.length;
  for (const [a, b] of ciftler) maclar.unshift(renkVer(a, b, turNo));
  // Masaları üst sıralardan başlat: önce puanı yüksek olan masa
  const p = new Map(d.map(o => [o.i, o.puan]));
  maclar.sort((x, y) => (x.s === null) - (y.s === null) || Math.max(p.get(y.b), p.get(y.s) ?? 0) - Math.max(p.get(x.b), p.get(x.s) ?? 0));
  return { maclar, tekrarVar, renkGevsedi };
}

// Renk: daha çok siyah almış olan beyaz alır; eşitse son turda siyah olan beyaz alır; o da eşitse üstteki oyuncu tek turlarda beyaz
export function renkVer(a, b, turNo) {
  const beyazA = () => ({ b: a.i, s: b.i, sonuc: null });
  const beyazB = () => ({ b: b.i, s: a.i, sonuc: null });
  if (a.renk !== b.renk) return a.renk < b.renk ? beyazA() : beyazB();
  const sa = a.renkler.at(-1) ?? 0, sb = b.renkler.at(-1) ?? 0;
  if (sa !== sb) return sa < sb ? beyazA() : beyazB();
  return turNo % 2 === 0 ? beyazA() : beyazB();
}

export const onerilenTur = n => (n < 2 ? 0 : Math.ceil(Math.log2(n)));

// ---------- Uydurma örnek: 10 oyunculu bir spor günü turnuvası, 3 tur oynanmış ----------
export const ORNEK = {
  oyuncular: [
    { ad: 'Arda', reyting: 1850 }, { ad: 'Beril', reyting: 1820 }, { ad: 'Can', reyting: 1790 }, { ad: 'Deniz', reyting: 1750 },
    { ad: 'Elif', reyting: 1720 }, { ad: 'Furkan', reyting: 1690 }, { ad: 'Gizem', reyting: 1650 }, { ad: 'Hakan', reyting: 1600 },
    { ad: 'Irmak', reyting: 1560 }, { ad: 'Kerem', reyting: 1500 },
  ],
  // Her tur için sonuçlar, eşleştirmeden sonra masa sırasıyla
  sonuclar: [
    ['1-0', '0-1', '1-0', '½-½', '1-0'],
    ['½-½', '1-0', '0-1', '1-0', '1-0'],
    ['1-0', '0-1', '½-½', '1-0', '0-1'],
  ],
};
// Örneği eşleştiriciyle kurar: her tur eşleştir, sonra sonuçları yaz
export function ornekKur(o = ORNEK) {
  const turlar = [];
  for (const s of o.sonuclar) {
    const { maclar } = eslestir(o.oyuncular, turlar);
    let k = 0;
    turlar.push(maclar.map(m => (m.s === null ? m : { ...m, sonuc: s[k++] })));
  }
  return turlar;
}

export const puanYaz = p => (p % 1 ? `${Math.floor(p) || ''}½` : String(p));
