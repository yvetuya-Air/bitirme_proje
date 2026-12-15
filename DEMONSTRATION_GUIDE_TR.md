# Savunma gösterim kılavuzu — Behaviorguard 2.0

## Hazırlık

PowerShell’de `Behaviorguard` klasöründen şu komutu çalıştırın:

```powershell
.\start-behaviorguard.ps1 -DefenseDemo
```

Başlatıcı FastAPI ve Vite’ı varsayılan olarak 18001 ve 15173 numaralı yerel portlarda açar. Gerekirse `-ApiPort 18002 -WebPort 15174` ile ayrı portlar seçin. Mevcut bir servisi kapatmaya gerek yoktur. Başlatıcı bu sunum için ayrı bir SQLite veritabanı, geçici bir JWT anahtarı ve `defense_demo` hesabı üretir. Konsolda yalnızca geçici hesabın parolası gösterilir. Sunum ekranını paylaşmadan önce giriş yapın. Bu parola başka bir sistemde kullanılmamalıdır.

Geçici ortamda gönüllü araştırma için veri toplama engellenir. Sunum sırasında canlı veri toplama başlatmayın. Komutu `Ctrl+C` ile durdurduğunuzda sunum servisleri durur ve geçici veritabanı silinir. Teknik kontrol için `-DefenseDemo -CheckOnly` seçeneği giriş bilgilerini göstermeden sentetik uçları kontrol eder.

## Gösterim sırası

1. **Uygulamayı tanıtın.** Giriş ekranını ve kontrol panelini gösterin. JWT’nin oturum erişimini doğruladığını, davranış puanının giriş veya oy kararına bağlanmadığını açıklayın.
2. **Ölçümü açıklayın.** Klavye ve fare ekranlarında alanları gösterin. Tuş basılı tutma süresi ve vuruş aralığı milisaniye, fare hızı piksel/saniye cinsindendir. Toplam ve adetlerden ortalama elde edilir. Bu adımda toplama düğmelerine basmayın.
3. **Referans profilini gösterin.** **Démonstration** menüsünden veri kaynağı uyarısını gösterin ve **Rejouer depuis le début** seçeneğini kullanın. İlk oturumda fare ölçümü eksiktir. Ardından beş düzenli oturum öğrenmeyi gösterir.
4. **Sentetik senaryoları çalıştırın.** Düzenli, hızlı ve yavaş/düzensiz örnekleri seçin. Tarihçe grafiklerinden üç ortalamayı, karar tablosundan medyanı, MAD’ı, ölçeği ve 3,5 eşiğine ulaşan özellikleri gösterin.
5. **İki yöntemin kararlarını karşılaştırın.** **Comparaison des modèles** sayfasında sentetik test bölümünü seçin. İki yöntemin aynı gözlemi ve aynı 48 öğrenme vektörünü kullandığını belirtin. Bir gözlem seçip sayısal puanların ayrı ölçeklerde olduğunu gösterin. Bu bankanın dokuz oturumlu DEMO dizisinden ayrı bir sentetik veri seti olduğunu açıklayın.
6. **Grafikleri ve hata oranlarını sunun.** Karışıklık matrisinde gerçek etiket satırlarını, 24 intra ve 24 inter denemeyi, FAR, FRR ve EER’yi gösterin. EER için yapılan eşik taraması karar eşiğini değiştirmez. Zamanları gösterirken tek çalıştırmanın donanım ve yük koşullarına bağlı olduğunu belirtin.
7. **Sınırları açıklayın.** Sentetik etiketler insan davranışı değildir. İnsan protokolündeki beş öğrenme oturumu için Isolation Forest durumu `INSUFFICIENT_TRAINING_DATA` olarak gösterilir. Gönüllü veri toplama ve biyometrik doğruluk değerlendirmesi bu sunumun kapsamı dışındadır.

Sonuç tablosu için [Bilimsel sonuçlar](SCIENTIFIC_RESULTS_TR.md), sorular için [İki dilli jüri notları](DEFENSE_QUESTIONS_TR_FR.md).

