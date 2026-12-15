# Guide du mode démonstration Behaviorguard

## Présenter la démonstration

Démarrez Behaviorguard avec `start-behaviorguard.ps1`, connectez-vous puis ouvrez **Démonstration** dans le menu. Une présentation universitaire peut utiliser un compte dédié sans identifiant personnel. Le compte sert à vérifier l’accès à l’écran. Le profil analysé est le profil fictif **DEMO-01**. Les mesures de la démonstration sont calculées sans lecture des historiques du compte.

La page affiche **Données synthétiques — Démonstration**. Le bouton **Rejouer depuis le début** parcourt neuf sessions. **Pause**, **Session suivante**, les raccourcis de scénario et l’historique permettent d’examiner une session à son rythme.

| Séquence | Contenu | État du jeu synthétique |
|---|---|---|
| 1 | Session clavier sans mesure souris | `INSUFFICIENT_DATA` |
| 2 à 6 | Cinq sessions régulières formant la référence | `LEARNING` |
| 7 | Comparaison régulière | `CONSISTENT` |
| 8 | Comparaison rapide | `CONSISTENT` |
| 9 | Comparaison lente et irrégulière | `POTENTIAL_ANOMALY` |

Le backend régénère le même jeu à chaque requête avec la graine **731**. Les trois comparaisons utilisent la même référence formée par les cinq sessions d’apprentissage. Les mesures et analyses DEMO restent en mémoire. Le mode ne crée pas de compte pour DEMO-01 et n’écrit ni télémétrie, ni audit, ni participation à l’étude.

## Lire le Dashboard scientifique

Les trois graphiques montrent les moyennes de durée d’appui, d’intervalle entre frappes et de vitesse souris dans leur unité propre. Le tableau de la session affiche les mesures, la médiane historique, la MAD (médiane des écarts absolus à la médiane), l’échelle et les écarts normalisés. Un tiret représente une valeur indisponible. Deux caractéristiques ou plus à **3,5** ou au-dessus déclenchent un signalement expérimental. Le scénario rapide illustre qu’une variation de rythme peut rester sous la règle de signalement.

Les scénarios ont été construits pour illustrer ces états. Ils ne fournissent pas d’estimation de performance humaine, de précision biométrique ou de confiance d’identité.

## Comparer ultérieurement Isolation Forest

Le module `backend/app/services/behavior_service.py` sépare la lecture des historiques de deux fonctions réutilisables sans base. `features_of` produit le vecteur commun des trois moyennes, et `evaluate_session` calcule le résultat statistique à partir d’une session et d’une référence explicite. Le générateur DEMO est une source indépendante. Pour une évaluation future, utiliser un évaluateur hors ligne séparé recevant des vecteurs de même schéma, des effectifs, des identifiants pseudonymisés et une partition explicite.

1. Réunir, après validation institutionnelle et consentement, des vecteurs de sessions réelles admissibles, avec leurs partitions, pseudonymes et étiquettes intra/inter établies par le protocole. Documenter les valeurs manquantes, les conditions et le nombre de profils. Les données DEMO servent à tester le pipeline.
2. Ajuster Isolation Forest et tout prétraitement sur la partition d’apprentissage. Fixer la graine, les hyperparamètres et les règles de décision selon le plan de validation. Conserver le seuil statistique de 3,5 pour le comparateur. Le score Isolation Forest aura sa propre échelle et son propre seuil.
3. Comparer les deux méthodes sur les mêmes essais préspécifiés d’un jeu de test indépendant des choix de modèle. Rapporter FAR, FRR, EER, effectifs et incertitude avec une procédure qui tient compte de la dépendance entre essais. Évaluer séparément la possibilité de généraliser à de nouveaux participants.
4. Versionner les données autorisées, les partitions, les paramètres et le script d’évaluation. Conserver les décisions d’authentification hors de cette comparaison exploratoire.

Aucun Isolation Forest n’est entraîné dans cette version.
