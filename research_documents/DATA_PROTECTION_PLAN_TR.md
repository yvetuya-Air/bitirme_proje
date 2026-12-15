# Veri koruma ve saklama planı

**Danışman incelemesi için taslak. Kurumsal onay bekleniyor.**  
**Protokol** BG-RESEARCH-1

## Veri envanteri ve takma kimlik

| Veri | Amaç |
|---|---|
| Rastgele katılımcı UUID’si ve hesap bağlantısı | Kişinin yalnızca kendi oturumlarını sürdürmesi ve katılımını geri çekmesi |
| Onam sürümü ve zamanı, oturum sırası, veri bölümü ve kapanış bilgisi, gönderim kimlikleri | Onam, doğru bölümleme, veri kalitesi ve yinelenen gönderimlerin önlenmesi |
| Basılı tutma süresi, vuruş aralığı ve fare hızı için sayısal toplamlar ve ölçüm sayıları | Kişisel referans ve toplu karşılaştırma |
| Bölüm bazında toplu hata oranları, güven aralıkları ve histogramlar | Yeterli veri bulunduğunda akademik değerlendirme |

Çalışma akışı gerçek ad, parola, yazılan karakterler, fare koordinatları, tekil hareket zamanları veya yüz görüntüsü saklamaz. Çalışma verileri olağan ürün telemetrisinden ayrı tablolarda tutulur. UUID ile hesap arasında bağlantı bulunduğu için veriler takma kimliklidir ve yeniden ilişkilendirme mümkündür. Küçük gruplara ait toplu sonuçlar da sınırlı erişim gerektirir.

## Erişim, saklama ve dışa aktarım

- Katılımcı kendi çalışma durumuna erişir. Yönetici rolü, takma kimlikli durum takibi ve toplu değerlendirme sağlar. Yetki verilecek kişiler, roller ve erişim gözden geçirme sıklığı **À compléter**.
- Aktif veri deposu SQLite’tır. Kullanılacak bilgisayar ve depolama konumu, dosya erişim izinleri, cihaz koruması ve yedek sorumlusu **À compléter**.
- Saklama süresi, sürenin hangi olaydan itibaren başlayacağı, süre sonunda uygulanacak işlem ve işlemden sorumlu kişi **À compléter**.
- Dışa aktarımın gerekli olup olmadığı, izin verilen toplulaştırma düzeyi, alıcılar ve güvenli depolama koşulları **À compléter**. Onaylı paylaşım planı tamamlanmadan çalışma verisi paylaşılmaz.
- Yetkisiz erişim veya kayıp şüphesinin kurum içinde kime ve hangi kanaldan bildirileceği **À compléter**.

## Çekilme ve silme

Katılımcı uygulamadaki **Supprimer ma participation** işlemiyle çekilebilir. Uygulama aktif çalışma onamını, takma kimliği, oturumları ve gönderim kayıtlarını siler. Hesap ve olağan ürün verileri ayrı kalır. Sonraki değerlendirmeler kalan kayıtlarla hesaplanır. Aktif SQLite satırlarının silinmesi fiziksel ortamın silinmesini garanti etmez.

Uygulama dışı başvuru kanalı ve yetkili kişi **À compléter**. Sorumlu, aktif kayıtlardaki silmeyi doğrulamalı ve onaylanacak plana göre yedekleri, önceden dışa aktarılmış kopyaları ve yayımlanmış toplu sonuçları ayrı ayrı değerlendirmelidir. Kopya envanteri, yedek döngüsü, geri yüklemede silinen kayıtların yeniden kullanıma girmesini önleme yöntemi, üçüncü kişilere iletilmiş kopyalar ve işlemin belgelendirilmesi **À compléter**. Katılımcıya bildirilecek saklama ve silme sınırları bu plana göre kesinleştirilir.

## Sorumluluklar ve ön koşullar

Araştırma sorumlusu ve iletişimi **À compléter**. Yetkili birim ve kurumsal onay referansı **À compléter**. Bu plan katılımcı bilgilendirmesiyle birlikte onaya sunulur, ardından yapılandırmadaki bilgiler gerçek metinle doldurulur.

[Pilot hazırlık durumu](../PILOT_STUDY_READINESS.md)
