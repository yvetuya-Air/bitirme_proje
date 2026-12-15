# Rapport final de tests — Étape 9

Les suites ont été exécutées sur des comptes de test et des bases SQLite temporaires. Aucun compte existant, fichier de secrets ou enregistrement de l’étude volontaire n’a été modifié.

| Vérification | Résultat | Portée |
|---|---|---|
| `python -m pytest -q` | 21 réussis | Authentification, études et télémétrie, isolation du DEMO et du banc ML, séparation des partitions, métriques et seuils. |
| `node --test` | 11 réussis | Fonctions frontend existantes. |
| `npm run test:e2e` avec Chrome | 6 réussis | Navigation protégée et JWT, clavier/souris, consentement/retrait et étude, DEMO, page ML, affichage du bandeau synthétique. |
| `npm run build` | Réussie | Compilation React par Vite ; avertissement sur la taille du bundle principal. |
| `start-behaviorguard.ps1 -DefenseDemo -CheckOnly` | Réussi | FastAPI sur 18001, Vite sur 15173, authentification temporaire et routes DEMO/ML, participation vide et collecte d’étude verrouillée. Vérification de la restauration des variables d’environnement et de la suppression de la base jetable après arrêt. |
| Nouvelle exécution du banc scientifique | Réussie | Reproduction des classes, matrices, taux et intervalles. Mesures murales de préparation et prédiction dans l’audit. |

La suite Python émet un avertissement de dépréciation concernant l’adaptateur HTTP de Starlette. Chrome a validé le bandeau **Démonstration avec données synthétiques** sur les pages DEMO et comparaison. Les tests de navigation Chrome utilisent une autre base temporaire que le contrôle du lanceur. [Rapport Playwright](frontend/test-results/report.json)

## Vérifications hors périmètre

Le déroulé oral complet devant un jury, la compatibilité avec d’autres navigateurs ou mobiles et la durée d’arrêt par Ctrl+C en présentation n’ont pas été vérifiés. Le contrôle de lancement utilise le chemin `-CheckOnly`, dont la procédure d’arrêt et de nettoyage a été vérifiée. Aucune collecte humaine, validation institutionnelle, campagne de répétition des temps ou estimation de précision humaine n’a été effectuée.
