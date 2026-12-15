# Rapport de comparaison — Banc synthétique de l’étape 8

Les chiffres ci-dessous ont été obtenus en exécutant le module `app.services.ml_experiment` sous scikit-learn 1.10.0. Ils décrivent le jeu généré avec les graines 804 à 806. Ils n’estiment pas les performances sur des personnes. Les deux méthodes ont reçu les mêmes 48 références d’apprentissage, puis les mêmes observations de chaque partition. Aucune paire n’a été exclue dans ce jeu.

## Résultats calculés sur les observations synthétiques

Les taux et intervalles sont arrondis au dixième de point. Les intervalles FAR/FRR utilisent Wilson à 95 %. Les intervalles EER utilisent un bootstrap exploratoire par paires à 95 %.

| Partition | Méthode | FAR, IC 95 % | FRR, IC 95 % | EER, IC 95 % |
|---|---|---|---|---|
| Validation · 20 essais par classe | Médiane et MAD | 95,0 % [76,4 à 99,1] | 0,0 % [0 à 16,1] | 0,0 % [0 à 0] |
| Validation · 20 essais par classe | Isolation Forest | 0,0 % [0 à 16,1] | 30,0 % [14,6 à 51,9] | 5,0 % [0 à 10,0] |
| Test · 24 essais par classe | Médiane et MAD | 87,5 % [69,0 à 95,7] | 0,0 % [0 à 13,8] | 8,3 % [0 à 12,5] |
| Test · 24 essais par classe | Isolation Forest | 0,0 % [0 à 13,8] | 33,3 % [18,0 à 53,3] | 4,2 % [0 à 12,5] |

| Partition | Méthode | Intra acceptés | Intra rejetés | Inter acceptés | Inter rejetés |
|---|---|---:|---:|---:|---:|
| Validation | Médiane et MAD | 20 | 0 | 19 | 1 |
| Validation | Isolation Forest | 14 | 6 | 0 | 20 |
| Test | Médiane et MAD | 24 | 0 | 21 | 3 |
| Test | Isolation Forest | 16 | 8 | 0 | 24 |

Les taux de décision correspondent aux règles fixes, 3,5 inclus pour le moteur statistique, score strictement positif pour Isolation Forest. L’EER résume un balayage descriptif des seuils. L’EER peut donc être beaucoup plus bas que le FAR au seuil opérationnel. Un IC bootstrap réduit à zéro indique que les rééchantillonnages de ce petit jeu ont produit le même résultat. Il ne garantit pas une erreur nulle dans une autre population. Les distributions synthétiques et les choix de génération conditionnent les résultats.

Le Dashboard mesure les temps à chaque requête. Les valeurs fluctuent selon la machine et la charge, et le travail compté au moment de la prédiction diffère entre les deux moteurs. Le rapport ne conclut ni à une supériorité biométrique, ni à un classement de vitesse.

## Étude humaine

**INSUFFICIENT_TRAINING_DATA**. Le protocole existant prévoit cinq références par participant. Aucun modèle individuel n’a été entraîné sur ces données. Aucune matrice, aucun FAR, FRR, EER ou intervalle humain ne sont disponibles. Avant toute comparaison sur des personnes, prévoir un protocole distinct approuvé, des données consenties et des partitions adaptées. Voir [l’architecture](ML_ARCHITECTURE.md).
