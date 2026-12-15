# Protocole expérimental — Behaviorguard BG-RESEARCH-1

## Question et périmètre

Évaluer la séparation entre les scores produits pour deux sessions d’une même personne et ceux produits lorsqu’une autre personne réalise l’exercice. Il s’agit d’une étude locale de faisabilité. La collecte est volontaire et le mode d’étude ne participe à aucune décision de connexion, de vote ou de sécurité.

Avant toute session humaine, le responsable de l’étude renseigne le contact, la durée de conservation, les personnes habilitées, le traitement des sauvegardes et les conditions de retrait. Il fait valider la notice et le protocole selon le cadre de son établissement, puis les remet aux participants. L’activation du parcours et les tests techniques ne valent pas consentement d’un participant.

## Recrutement et expérimentation

- Utiliser des comptes dédiés sans nom réel. Un compte doit représenter une seule personne. Vérifier cette correspondance par l’organisation de l’étude, sans transmettre d’identité civile au logiciel. Demander à chacun de se connecter et de cocher son propre consentement à la version du protocole.
- Utiliser la même consigne, la même phrase publique en français et les six mêmes cibles. Maintenir le matériel, la disposition du clavier, la sensibilité souris, le navigateur et la taille de fenêtre aussi constants que possible. Répartir les séances sur au moins deux jours lorsque faisable et ne compter qu’un passage clavier et un passage souris par séance, sauf collecte incomplète. L’application ne vérifie pas le calendrier ni l’identité physique.
- Le serveur attribue un UUID aléatoire au participant. La liaison au compte est nécessaire pour le contrôle d’accès et le retrait. L’étude enregistre la version et l’heure du consentement, les identifiants d’envoi, l’ordre, le lot et la clôture des sessions, ainsi que les sommes et effectifs de trois caractéristiques. Le texte et la trajectoire restent dans l’interface de collecte. Aucun mot de passe, caractère individuel, coordonnée, horodatage d’un geste ou image n’est exporté par le parcours d’étude.
- Le retrait supprime les lignes de consentement, de session et d’envoi du mode étude. Les prochaines évaluations sont recalculées à partir des données restantes. Le compte et la collecte normale sont indépendants. La procédure locale doit traiter les copies, les exports déjà effectués et les sauvegardes. La suppression dans l’application retire les lignes actives SQLite et ne garantit pas un effacement physique du support.

## Plan de partition verrouillé

| Ordre | Ensemble | Usage |
|---|---|---|
| 1 à 5 | Apprentissage | Référence individuelle exclusivement. |
| 6 | Validation | Vérification de la méthode et de la qualité du dispositif, avec le seuil déjà fixé. |
| 7 | Test | Évaluation finale selon le seuil et les règles fixés avant l’examen du test. |

L’attribution est faite par le serveur, sans choix manuel. Une seule session est ouverte à la fois. Elle est clôturable avec au moins cinq durées d’appui, cinq intervalles entre frappes et cinq vitesses souris. Les sessions non clôturées sont exclues. Une session clôturée ne reçoit plus de nouveau lot. Les partitions ne partagent aucune session. Les personnes peuvent être présentes dans les trois partitions, ce qui permet l’évaluation intra-utilisateur. Ce plan n’évalue donc pas la généralisation à des identités inédites.

Avant le recueil, fixer la taille cible, la date de fin, les règles d’exclusion et la précision recherchée sur les erreurs. Le seuil minimal logiciel de deux paires distinctes sert à empêcher un calcul sans effectif suffisant pour la procédure de rééchantillonnage. Il ne constitue pas une taille d’étude recommandée. Documenter les abandons, les sessions incomplètes et les exclusions. Analyser la validation avant le test et ne lire les résultats finaux du test qu’après la clôture du recueil. L’interface sépare les requêtes par partition. La clôture du recrutement et l’interdiction des consultations anticipées relèvent du protocole opérateur.

## Moteur et seuil

Le parcours habituel sélectionne jusqu’à 50 sessions antérieures admissibles du compte. Il exige au moins cinq appuis et cinq vitesses souris par session et cinq références. Il compare les moyennes de durée d’appui, d’intervalle de frappe et de vitesse souris aux médianes individuelles. Chaque écart absolu est divisé par le maximum entre 1,4826 fois l’écart absolu médian, 20 % de la médiane absolue et 1. Un écart arrondi d’au moins 3,5 sur au moins deux caractéristiques déclenche un signalement.

L’étude réutilise ce calcul avec exactement cinq sessions d’apprentissage et exige également cinq intervalles de frappe par session. Le score est le deuxième plus grand écart normalisé. Un score supérieur ou égal à **3,5** correspond à un rejet expérimental. Le seuil est commun à la validation et au test, et il ne se règle pas dans l’interface. Pour modifier le seuil ou la méthode après examen des résultats, définir une nouvelle version et prévoir un nouveau jeu de test indépendant.

## Comparaisons et estimations

Pour chaque partition, retenir les participants ayant leurs cinq références et la session de cette partition clôturées et admissibles. Trier leurs UUID aléatoires et former des paires disjointes. Le participant restant quand l’effectif est impair n’est pas utilisé pour les taux. Dans chaque paire, comparer le premier participant à son propre profil pour l’essai intra-utilisateur et comparer la session du second au profil du premier pour l’essai inter-utilisateurs. Les utilisateurs ne se connectent jamais au compte d’autrui. Leur présence dans le protocole fournit les étiquettes expérimentales. Les essais inter représentent des substitutions simples dans l’exercice guidé.

- **FAR** : essais inter acceptés divisés par les essais inter disponibles.
- **FRR** : essais intra rejetés divisés par les essais intra disponibles.
- **EER** : interpolation du point de croisement FAR/FRR lors d’un balayage des scores. Les ex æquo sont traités ensemble. Le balayage est descriptif et ne modifie pas le seuil opérationnel de 3,5.
- Le rapport indique les participants éligibles, les participants appariés et les effectifs des deux classes. FAR et FRR utilisent des intervalles de Wilson à 95 %. L’IC exploratoire de l’EER utilise 1 000 rééchantillonnages par paires, avec une graine fixe, et les quantiles empiriques à 2,5 % et 97,5 %. Les intervalles sont conditionnels aux paires analysées et peuvent être peu informatifs ou dégénérés sur un petit effectif.
- Les histogrammes utilisent des classes communes et montrent des effectifs intra et inter séparément pour la validation et le test. Les scores sont agrégés, et l’accès est réservé au rôle administrateur déjà existant. Produire les résultats uniquement lorsque les deux classes sont disponibles dans suffisamment de paires.

Une même personne peut apparaître dans les résultats de validation et de test. Les deux partitions ne constituent donc pas des échantillons indépendants pour une comparaison statistique entre leurs taux. L’étude ne mesure ni les changements de matériel, ni les tentatives d’imitation intentionnelle, ni la robustesse en situation réelle.

## Mise en service du pilote

La règle de partition, le seuil et les méthodes ci-dessus s’appliquent sans changement. La collecte est bloquée tant que le backend ne dispose pas d’une notice renseignée et d’une déclaration de validation institutionnelle référencée. Le responsable suit les jours de clôture en UTC à titre indicatif. La vérification de l’attribution des comptes, du calendrier et de la clôture du recueil relève de l’organisation de l’étude.
