import assert from 'node:assert/strict';
import { durum, siralama, eslestir, renkVer, onerilenTur, ornekKur, puanYaz, ORNEK } from './core.mjs';

let sayac = 0;
const kontrol = (ad, fn) => { try { fn(); sayac++; } catch (e) { console.error('✗ ' + ad); throw e; } };
const oyuncular = n => Array.from({ length: n }, (_, i) => ({ ad: 'O' + (i + 1), reyting: 2000 - i * 10 }));

// ---------- İlk tur ----------
kontrol('İlk tur: üst yarı alt yarıyla (1–4, 2–5, 3–6 gibi)', () => {
  const { maclar } = eslestir(oyuncular(8), []);
  const ciftler = maclar.map(m => [m.b, m.s].sort((a, b) => a - b).join('-')).sort();
  assert.deepEqual(ciftler, ['0-4', '1-5', '2-6', '3-7']);
});
kontrol('Tek sayıda oyuncu: bay en alttakine', () => {
  const { maclar } = eslestir(oyuncular(7), []);
  const bay = maclar.filter(m => m.s === null);
  assert.equal(bay.length, 1);
  assert.equal(bay[0].b, 6);
});
kontrol('İki oyuncu: tek maç', () => assert.equal(eslestir(oyuncular(2), []).maclar.length, 1));

// ---------- Puan ve eşitlik bozma ----------
// 4 oyuncu, 2 tur: T1 A–B 1-0, C–D ½-½; T2 A–C 1-0, D–B 1-0
const P4 = oyuncular(4);
const T4 = [
  [{ b: 0, s: 1, sonuc: '1-0' }, { b: 2, s: 3, sonuc: '½-½' }],
  [{ b: 0, s: 2, sonuc: '1-0' }, { b: 3, s: 1, sonuc: '1-0' }],
];
kontrol('Puanlar', () => assert.deepEqual(durum(P4, T4).map(o => o.puan), [2, 0, 0.5, 1.5]));
kontrol('Buchholz ve Sonneborn-Berger elle hesaplanan değerlerle aynı', () => {
  const s = Object.fromEntries(siralama(P4, T4).map(o => [o.ad, [o.buchholz, o.sb]]));
  // A: rakipler B(0) + C(½) = ½; SB = 0 + ½ = ½
  // D: rakipler C(½) + B(0) = ½; SB = ½·½ + 1·0 = ¼
  // C: rakipler D(1½) + A(2) = 3½; SB = ½·1½ = ¾
  // B: rakipler A(2) + D(1½) = 3½; SB = 0
  assert.deepEqual(s, { O1: [0.5, 0.5], O4: [0.5, 0.25], O3: [3.5, 0.75], O2: [3.5, 0] });
});
kontrol('Sıralama: puan, sonra Buchholz', () => assert.deepEqual(siralama(P4, T4).map(o => o.ad), ['O1', 'O4', 'O3', 'O2']));
kontrol('Bay 1 puan verir ama Buchholz’a rakip olarak girmez', () => {
  const t = [[{ b: 0, s: 1, sonuc: '0-1' }, { b: 2, s: null, sonuc: '1-0' }]];
  const d = siralama(oyuncular(3), t);
  const c = d.find(o => o.ad === 'O3');
  assert.equal(c.puan, 1); assert.equal(c.buchholz, 0); assert.equal(c.bay, 1);
});
kontrol('Aynı her şeyde aynı yer', () => {
  const t = [[{ b: 0, s: 1, sonuc: '½-½' }, { b: 2, s: 3, sonuc: '½-½' }]];
  const s = siralama(oyuncular(4), t);
  assert.ok(s.every(o => o.yer === 1));
});

// ---------- Renk ----------
kontrol('Renk: çok siyah alan beyaz alır, sonra son tur, sonra tur sırası', () => {
  const o = (i, renk, renkler) => ({ i, renk, renkler });
  assert.equal(renkVer(o(0, 1, [1]), o(1, -1, [-1]), 1).b, 1);
  assert.equal(renkVer(o(0, 0, [1, -1]), o(1, 0, [-1, 1]), 2).b, 0);
  assert.equal(renkVer(o(0, 0, []), o(1, 0, []), 0).b, 0);
  assert.equal(renkVer(o(0, 0, []), o(1, 0, []), 1).b, 1);
});

