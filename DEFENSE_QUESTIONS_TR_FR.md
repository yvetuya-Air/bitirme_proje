# Jüri soruları ve teknik yanıtlar / Questions du jury et réponses techniques

## 1. Hangi güvenlik sorununu inceliyorsunuz? / Quel problème de sécurité étudiez-vous ?

- **TR** Bir hesap oturumundaki klavye ve fare ritminin, kullanıcının önceki davranışından sapıp sapmadığını inceliyoruz. Sapma, inceleme için bir sinyaldir.
- **FR** Nous étudions la déviation du rythme clavier et souris par rapport à un historique individuel. Une déviation fournit un signal à examiner.

## 2. Davranışsal biyometri nedir? / Qu’est-ce que la biométrie comportementale ?

- **TR** Bir kişinin nasıl etkileşim kurduğuna ilişkin ölçümlerdir. Bu projede üç sayısal etkileşim özelliği kullanılır.
- **FR** Elle mesure la façon dont une personne interagit avec le système. Ici, elle repose sur trois caractéristiques d’interaction.

## 3. Hangi özellikler ölçülüyor? / Quelles caractéristiques sont mesurées ?

- **TR** Ortalama tuş basılı tutma süresi ile tuş vuruşları arası süre milisaniye, ortalama fare hızı piksel/saniye cinsindendir.
- **FR** La durée moyenne d’appui et l’intervalle moyen entre frappes sont en millisecondes. La vitesse moyenne de la souris est en pixels par seconde.

## 4. Eksik ölçümler nasıl ele alınıyor? / Comment traitez-vous les valeurs manquantes ?

- **TR** Bir ortalama, ölçüm sayısı sıfırsa mevcut değildir. ML karşılaştırmasında bir gözlem eksik veya geçersizse çiftin tamamı iki yöntem için de çıkarılır.
- **FR** Une moyenne est absente si son effectif est nul. Dans le banc ML, une observation manquante ou invalide entraîne l’exclusion de sa paire pour les deux méthodes.

## 5. Neden medyan ve MAD? / Pourquoi la médiane et la MAD ?

- **TR** Medyan merkezi, MAD ise medyandan mutlak sapmaların medyanını verir. Aykırı değerlerin referans üzerindeki etkisini sınırlarlar.
- **FR** La médiane fournit le centre et la MAD la médiane des écarts absolus à ce centre. Elles limitent l’influence des valeurs extrêmes sur la référence.

## 6. İstatistiksel karar nasıl veriliyor? / Comment la décision statistique est-elle prise ?

- **TR** Her özellik için mutlak sapma, 1,4826 × MAD, mutlak medyanın yüzde 20’si ve 1 arasındaki en büyük değere bölünür. Üç ondalığa yuvarlanan ikinci en büyük sapma 3,5 veya üzerindeyse deneme reddedilir.
- **FR** Chaque écart absolu est divisé par le maximum de 1,4826 × MAD, 20 % de la médiane absolue et 1. Un deuxième plus grand écart, arrondi à trois décimales, d’au moins 3,5 entraîne un rejet expérimental.

## 7. Isolation Forest nasıl çalışır? / Comment fonctionne Isolation Forest ?

- **TR** Rastgele özellik ve bölme değerleriyle ağaçlar kurar. Daha kısa yollarla ayrılan gözlemler daha aykırı kabul edilir.
- **FR** Il construit des arbres à partir de caractéristiques et de coupures aléatoires. Les observations isolées en peu de divisions reçoivent un caractère plus atypique.

## 8. Hangi parametreleri kullandınız? / Quels paramètres avez-vous utilisés ?

- **TR** StandardScaler, 128 ağaç, `max_samples=auto`, `contamination=0.1`, `max_features=1.0`, `bootstrap=False`, `random_state=2026` ve `n_jobs=1`.
- **FR** StandardScaler, 128 arbres, `max_samples=auto`, `contamination=0.1`, `max_features=1.0`, `bootstrap=False`, `random_state=2026` et `n_jobs=1`.

## 9. Isolation Forest eşiği nasıl seçildi? / Comment le seuil Isolation Forest est-il choisi ?

- **TR** Standartlaştırma ve model yalnızca öğrenme verisinde ayarlanır. `contamination=0.1`, öğrenme puanlarından modelin ofsetini belirler. Gösterilen `-decision_function` puanı kesin olarak sıfırdan büyükse deneme reddedilir.
- **FR** Le prétraitement et le modèle sont ajustés sur l’apprentissage. La contamination de 0,10 détermine le décalage à partir des scores d’apprentissage. Le score affiché `-decision_function` déclenche un rejet seulement s’il est strictement positif.

## 10. Veri sızıntısı nasıl önleniyor? / Comment évitez-vous la fuite de données ?

- **TR** Bölümlerin kimlikleri ve tohumları ayrıdır. Eğitim işlevi doğrulama ve test kayıtlarını reddeder. Doğrulama ve test yalnızca puanlanır.
- **FR** Les partitions ont des identifiants et des graines distincts. L’entraînement rejette les enregistrements de validation et de test. Ces partitions servent uniquement à produire des scores.

