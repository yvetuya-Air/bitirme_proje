# Audit technique et scientifique final — Behaviorguard 2.0

## Verdict

Les chiffres synthétiques du rapport de comparaison ont été reproduits, y compris les quatre matrices et les intervalles arrondis. Les deux moteurs reçoivent les mêmes références et les mêmes observations admissibles. Ils sont comparables **aux règles de décision effectivement choisies**. Leurs seuils n’ont pas été alignés à FAR égal ou à FRR égal. Le banc établit le fonctionnement du logiciel et illustre un compromis entre erreurs. Il ne valide aucune précision biométrique humaine.

## Concordance des documents avec le code

| Document relu | Vérification |
|---|---|
| `ML_ARCHITECTURE.md` | La génération utilise les graines 804, 805 et 806. Les identifiants et les partitions sont distincts. 48 références, 20 paires en validation et 24 en test sont confirmées. Les mêmes trois moyennes entrent dans les deux méthodes. La préparation et l’ajustement Isolation Forest utilisent uniquement l’apprentissage. |
| `ISOLATION_FOREST_IMPLEMENTATION.md` | Les paramètres et le seuil décrits correspondent au code. Les scores et les temps ont été recalculés. La prédiction statistique recalcule médiane et MAD pour chaque observation et la préparation statistique mesure seulement la construction de la liste de référence. |
| `MODEL_COMPARISON_REPORT.md` | Les quatre matrices de confusion, les FAR, FRR, EER et leurs intervalles arrondis concordent avec la nouvelle exécution. Aucun essai synthétique n’a été exclu. |
| `ML_VALIDATION_REPORT.md` | Les tests présents vérifient le rejet des observations hors apprentissage par le formateur, les moyennes du prétraitement et la stabilité de la validation quand un essai de test change. Ils vérifient aussi l’isolation entre comptes et entre DEMO, étude et banc ML. Voir le rapport final pour les nouvelles exécutions. |
| `EXPERIMENT_PROTOCOL.md` | L’étude volontaire garde ses cinq références, une session de validation et une session de test. Son évaluation statistique repose sur des paires de personnes et diffère du générateur à profil fictif du banc ML. Les consultations finales après clôture restent une règle opératoire. |

## Étiquettes, paramètres et fuite de données

Les étiquettes sont assignées au moment de la génération. `genuine` utilise le prototype synthétique de référence autour de **(100 ms, 140 ms, 400 px/s)** et `impostor` le prototype alternatif autour de **(155 ms, 225 ms, 480 px/s)**, avec des variations propres à chaque classe. Une étiquette inter désigne une provenance synthétique différente. Les étiquettes ne sont dérivées ni des scores ni d’identités vérifiées. Une paire invalide est exclue pour les deux méthodes.

Le score statistique est le deuxième plus grand écart absolu à la médiane de référence, normalisé par le maximum entre **1,4826 × MAD**, **20 % de la médiane absolue** et **1**. Les écarts sont arrondis à trois décimales. Le rejet commence à **3,5 inclus**. Le banc utilise 48 références, dans la limite de 50 du parcours normal, tandis que l’étude humaine fixe cinq références.

Isolation Forest utilise scikit-learn **1.10.0**, StandardScaler avec centrage et réduction, **128 arbres**, `max_samples=auto` (48 dans ce banc), `contamination=0.1`, `max_features=1.0`, `bootstrap=False`, `random_state=2026`, `n_jobs=1`, `verbose=0` et `warm_start=False`. Le décalage est appris sur les scores d’apprentissage via la contamination. La décision utilise `-decision_function > 0`. Une égalité à zéro est acceptée. La contamination n’est ni un FAR cible ni un taux humain prédit.

