# Behaviorguard 2.0 pilot çalışma önerisi

**Belge durumu — Danışman incelemesine sunulan taslak. Kurumsal onay bekleniyor.**  
**Protokol sürümü** BG-RESEARCH-1

| İdari bilgi | Durum |
|---|---|
| Kurum, araştırma sorumlusu ve akademik danışman | À compléter |
| Katılımcı iletişim kanalı | À compléter |
| Kurumsal inceleme mercii, karar tarihi ve referansı | À compléter |
| Hedef örneklem, katılım ölçütleri, uygulama takvimi ve veri toplama bitiş tarihi | À compléter |

## Amaç ve araştırma sorusu

Bu yerel uygulanabilirlik çalışması, sabit bir klavye ve fare görevi sırasında aynı kişiye ait oturumlarla farklı kişilere ait oturumların sapma puanlarının ne ölçüde ayrıştığını inceler. Araştırma modu giriş, oy verme veya güvenlik kararı üretmez. Çalışma, daha önce görülmemiş kimliklere genellemeyi, kimlik doğruluğunu veya taklit girişimlerine dayanıklılığı değerlendirmez.

## Uygulama

Katılımcılar gönüllü olarak, kendilerine ayrılmış ve gerçek ad içermeyen hesaplarla katılır. Her oturumda ekranda gösterilen aynı Fransızca cümleyi yazar ve altı fare hedefini aynı sırada tıklarlar. Mümkünse oturumlar en az iki güne yayılır. Donanım, klavye düzeni, fare hassasiyeti, tarayıcı ve pencere boyutu olabildiğince sabit tutulur. Her oturumda her görev bir kez uygulanır. Eksik ölçüm varsa ilgili görev tamamlanır.

| Oturum | Veri bölümü | İşlev |
|---|---|---|
| 1–5 | Öğrenme | Kişisel referansın oluşturulması |
| 6 | Doğrulama | Yöntem ve veri kalitesinin incelenmesi |
| 7 | Test | Sabit kurallarla nihai değerlendirme |

Sunucu sırayı belirler ve aynı anda yalnızca bir oturumu açık tutar. Bir oturumun kapatılması için en az beş tuş basılı tutma süresi, beş tuş vuruşları arası süre ve beş fare hareket hızı ölçümü gerekir. Kapatılmayan veya ölçüm koşullarını karşılamayan oturumlar değerlendirme dışı kalır. Uygunluk ve dışlama kuralları, hedef örneklem ve veri toplama bitişi katılım başlamadan önce kesinleştirilir. Ayrıntılar **À compléter**.

## Analiz planı

Kişisel referans yalnızca beş uygun öğrenme oturumundan oluşturulur. Üç özelliğin mutlak sapmaları kişisel medyanlarına göre, ölçek olarak medyan mutlak sapmanın 1,4826 katı, mutlak medyanın yüzde 20’si ve 1 değerlerinin en büyüğü kullanılarak normalleştirilir. Puan, normalleştirilmiş sapmaların ikinci en büyüğüdür. **3,5 ve üzeri** deneysel ret sayılır. Eşik doğrulamada ve testte aynıdır. Test verileri eşik ayarı için kullanılmaz.

Her bölümde uygun katılımcıların rastgele takma kimlikleri sıralanır ve örtüşmeyen çiftler oluşturulur. Bir çiftin ilk katılımcısının oturumu kendi profiliyle, ikinci katılımcısının oturumu aynı referansla karşılaştırılır. Böylece her çiftten bir kişi içi ve bir kişiler arası deneme elde edilir. Çiftsiz kalan kişi ilgili hata oranlarına katılmaz. Nihai test, veri toplama kapatıldıktan sonra incelenir.

- **FAR** — Farklı kişiye ait olup deneysel olarak kabul edilen denemelerin oranı.
- **FRR** — Aynı kişiye ait olup deneysel olarak reddedilen denemelerin oranı.
- **EER** — Puan eşikleri taranırken FAR ile FRR’nin kesişiminin interpolasyonla tahmini. Bu tarama 3,5 karar eşiğini değiştirmez.

Uygun ve eşleştirilen kişi sayıları ile iki deneme türünün ayrı sayıları raporlanır. Veri yeterliyse FAR ve FRR için yüzde 95 Wilson aralığı, EER için çiftler üzerinden 1.000 yeniden örneklemeli keşifsel yüzde 95 bootstrap aralığı verilir. Yazılımın iki çiftlik hesaplama alt sınırı, bilimsel örneklem hedefi değildir. Küçük örneklem, tek test oturumu, aynı çift içindeki denemelerin bağımlılığı, kişilerin doğrulama ve testte tekrar yer alması ve donanım farklılıkları yorumları sınırlar.

## Mevcut kanıt ve çalışma koşulu

Son teknik raporda 17 Python, 11 frontend ve dört Chrome/Playwright senaryosu başarılıdır. Derleme de başarılıdır. Bunlar sentetik hesaplar ve geçici veritabanlarıyla yapılan yazılım testleridir. İnsan katılımcı verisi ve insanlara ait FAR, FRR, EER veya güven aralığı yoktur. Kurumsal değerlendirme, katılımcı bilgilendirmesi ve veri yönetimi düzeni tamamlanmadan araştırmaya katılımcı alınmaz.

## Dayanak belgeler

[Deney protokolü](../EXPERIMENT_PROTOCOL.md) · [Önceki teknik doğrulama](../EXPERIMENT_VALIDATION_REPORT.md) · [Pilot test raporu](../PILOT_STUDY_TEST_REPORT.md)
