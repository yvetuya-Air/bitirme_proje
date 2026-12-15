# Rapport de validation — Étape 8

## Audit avant modification

Les fichiers du mode DEMO, son rapport de validation et son changelog ont été vérifiés. La route synthétique utilisait des fixtures en mémoire et son test contrôlait l’absence d’écritures dans les tables de comptes, de télémétrie et de recherche. La régression initiale a réussi avec 18 tests Python, 11 tests frontend et 5 scénarios Chrome. Aucun correctif fonctionnel de l’étape 7 n’a été nécessaire. Chrome a signalé un reset de connexion Windows ponctuel pendant cette première exécution, sans échec de scénario.

## Vérifications exécutées après modification

| Vérification | Résultat | Couverture |
|---|---|---|
| `python -m pytest -q` | 21 réussis | Régressions, reproductibilité des scores et décisions hors temps, limites de taille, caractéristiques invalides, séparation des partitions, matrice et règles aux seuils. |
| `node --test` | 11 réussis | Régressions frontend. |
| Playwright avec Chrome | 6 réussis | Parcours précédents, accès protégé à la nouvelle page, sélection des observations et des partitions, affichage de l’insuffisance humaine, matrices et isolation du compte utilisé. |
| `npm run build` | Réussie | Avertissement Vite sur la taille du bundle principal. |

Les nouveaux tests vérifient notamment que le prétraitement retrouve les moyennes de l’apprentissage seul, que le formateur rejette les observations de validation et de test, et qu’une modification d’un essai de test ne change pas la validation ou les autres prédictions. Les appels authentifiés avec deux comptes jetables produisent les mêmes résultats hors chronométrage. Les nombres de lignes des comptes, sessions, analyses, journaux et tables d’étude, ainsi que les réponses du Dashboard, du mode Étude et du DEMO, restent cohérents après les appels.

Les suites utilisent SQLite temporaire et des comptes synthétiques. Les calculs exécutés hors navigateur sont consignés dans [le rapport de comparaison](MODEL_COMPARISON_REPORT.md). Les résultats Chrome attestent du fonctionnement de l’interface sur les données synthétiques. Le backend émet un avertissement de dépréciation de l’adaptateur HTTP Starlette dans les tests. Le rapport Playwright se trouve sous `frontend/test-results/report.json`.

## Vérifications non exécutées

Aucune expérimentation humaine, calibration sur données humaines ou analyse de précision biométrique n’a eu lieu. Le protocole humain actuel, avec cinq sessions d’apprentissage par personne, reste en `INSUFFICIENT_TRAINING_DATA` pour Isolation Forest. Aucun modèle humain n’est produit. Les essais Chrome concernent l’environnement du projet et ne constituent pas des tests multiplateformes ou mobiles.
