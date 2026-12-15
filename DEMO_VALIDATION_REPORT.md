# Rapport de validation — Mode démonstration

## Résultats observés

| Vérification | Résultat | Couverture |
|---|---|---|
| Python · `python -m pytest -q` | 18 tests réussis | Régressions, accès JWT à la route DEMO, reproductibilité, seuil et quatre états, référence commune et isolation. |
| Frontend · `node --test` | 11 tests réussis | Suites frontend existantes. |
| Playwright · Chrome | 5 scénarios réussis | Authentification, biométrie normale, consentement et retrait, évaluation de l’étude, navigation DEMO, graphiques et rejeu. |
| Compilation · `npm run build` | Réussie | Vite signale un bundle principal supérieur à 500 kB après minification. |

Le test Python compare les comptes et le nombre de lignes des tables de télémétrie, d’analyses, d’audit et de recherche avant et après plusieurs rejeux. Il confirme aussi que les identifiants de session DEMO ne renvoient aucune session réelle via l’API de télémétrie, et que le Dashboard, le suivi de participation et Audit Logs restent identiques. Chrome vérifie l’accès protégé, les quatre états, le détail du scénario lent, la reproductibilité du tableau, les trois graphiques et la préservation du Dashboard et de l’étude. Les tests utilisent des comptes synthétiques et des bases jetables. pytest conserve l’avertissement de dépréciation de Starlette concernant son adaptateur HTTP.

## Hors périmètre

Les mesures de démonstration ne servent pas à calculer la précision biométrique. Aucun participant humain n’a été mesuré et aucun modèle Isolation Forest n’a été entraîné ni évalué. La validation visuelle automatisée porte sur Chrome avec la taille de fenêtre du projet Playwright. Une inspection sur mobile ou dans un autre navigateur n’a pas été réalisée.
