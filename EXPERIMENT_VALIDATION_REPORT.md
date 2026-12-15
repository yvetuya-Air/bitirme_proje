# Rapport de validation — Mode étude Behaviorguard

## Fonctionnalités vérifiées

Le mode **Étude volontaire** est accessible à partir du menu authentifié. Il utilise des tables distinctes des données comportementales du produit. Le serveur exige un consentement versionné, contrôle l’accès par le compte connecté, fixe la partition au moment de l’ouverture et déduplique les lots. Le retrait supprime la participation, les sessions et les identifiants de lots. Les données du compte et du produit restent accessibles.

Les administrateurs peuvent consulter les résultats agrégés par partition. Le moteur d’étude conserve le seuil de 3,5 du moteur statistique et utilise les cinq sessions d’apprentissage comme seule référence. Les comparaisons intra et inter sont effectuées sur des paires disjointes. Les effectifs et les intervalles de confiance sont affichés lorsqu’il y a suffisamment de données étiquetées. Les graphiques comparent les distributions intra et inter dans chaque partition.

## Tests exécutés

| Test | Résultat | Périmètre |
|---|---|---|
| Python, `python -m pytest -q` | 15 réussis | Consentement, accès, rejouabilité des lots, clôture, retrait, partitions, absence de fuite du test dans la validation, seuil, intervalles et EER. |
| Frontend, `node --test` | 11 réussis | Régression des fonctions existantes. |
| Playwright, `npm run test:e2e` avec Chrome | 4 réussis | Authentification, collecte habituelle, consentement et retrait en mode étude, histogrammes et état insuffisant chez l’administrateur. |
| Compilation, `npm run build` | Réussie | Vite signale que le bundle principal dépasse 500 kB après minification. |

Les tests utilisent des comptes et des mesures synthétiques. Playwright démarre ses propres services, et les tests Python et E2E isolent leurs bases temporaires. Aucune modification du contenu de la base ou des secrets existants n’a été nécessaire pour la validation. pytest signale aussi une dépréciation liée à l’adaptateur HTTP de Starlette.

## Métriques indisponibles et limites

Aucun volontaire humain n’a été recruté ou mesuré. Les valeurs FAR, FRR, EER et leurs intervalles pour des participants humains sont **indisponibles**. Les tests synthétiques valident le calcul et le rendu, sans fournir d’estimation de performance en population.

L’étude couvre des sessions guidées de personnes déjà inscrites et des substitutions simples. L’échantillon sera dépendant des participants disponibles, de leur matériel et de leur respect du protocole. Les analyses excluent les sessions non clôturées et les participants non appariés. L’interface ne vérifie pas les dates de séance ou l’identité physique. Le responsable doit fixer la durée de conservation, documenter le traitement des sauvegardes et figer la fin du recueil avant de consulter le test final.
