# ♟️ İsviçre Turnuvası

![İsviçre Turnuvası bilgisayarda](ekran.png)

![İsviçre Turnuvası telefonda](ekran-telefon.png)

Aklıma bu geldi: bir spor gününde ya da bir oyun turnuvasında herkesin herkesle oynamasına vakit yoktur, eleme usulü de oyuncuların çoğunu ilk turda eve gönderir. Satrançta ve e-sporda bunun için İsviçre sistemi kullanılır. Kimse elenmez; her turda puanı yakın olanlar eşleşir ve kimse aynı rakiple iki kez karşılaşmaz. Birkaç turda en iyiler öne çıkar. Ben bunun eşleştirmesini ve sıralamasını yapan bir araç yaptım.

## Ben nasıl kullanıyorum?

1. Klasörde `python3 -m http.server 8000` komutunu çalıştırıp tarayıcıda `http://localhost:8000` adresini açıyorum. (`?ornek` eklersem 10 oyunculu, 3 turu oynanmış uydurma bir turnuva açılıyor.)
2. **Oyuncular** kartına adları ve reytingleri yazıyorum. Reyting sadece ilk turun sırasını belirliyor. Sayfa oyuncu sayısına göre kaç tur oynanması gerektiğini söylüyor.
3. **Sonraki turu eşleştir**e basıyorum. Masalar çıkıyor: soldaki beyaz, sağdaki siyah, yanlarında o ana kadarki puanları.
4. Her masaya sonucu giriyorum: 1-0, ½-½ ya da 0-1. Yanlış bastığım sonuca bir daha basınca siliniyor. Bütün sonuçlar girilince düğme açılıyor ve sonraki turu eşleştirebiliyorum.
5. **Sıralama** tablosu puanı ve eşitlik bozma ölçülerini gösteriyor. **Geçmiş turlar** eski sonuçları tutuyor. **Son turu geri al** ile yanlış eşleştirilmiş bir turu silebiliyorum.

## Ben içeride ne yaptım?

- `core.mjs` eşleştirmeyi ve sıralamayı yapıyor, `app.mjs` sadece ekranı çiziyor.
- **Eşleştirme:**
  - Oyuncuları puana, eşitse reytinge göre sıralıyorum.
  - Aynı puandakilerin üst yarısı alt yarısıyla eşleşmeyi tercih ediyor. İlk turda 10 kişide 1–6, 2–7, 3–8 gibi.
  - Her oyuncu için rakip adaylarını önce puan farkına, sonra bu "yarı aşağıdaki" ideal rakibe uzaklığa göre sıralıyorum. Geri izlemeli bir aramayla herkesin bir rakibi olan ilk tam eşleştirmeyi buluyorum.
  - Bir oyuncu kendi grubunda oynamadığı kimse kalmadıysa kendiliğinden bir alt puan grubuna kayıyor.
- **Kurallar, sırasıyla:**
  1. Kimse aynı rakiple iki kez oynamaz.
  2. İkisi de aynı renge 2 fazla düşmüş iki oyuncu eşleşmez; yoksa birinin farkı 3'e çıkar.
  3. Bu ikisini birden sağlayan bir eşleştirme yoksa önce renk kuralını gevşetiyorum.
  4. O da yetmezse rövanşa izin veriyorum ve ekranda bunu açıkça yazıyorum.
- **Bay:** oyuncu sayısı tekse, daha önce bay almamış en alttaki oyuncu bay geçiyor ve 1 puan alıyor.
- **Renk:** daha çok siyahla oynamış olan beyaz alıyor. Eşitse son turda siyah olan beyaz alıyor; o da eşitse tur sırasına göre.
- **Eşitlik bozma:** sırasıyla puan, Buchholz (rakiplerin puan toplamı), Sonneborn-Berger (yenilen rakiplerin puanı + berabere kalınanların puanının yarısı), galibiyet sayısı. Bütün ölçüler eşitse oyuncular aynı yeri paylaşıyor. Bay, Buchholz'a rakip olarak girmiyor.

## Ben neyi sınadım?

Ben `node test.mjs` komutunu çalıştırdım. **15 kontrol** geçti.

- **İlk tur:** 8 kişide eşleşmeler 1–5, 2–6, 3–7, 4–8. 7 kişide bayı en alttaki alıyor.
- **Eşitlik bozma:** 4 oyunculu, 2 turluk küçük bir turnuvada Buchholz ve Sonneborn-Berger değerlerini elle hesapladım. Program birebir aynısını buldu.
- **500 rastgele turnuva:** 4 ile 30 oyuncu arası, önerilen sayıda ya da bir fazla tur. Sonuçları reytinge göre olasılıkla ürettim.
  - Her turda her oyuncu tam bir kez masada ya da bayda.
  - Kimse iki kez bay almıyor.
  - 500 turnuvanın 498'inde hiçbir oyuncunun beyaz–siyah farkı 2'yi geçmiyor.
  - Rövanş sadece 2 turda çıktı. İkisinde de kaba kuvvetle, rövanşsız bir eşleştirmenin gerçekten olmadığını doğruladım.
