# Architecture de la comparaison expérimentale

Le moteur statistique existant reste utilisé pour la télémétrie et l’étude volontaire. Le banc Isolation Forest est un parcours distinct, accessible après authentification à **Comparaison des modèles**. Sa route GET `/ml-experiment/synthetic-comparison` utilise le compte uniquement pour contrôler l’accès. Le banc ne lit aucun historique de compte et ne persiste ni données, ni modèles, ni scores. Les résultats ne participent pas aux décisions de connexion, de vote ou de blocage.

## Flux et partitions

1. `backend/app/services/ml_experiment.py` génère des sessions fictives avec le même mécanisme d’agrégation que le banc de démonstration. Le jeu utilise un autre ensemble d’observations et d’identifiants que le DEMO de l’étape 7.
2. La graine de génération est **804** pour l’apprentissage, **805** pour la validation et **806** pour le test. Le jeu comprend 48 références synthétiques admissibles, 20 paires de validation et 24 paires de test. Chaque paire contient un essai intra fictif et un essai inter fictif.
3. Le moteur statistique reçoit les 48 vecteurs d’apprentissage et Isolation Forest reçoit exactement les mêmes 48 vecteurs. Le prétraitement et le modèle sont ajustés une seule fois, sur l’apprentissage. Les observations des deux autres partitions sont seulement scorées. Il n’y a pas de calibration dans ce banc.
4. Une observation invalide invalide la paire entière pour les deux méthodes. Les comparaisons rapportent les mêmes observations et les mêmes dénominateurs. Les durées sont séparées des résultats reproductibles et varient selon la machine.

## Caractéristiques existantes

| Vecteur | Unité | Origine | Points de qualité |
|---|---|---|---|
| Durée moyenne d’appui | ms | Somme des durées divisée par le nombre de durées mesurées | Les appuis non terminés ne fournissent pas de durée. |
| Intervalle moyen entre frappes | ms | Somme des intervalles divisée par leur nombre | Le premier intervalle est absent. Les recouvrements peuvent être ramenés à zéro dans la collecte clavier. |
| Vitesse moyenne souris | px/s | Somme des vitesses mesurées divisée par leur nombre | Les événements sans vitesse ne contribuent pas. La résolution, le matériel et l’horodatage influencent l’estimation. |

Une moyenne sans observation reste absente dans le moteur d’agrégation. Le banc Isolation Forest exige les trois moyennes présentes, numériques, finies et comprises dans les bornes de collecte de chaque caractéristique. Il n’impute pas les valeurs manquantes. Aucune autre variable biométrique n’est ajoutée.

## Passage à une évaluation humaine

Le protocole BG-RESEARCH-1 ne fournit que cinq séances de référence par personne. Le banc affiche `INSUFFICIENT_TRAINING_DATA` pour ce cadre. Le seuil minimal logiciel de 32 références est un garde-fou expérimental, sans justification de puissance statistique. L’étude existante et son seuil 3,5 restent inchangés.

Une évaluation humaine d’Isolation Forest demande un protocole distinct soumis à validation, une estimation d’effectif et des sessions admissibles supplémentaires sur plusieurs jours, un consentement couvrant cette finalité et des étiquettes intra/inter vérifiables. Constituer des partitions disjointes d’apprentissage, de validation et de test. En cas d’évaluation sur de nouvelles personnes, séparer aussi les personnes entre partitions et documenter le dispositif d’enrôlement. Figer le prétraitement, les paramètres et toute calibration après la validation, puis examiner une seule fois le test indépendant. Utiliser les mêmes observations pour les deux moteurs, documenter le matériel et les exclusions, respecter les retraits et tenir compte des dépendances entre observations dans les intervalles.
