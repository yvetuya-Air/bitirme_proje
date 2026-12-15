# Rapport de tests — Pilote Behaviorguard BG-RESEARCH-1

## Périmètre

Les tests ont utilisé des participants synthétiques, des bases SQLite temporaires et des services Playwright isolés. La configuration réelle a été lue pour vérifier l’état de préparation, sans afficher les secrets. Les tests ne modifient ni les comptes réels, ni les secrets, ni les données existantes.

## Résultats

| Vérification | Résultat | Couverture |
|---|---|---|
| Python, `python -m pytest -q` | 17 réussis | Blocage si notice incomplète, retrait toujours possible, consentement, accès, données invalides et lots vides, déduplication, partitions et clôture. Contrôle de FAR, FRR et EER, dont l’égalité au seuil. |
| Frontend, `node --test` | 11 réussis | Régression des fonctions existantes. |
| Playwright, Chrome | 4 réussis, plus la relance ciblée du suivi administratif | Authentification, collecte habituelle, consentement, retrait, progression visible jusqu’à la session 7, suivi pseudonymisé et graphiques agrégés. Après la première session réalisée dans le navigateur, les sessions suivantes du scénario de progression sont alimentées par l’API réelle avec des mesures synthétiques. |
| Compilation, `npm run build` | Réussie après correction du JSX | Vite conserve un avertissement de taille du bundle. |

Un premier contrôle de compilation a détecté une accolade JSX superflue, corrigée. Une exécution Playwright ultérieure a perdu l’état de frappe. La relance finale utilise un cache Vite distinct pour chaque exécution. Les tests Python émettent un avertissement de dépréciation de l’adaptateur HTTP Starlette.

## Conditions non remplies et éléments hors test

- **Préparation administrative incomplète.** Contact, durée de conservation, personnes habilitées, procédure de sauvegardes et exports, et déclaration institutionnelle référencée sont absents de la configuration locale. Le backend bloque la collecte. La réalité de la validation institutionnelle doit être confirmée par le responsable.
- **Aucune collecte humaine.** FAR, FRR, EER et leurs intervalles ne sont pas disponibles pour la population cible. Les tests automatisés valident les calculs et le rendu avec des données synthétiques.
- **Organisation humaine à vérifier.** L’attribution d’un compte par personne, la répartition effective sur plusieurs jours, la constance du matériel, les règles d’exclusion et l’application de la procédure sur les sauvegardes et exports n’ont pas été validées en situation réelle.

## Risques et limites scientifiques

Le petit effectif de paires et l’unique session de test par participant limitent la précision. Les paires disjointes réduisent la réutilisation des observations au sein d’une partition et limitent le nombre d’essais disponibles. Les essais intra et inter d’une paire peuvent rester dépendants. Les mêmes participants peuvent contribuer à la validation et au test, ce qui exclut une comparaison de leurs taux comme échantillons indépendants. Des variations de matériel, de navigateur et de conditions de séance peuvent déplacer les distributions. Les intervalles sont conditionnels à l’effectif obtenu, avec un bootstrap exploratoire pour l’EER. Le seuil de 3,5 et la méthode de l’étude n’ont pas changé.