- **Hep güçlü kazanırsa:** 16 oyuncu ve 4 turda tam bir kişi 4/4 yapıyor, o da en yüksek reytingli oyuncu.
- **Örnek turnuva:** 3 turdan sonra Irmak ile Can 2½ puanla önde; Irmak Buchholz'la birinci. 4. turda bu ikisi karşılaşmıyor, çünkü 2. turda oynamışlar.

Denerken bulduklarım:

- **Renk dengesi yoktu:** ilk sürümde eşleştirici renklere hiç bakmıyordu. Rastgele testte bir oyuncu siyahtan 3 fazla beyazla oynadı. İkisi de aynı renge fazla düşmüş oyuncuları eşleştirmemeyi kural yaptım.
- **Rövanş kaçınılmaz olabiliyor:** kural eklendikten sonra 6 oyunculu bir turnuvanın 4. turunda rövanş çıktı. Önce hata sandım. Sonra baktım: 3 turdan sonra oynanmamış eşleşmeler iki ayrı üçlü grup kalıyordu ve üç kişilik bir grupta herkesi eşleştirmek imkânsız. Kod doğru davranıyordu, testim yanlıştı. Testi, rövanş çıkınca kaba kuvvetle başka yol olmadığını doğrulayacak şekilde değiştirdim.
- **Lider yazısı yanıltıcıydı:** iki oyuncu aynı puandayken sadece birinin adı "önde" diye yazıyordu. Altına "puanlar eşit; öndelik Buchholz ile" notunu ekledim.

Ben uygulamayı tarayıcıda da açtım:

- Sonuç girmeyi, bir sonucu tekrar basarak silmeyi ve bütün sonuçlar girilmeden eşleştirme düğmesinin kapalı kalmasını denedim.
- 5. turu eşleştirmeyi ve geri almayı, turnuva başlayınca oyuncu ekleme ve reytingin kilitlenmesini, isimdeki özel karakterlerin güvenle gösterilmesini de denedim.

Telefon boyutunda (375 piksel) sayfa yana taşmıyor.

Benim sınırlarım var:

- Bu, FIDE'nin Hollanda sisteminin bütün kuralları değil; sade bir hali. Resmî bir satranç turnuvası için onaylı bir eşleştirme programı kullanılmalı.
- "Aynı renk üç kez üst üste olmasın" kuralı yok; sadece toplam renk farkına bakıyorum.
- Geç katılan, turnuvadan çekilen ya da bir tur oynamayan oyuncu seçeneği yok.
- Örnekteki oyuncular ve sonuçlar uydurma.

## Ben bunları nereden öğrendim?

- İsviçre sistemi, puan gruplarında üst yarı–alt yarı eşleştirmesi, renk ve bay kuralları: FIDE Handbook, "Swiss Rules" ve "Dutch System" bölümlerinin genel fikri.
- Buchholz ve Sonneborn-Berger: FIDE Handbook, "Tie-Break Regulations".
- Bir grafta tam eşleştirme olmaması (tek sayıda düğümlü bileşen): graf kuramının temel sonuçlarından; örneğin Douglas West, *Introduction to Graph Theory*, eşleştirme bölümü.

## Ben bugünün kaynaklarına nasıl baktım?

Ben 28 Kasım 2026 saat 10.56 Türkiye vaktinde [Trends24 dünya listesine](https://trends24.in/) baktım. İlk sırada Tayland'daki bir televizyon kanalının oyuncularıyla yaptığı spor günü etiketi `#GMMTVStarlympics2026` vardı. Altıncı sırada da Japonca bir yayıncı oyun turnuvası finalinin etiketi gördüm. Benim fikrim buradan çıktı: kalabalık bir turnuvayı adil ve kısa nasıl oynatırım? Bu liste üçüncü taraf bir anlık görünümdür; bütün günün kesin en çok konuşulan konusu demem.

Ben aynı anda [GitHub Trending günlük listesine](https://github.com/trending?since=daily) baktım. Gördüğüm 16 repo arasında ilk sıradaki repo "bugün 1.608 yıldız" almıştı. Projeme zorla eklemedim. Bu liste bütün GitHub'ın kesin sıralaması değildir.

Ben [Reddit r/popular Top/Today listesine](https://www.reddit.com/r/popular/top/?t=day) de bakmak istedim ama ulaşamadım. 10.56'da denedim; Reddit boş liste döndürdü. Bu yüzden bugün Reddit'in ilk sırasını yazamıyorum.

Ben bu projeyi MIT lisansı ile paylaşıyorum.
