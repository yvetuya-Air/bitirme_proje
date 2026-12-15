# Changelog — Étape 8

- Vérification de la régression du mode DEMO avant modification. Il reste isolé du banc ML et de l’étude humaine.
- Ajout d’un évaluateur synthétique utilisant `StandardScaler` et `IsolationForest`, avec une séparation stricte des partitions et un état d’insuffisance pour le protocole humain actuel.
- Ajout d’une route authentifiée en lecture seule, `/ml-experiment/synthetic-comparison`, et d’une vue séparée de comparaison. Affichage par observation, graphiques à échelles propres, effectifs, matrices, métriques et durées.
- Ajout de la dépendance scikit-learn 1.10.0 et de tests de fuite, reproductibilité, données invalides, authentification et isolation.
- Conservation du détecteur statistique, du seuil 3,5, du protocole BG-RESEARCH-1 et des données existantes. Aucun entraînement sur données humaines, aucune sérialisation et aucune action de blocage.

## Fichiers de code

| Changement | Fichiers |
|---|---|
| Nouveaux modules backend | `backend/app/services/ml_experiment.py`, `backend/app/routers/ml_experiment.py` |
| Intégration backend | `backend/app/main.py`, `backend/requirements.txt` |
| Vue et navigation | `frontend/src/pages/ModelComparison.jsx`, `frontend/src/App.jsx`, `frontend/src/components/Sidebar.jsx` |
| Tests | `backend/tests/test_ml_experiment.py`, `frontend/e2e/behaviorguard.spec.js` |