// ---------- Rastgele turnuvalar ----------
function rastgele(tohum) { let s = tohum; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
// Kaba kuvvet: rövanşsız bir tam eşleştirme var mı? (sadece küçük gruplar için)
function rovanssizVarMi(kisiler, oynadilar) {
  if (!kisiler.length) return true;
  const [a, ...kalan] = kisiler;
  return kalan.some(b => !oynadilar(a, b) && rovanssizVarMi(kalan.filter(x => x !== b), oynadilar));
}
kontrol('500 rastgele turnuva: herkes her turda tam bir kez, kimse iki bay almaz; rövanş sadece başka yol yokken', () => {
  const r = rastgele(31);
  let rovans = 0, renkGevsek = 0, renkSayilan = 0;
  for (let k = 0; k < 500; k++) {
    const n = 4 + Math.floor(r() * 27);
    const P = oyuncular(n);
    const turSayisi = onerilenTur(n) + Math.floor(r() * 2);
    const turlar = [];
    let gevsedi = false;
    for (let t = 0; t < turSayisi; t++) {
      const onceki = durum(P, turlar);
      const { maclar, tekrarVar, renkGevsedi } = eslestir(P, turlar);
      if (renkGevsedi) { gevsedi = true; renkGevsek++; }
      if (tekrarVar) {
        rovans++;
        // Bay alan çıkarılınca kalanlar için rövanşsız eşleştirme gerçekten yok mu?
        const bay = maclar.find(m => m.s === null)?.b;
        const kisiler = onceki.filter(o => o.i !== bay);
        assert.ok(kisiler.length <= 14, `turnuva ${k}: büyük grupta rövanş`);
        assert.equal(rovanssizVarMi(kisiler, (a, b) => a.rakipler.includes(b.i)), false, `turnuva ${k} tur ${t}: gereksiz rövanş`);
      }
      const goren = maclar.flatMap(m => (m.s === null ? [m.b] : [m.b, m.s])).sort((a, b) => a - b);
      assert.deepEqual(goren, Array.from({ length: n }, (_, i) => i), `turnuva ${k} tur ${t}`);
      // Reytingi yüksek olan genelde kazansın
      turlar.push(maclar.map(m => {
        if (m.s === null) return m;
        const fark = (P[m.b].reyting - P[m.s].reyting) / 400;
        const beklenen = 1 / (1 + 10 ** -fark);
        const x = r();
        return { ...m, sonuc: x < beklenen * 0.85 ? '1-0' : x < beklenen * 0.85 + 0.15 ? '½-½' : '0-1' };
      }));
    }
    const d = durum(P, turlar);
    for (const o of d) assert.ok(o.bay <= 1, `turnuva ${k}: iki bay`);
    if (!gevsedi) {
      renkSayilan++;
      for (const o of d) assert.ok(Math.abs(o.renk) <= 2, `turnuva ${k}: ${o.ad} renk ${o.renk}`);
    }
  }
  console.log(`  (500 turnuvada ${rovans} kez rövanş kaçınılmazdı, ${renkGevsek} kez renk kuralı gevşedi; ${renkSayilan} turnuvada renk farkı hep en fazla 2)`);
  assert.ok(renkSayilan > 450);
});
kontrol('Hep güçlü kazanırsa 16 oyuncu ve 4 turda tek bir 4/4 çıkar: en güçlü', () => {
  const P = oyuncular(16), turlar = [];
  for (let t = 0; t < 4; t++) {
    const { maclar } = eslestir(P, turlar);
    turlar.push(maclar.map(m => ({ ...m, sonuc: m.b < m.s ? '1-0' : '0-1' })));
  }
  const s = siralama(P, turlar);
  assert.equal(s.filter(o => o.puan === 4).length, 1);
  assert.equal(s[0].ad, 'O1');
});
kontrol('Önerilen tur sayısı', () => assert.deepEqual([2, 8, 9, 16, 17, 100].map(onerilenTur), [1, 3, 4, 4, 5, 7]));

// ---------- Örnek ----------
kontrol('Örnek: 3 tur, rövanş yok; Irmak ve Can 2½ ile önde, Irmak Buchholz’la birinci', () => {
  const t = ornekKur();
  const s = siralama(ORNEK.oyuncular, t);
  assert.deepEqual(s.slice(0, 2).map(o => [o.ad, o.puan, o.buchholz]), [['Irmak', 2.5, 5], ['Can', 2.5, 4.5]]);
  const d = durum(ORNEK.oyuncular, t);
  assert.ok(d.every(o => new Set(o.rakipler).size === o.rakipler.length));
});
kontrol('Örnek: 4. turda Irmak–Can karşılaşmaz (2. turda oynadılar)', () => {
  const t = ornekKur();
  const { maclar } = eslestir(ORNEK.oyuncular, t);
  const irmak = ORNEK.oyuncular.findIndex(o => o.ad === 'Irmak'), can = ORNEK.oyuncular.findIndex(o => o.ad === 'Can');
  assert.ok(!maclar.some(m => (m.b === irmak && m.s === can) || (m.b === can && m.s === irmak)));
});

kontrol('Puan yazma', () => assert.deepEqual([0, 0.5, 2, 2.5].map(puanYaz), ['0', '½', '2', '2½']));

console.log(`${sayac} kontrol geçti.`);
