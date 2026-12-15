# Implémentation d’Isolation Forest

## Paramètres du banc synthétique

| Paramètre | Valeur |
|---|---|
| Bibliothèque | scikit-learn 1.10.0 |
| Prétraitement | `StandardScaler(with_mean=True, with_std=True)`, ajusté sur l’apprentissage seulement |
| Taille minimale logicielle | 32 vecteurs complets d’apprentissage étiquetés intra |
| `n_estimators` | 128 |
| `max_samples` | `auto`, donc 48 observations par arbre pour ce jeu |
| `contamination` | 0,1, utilisé pour déterminer le décalage à partir des scores d’apprentissage |
| `max_features` | 1,0 |
| `bootstrap` | `False` |
| `random_state` | 2026 |
| `n_jobs` | 1 |
| `verbose`, `warm_start` | 0, `False` (valeurs par défaut) |

Le score affiché est l’opposé de `decision_function`. Un score strictement positif est un rejet expérimental. Zéro est accepté. Ce score n’est pas une probabilité. Pour le moteur statistique, le score est le deuxième plus grand écart normalisé arrondi, et **3,5 est inclus dans le rejet**. Les graphiques utilisent une échelle propre à chaque moteur. La contamination n’exprime pas un taux d’erreur biométrique.

## Calcul des métriques

Les étiquettes du générateur déterminent qui est intra ou inter fictif. FAR compte les inter acceptés, FRR les intra rejetés, avec leurs dénominateurs respectifs. La matrice de confusion affiche les quatre effectifs. FAR et FRR utilisent un IC de Wilson à 95 %. L’EER est estimé par interpolation au croisement des courbes et son IC exploratoire utilise 1 000 rééchantillonnages de paires avec la graine 4389. Le balayage de calcul de l’EER ne règle aucun seuil. Sans deux paires étiquetées admissibles, le banc ne produit pas ces métriques.

Le temps de préparation statistique mesure la collecte du vecteur de référence en mémoire. Sa prédiction inclut le calcul de médiane/MAD pour chaque observation. Le temps de préparation Isolation Forest inclut le filtrage, la standardisation et l’ajustement. Les temps de prédiction sont des temps muraux de traitement de la partition, hors transport HTTP et rendu, non destinés à établir un classement de vitesse.

## Reproduire le calcul hors navigateur

Depuis `backend`, après installation des dépendances :

```powershell
.\.venv\Scripts\python.exe -m app.services.ml_experiment
```

L’exécution régénère les mêmes observations et scores avec l’environnement logiciel testé. Les temps de calcul fluctuent. Le modèle est reconstruit en mémoire. Aucun fichier de modèle n’est écrit et aucun modèle externe n’est chargé.
