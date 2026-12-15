# Changelog — Étape 7

- Ajout d’une page authentifiée **Démonstration** et d’une route en lecture seule qui génère les mesures synthétiques avec la graine 731. Les trois scénarios utilisent le même profil de référence synthétique.
- Ajout d’un rejeu complet, de graphiques d’historique et d’un détail de décision montrant la médiane, la MAD, l’échelle de normalisation, les écarts et les caractéristiques atteignant le seuil.
- Extraction du calcul de décision en fonction indépendante du stockage. Le parcours habituel conserve l’algorithme, les quatre états et le seuil de 3,5. Les explications des nouvelles comparaisons comportent deux champs supplémentaires, la MAD et l’échelle. Les anciens résultats stockés ne sont pas recalculés.
- Ajout de contrôles automatisés de reproductibilité, d’accès et d’isolation ainsi que d’un scénario Chrome de rejeu. Documentation du futur protocole de comparaison avec Isolation Forest.