## 11. Etiketler nereden geliyor? / D’où viennent les étiquettes ?

- **TR** Sentetik üretici referansa yakın ve alternatif prototipten gelen gözlemleri üretirken etiketler. Etiketler puanlara bakılarak atanmaz.
- **FR** Le générateur étiquette à la création les observations issues du prototype de référence ou du prototype alternatif. Les scores ne déterminent pas les étiquettes.

## 12. Karşılaştırma adil mi? / La comparaison est-elle équitable ?

- **TR** İki yöntem aynı 48 referansı, aynı üç özelliği ve aynı uygun gözlemleri kullanır. Karar eşikleri aynı FAR için eşleştirilmediğinden, tek çalışma noktası bir üstünlük kanıtı değildir.
- **FR** Les deux méthodes utilisent les mêmes 48 références, trois caractéristiques et observations admissibles. Leurs seuils ne sont pas appariés à FAR égal. Un seul point de fonctionnement ne démontre pas une supériorité.

## 13. FAR ve FRR nedir? / Que sont le FAR et le FRR ?

- **TR** FAR, farklı kaynaktan gelen denemelerde kabul edilenlerin oranıdır. FRR, referans kaynağından gelen denemelerde reddedilenlerin oranıdır.
- **FR** Le FAR est la proportion d’essais inter acceptés. Le FRR est la proportion d’essais intra rejetés.

## 14. EER neden FAR’dan farklı olabilir? / Pourquoi l’EER peut-il différer du FAR ?

- **TR** FAR sabit çalışma eşiğinde hesaplanır. EER, eşikler taranırken FAR ve FRR’nin kesişiminden kestirilir. Tarama çalışma eşiğini değiştirmez.
- **FR** Le FAR est calculé au seuil fixé. L’EER est estimé au croisement FAR–FRR lors d’un balayage des scores. Ce balayage ne modifie pas le seuil de décision.

## 15. Güven aralıkları nasıl bulunuyor? / Comment estimez-vous les intervalles de confiance ?

- **TR** FAR ve FRR için yüzde 95 Wilson aralığı, EER için 1.000 çift bazlı yeniden örnekleme kullanılır. Referans yeniden eğitilmez. Sonuçlar sentetik küme ve sabit referansla koşulludur.
- **FR** Nous utilisons Wilson à 95 % pour FAR et FRR et 1 000 rééchantillonnages par paires pour l’EER. La référence reste fixe. Les intervalles sont conditionnels au jeu synthétique et à cette référence.

## 16. Sentetik testin sonucu nedir? / Quel est le résultat du test synthétique ?

- **TR** 24 intra ve 24 inter denemede, istatistiksel yöntemin FAR’ı %87,5, FRR’si %0 ve EER’si %8,3’tür. Isolation Forest için sırasıyla %0, %33,3 ve %4,2 bulunmuştur.
- **FR** Sur 24 essais intra et 24 inter, FAR, FRR et EER valent 87,5 %, 0 % et 8,3 % pour la statistique, puis 0 %, 33,3 % et 4,2 % pour Isolation Forest.

## 17. Bu sonuçlar insan doğruluğunu gösterir mi? / Ces résultats mesurent-ils une précision humaine ?

- **TR** Hayır. Etiketler ve ölçüler üretilmiştir. Sıfır hatalı sentetik denemede bile güven aralığının üst sınırı pozitif olabilir.
- **FR** Les observations et les étiquettes sont générées. Même avec zéro erreur observée, la borne supérieure de l’intervalle peut être positive.

## 18. İnsan pilotunda neden Isolation Forest sonucu yok? / Pourquoi aucun résultat Isolation Forest pour le pilote humain ?

- **TR** Pilot kişi başına beş öğrenme oturumu öngörür. Deneysel yazılım alt sınırı 32 uygun vektördür. Bu sınır bilimsel yeterlilik garantisi değildir. Ayrı ve onaylı bir plan gerekir.
- **FR** Le pilote prévoit cinq références par personne. Le garde-fou logiciel exige 32 vecteurs admissibles. Ce minimum ne garantit pas la puissance scientifique. Il faut un plan distinct et validé.

## 19. Sunumda kişisel veri kullanılıyor mu? / La démonstration utilise-t-elle des données personnelles ?

- **TR** Sunum başlatıcısı geçici bir SQLite veritabanı ve sentetik bir hesap oluşturur. Araştırma toplaması kilitlidir ve gösterim puanları güvenlik kararlarını etkilemez.
- **FR** Le lanceur crée une base SQLite et un compte jetables. La collecte d’étude est verrouillée et les scores de démonstration n’influencent aucune décision de sécurité.

## 20. Sonraki bilimsel adımlar nelerdir? / Quelles sont les prochaines étapes scientifiques ?

- **TR** Ayrı protokolü ve onamı onaylatmak, yeterli çok günlük oturum planlamak, cihaz değişkenliğini belgelemek, karar kurallarını doğrulamadan sonra dondurmak ve bağımsız testi tek sefer değerlendirmek.
- **FR** Faire valider un protocole distinct et son consentement, planifier des séances suffisantes sur plusieurs jours, documenter le matériel, figer les règles après validation et évaluer une fois le test indépendant.

