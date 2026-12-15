# Bilimsel sonuçlar — Behaviorguard 2.0

## Siber güvenlik sorusu

Bir oturum açıldıktan sonra hesabı kullanan kişinin etkileşim biçimi değişebilir. Behaviorguard, klavye ve fare özetlerinin önceki bir referanstan ne kadar saptığını inceler. Bu yaklaşım davranışsal biyometri alanına girer. Sapma bir inceleme sinyalidir. Uygulamada kimlik doğrulama JWT ile yürütülür ve araştırma puanı erişim veya oy kararına bağlanmaz.

## Ölçümler ve yöntemler

Sistem üç ortalama kullanır. Tuş basılı tutma süresi ve tuş vuruşları arası süre milisaniye, fare hareket hızı piksel/saniye cinsindendir. Geçerli sürelerin ve hızların toplamı ilgili örnek sayısına bölünür. Eksik ortalama için değer uydurulmaz. Sentetik karşılaştırmada eksik veya geçersiz gözlem bulunduğunda çift iki yöntem için de çıkarılır.

- **Sağlam istatistik** — Her özellik için gözlemin medyana mutlak uzaklığı hesaplanır. Normalleştirme ölçeği, 1,4826 × MAD, mutlak medyanın yüzde 20’si ve 1’in en büyüğüdür. MAD, medyana mutlak sapmaların medyanıdır. İkinci en büyük normalleştirilmiş sapma, üç ondalığa yuvarlandığında 3,5 veya üzerindeyse deneysel ret verilir.
- **Isolation Forest** — Öğrenme verileri StandardScaler ile standartlaştırılır. 128 ağaç ve 2026 model tohumu kullanılır. Rastgele bölmelerde daha kolay ayrılan gözlemler daha aykırı puanlanır. Öğrenme verisine uygulanan 0,1 kontaminasyon parametresi model ofsetini belirler. Gösterilen puan `-decision_function` değeridir. Kesin olarak sıfırdan büyük puan deneysel ret getirir. İki yöntemin puan ölçeği farklıdır.

## Deney tasarımı ve metrikler

804, 805 ve 806 tohumları sırasıyla öğrenme, doğrulama ve test verisini üretir. İki yöntem aynı 48 öğrenme referansını, doğrulamadaki 20 intra ve 20 inter denemeyi ve testteki 24 intra ve 24 inter denemeyi kullanır. Intra ve inter etiketleri sentetik üretici tarafından, skor hesaplanmadan önce belirlenir. Doğrulama ve test verisi standartlaştırma, model ayarı veya eşik seçimi için kullanılmaz.

**FAR** kabul edilen inter denemelerin oranıdır. **FRR** reddedilen intra denemelerin oranıdır. **EER**, eşikler boyunca bu iki eğrinin kesişiminden interpolasyonla tahmin edilir. Kesişimin hesaplanması uygulanan karar eşiklerini değiştirmez.

## Gözlenen sentetik sonuçlar

| Bölüm | Yöntem | FAR | FRR | EER | Deneme sayısı |
|---|---|---:|---:|---:|---|
| Doğrulama | Medyan/MAD | %95,0 | %0,0 | %0,0 | 40 |
| Doğrulama | Isolation Forest | %0,0 | %30,0 | %5,0 | 40 |
| Test | Medyan/MAD | %87,5 | %0,0 | %8,3 | 48 |
| Test | Isolation Forest | %0,0 | %33,3 | %4,2 | 48 |

Testte Isolation Forest 24 inter denemenin tamamını reddetti ve 24 intra denemenin 8’ini reddetti. Medyan/MAD 24 inter denemenin 21’ini kabul etti ve 24 intra denemenin tamamını kabul etti. Yöntemler aynı çalışma noktasına ayarlanmamıştır. Testte Isolation Forest FAR için yüzde 95 Wilson aralığı %0–13,8’dir. Gözlenen sıfır yanlış kabul, başka verilerde sıfır hata beklentisi oluşturmaz. EER aralıkları çiftler üzerinden 1.000 yeniden örneklemeli keşifsel bootstrap ile hesaplanır. Referans yeniden eğitilmediği için öğrenme belirsizliği bu aralıklara yansımaz. [Ayrıntılı tablo ve zaman ölçümleri](FINAL_TECHNICAL_AUDIT.md)

## Sınırlar ve araştırma yönü

Sonuçlar tek sentetik referansa ve seçilen üreticiye bağlıdır. İnsan çeşitliliği, cihaz değişiklikleri, zaman etkisi veya kasıtlı taklit ölçülmemiştir. Tarayıcı testleri arayüz ve erişim denetimini sınar. İnsanlara ait FAR, FRR, EER veya kimlik doğrulama doğruluğu ölçülmemiştir.

BG-RESEARCH-1 insan pilotundaki beş öğrenme oturumu için Isolation Forest durumu `INSUFFICIENT_TRAINING_DATA` olarak kalır. Gelecekte ayrı kurum onayı ve onamla, birden fazla güne yayılmış uygun oturumlar toplanmalı ve örneklem büyüklüğü hedeflenen belirsizliğe göre planlanmalıdır. Yöntemler ortak denemelerde karşılaştırılmalı, eşik seçimi doğrulamayla sınırlandırılmalı, bağımsız test yalnızca kararlar sabitlendikten sonra açılmalıdır.