Le banc utilise des objets de partitions distinctes sans lecture en base. Le fit reçoit uniquement des observations intra d’apprentissage admissibles. Ni validation ni test ne servent à ajuster les méthodes ou leurs seuils. Ce contrôle porte sur le pipeline livré. Une évolution de la méthode après lecture de ce banc nécessiterait un nouveau jeu indépendant pour une évaluation confirmatoire.

## Résultats recalculés

Exécution unique sous Windows 11, Python 3.13.2, scikit-learn 1.10.0, NumPy 2.5.5 et SciPy 1.18.1. Les temps sont des **millisecondes de temps mural** pour la préparation/ajustement et pour la prédiction de toute la partition. Il n’y a pas de phase d’entraînement statistique distincte. Sa préparation mesurée est **0,154 ms**, et ses prédictions incluent le calcul médiane/MAD. L’ajustement prétraitement + forêt a pris **277,541 ms** une seule fois, avant les deux partitions. Cette mesure ponctuelle ne permet pas de comparer solidement les vitesses.

| Algorithme et partition | FAR | FRR | EER | Temps d’entraînement | Temps de prédiction | Nombre de tests |
|---|---:|---:|---:|---|---:|---|
| Médiane/MAD · validation synthétique | 95,0 % | 0,0 % | 0,0 % | Non mesuré | 2,497 ms | 40 essais scorés, 20 intra + 20 inter |
| Isolation Forest · validation synthétique | 0,0 % | 30,0 % | 5,0 % | 277,541 ms | 14,063 ms | 40 essais scorés, 20 intra + 20 inter |
| Médiane/MAD · test synthétique | 87,5 % | 0,0 % | 8,3 % | Non mesuré | 2,621 ms | 48 essais scorés, 24 intra + 24 inter |
| Isolation Forest · test synthétique | 0,0 % | 33,3 % | 4,2 % | 277,541 ms | 13,716 ms | 48 essais scorés, 24 intra + 24 inter |

| Partition | Méthode | FAR · IC 95 % | FRR · IC 95 % | EER · IC 95 % |
|---|---|---|---|---|
| Validation | Médiane/MAD | [76,4 ; 99,1] % | [0 ; 16,1] % | [0 ; 0] % |
| Validation | Isolation Forest | [0 ; 16,1] % | [14,6 ; 51,9] % | [0 ; 10,0] % |
| Test | Médiane/MAD | [69,0 ; 95,7] % | [0 ; 13,8] % | [0 ; 12,5] % |
| Test | Isolation Forest | [0 ; 13,8] % | [18,0 ; 53,3] % | [0 ; 12,5] % |

Le nombre de tests du tableau représente des **essais scorés**, pas des personnes ni des tests logiciels. FAR est inter accepté/inter disponible et FRR intra rejeté/intra disponible. EER est interpolé au croisement des courbes avec traitement groupé des ex æquo. Le balayage est descriptif. Les IC FAR et FRR sont des Wilson à 95 %. L’IC EER utilise 1 000 rééchantillonnages des paires, graine 4389 et référence inchangée. Un IC dégénéré à 0 % traduit ce rééchantillonnage, sans établir une performance parfaite.

## Portée des affirmations de soutenance

- **Vérifié** — le couple de méthodes s’exécute sur les mêmes vecteurs synthétiques, avec partitions séparées, scores reproductibles dans l’environnement testé et règles de décision documentées. Le mode de soutenance utilise une base et un compte temporaires.
- **Expérimental** — sur ce générateur et à ces seuils, Isolation Forest réduit les acceptations inter et augmente les rejets intra. Les temps concernent cette seule exécution et les intervalles sont conditionnels au jeu et à la référence.
- **Indisponible ou ouvert** — FAR, FRR, EER, temps d’entraînement humain et précision humaine ne sont pas mesurés. Le pilote ne prévoit que cinq références par personne. Cohortes plus grandes, variabilité matérielle, dépendance des essais et généralisation à d’autres personnes restent à évaluer. Une comparaison humaine nécessite un protocole distinct, approuvé et indépendant.
