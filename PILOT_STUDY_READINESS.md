# Préparation du pilote — Behaviorguard BG-RESEARCH-1

**État actuel : collecte humaine non prête.** La configuration locale ne fournit pas le contact du responsable, la durée de conservation, les personnes habilitées, la procédure pour les sauvegardes et exports, ni la déclaration de validation institutionnelle accompagnée d’une référence. Aucun participant humain n’a été recruté ni mesuré.

## Audit du protocole et des documents

Le protocole, le guide des participants et le rapport de validation de l’étape précédente ont été confrontés au code. Le serveur attribue les sessions 1 à 5 à l’apprentissage, la 6 à la validation et la 7 au test. Il exige cinq appuis, cinq intervalles de frappe et cinq vitesses souris pour clore. L’évaluation utilise les cinq sessions d’apprentissage clôturées et admissibles comme seule référence. Elle combine essais intra et inter par paires disjointes. Le seuil de rejet **3,5**, les méthodes FAR, FRR et EER et la règle d’exclusion n’ont pas changé. Le balayage des scores pour l’EER n’ajuste pas ce seuil.

L’audit a relevé deux écarts opérationnels. La notice pouvait être incomplète tout en laissant démarrer la collecte. L’API utilisait un schéma commun qui acceptait des champs inutiles et pouvait enregistrer un lot sans mesure exploitable. Le mode étude exige désormais la préparation administrative côté serveur et accepte uniquement les trois types numériques prévus. Le retrait reste possible lorsque la collecte est bloquée.

## Contrôles disponibles

| Contrôle | Vérification |
|---|---|
| Consentement et pseudonyme | Consentement explicite à la version courante, compte authentifié et pseudonyme unique par participation. |
| Progression et qualité | Ordre et partition imposés par le serveur. Compteurs d’admissibilité, sessions incomplètes et confirmation de clôture visibles. |
| Préparation du responsable | Suivi réservé aux administrateurs avec pseudonymes, consentement courant, sessions et jours de clôture en UTC. Les noms de compte et scores individuels ne figurent pas dans ce suivi. |
| Consignes | Phrase publique en français et parcours existant de six cibles. Les graphiques de frappe et de souris sont masqués pendant le parcours d’étude. |
| Confidentialité | La notice affiche les informations configurées ou les champs manquants. Le retrait supprime les lignes d’étude actives. La procédure relative aux copies, exports et sauvegardes relève du responsable. |

## Mise en service après validation

Dans l’environnement du backend, renseigner `PILOT_CONTACT`, `PILOT_RETENTION`, `PILOT_DATA_ACCESS` et `PILOT_BACKUPS_EXPORTS` avec le contenu réel de la notice. Ajouter `PILOT_INSTITUTIONAL_REFERENCE` et confirmer `PILOT_INSTITUTIONALLY_VALIDATED=true` seulement lorsque le protocole et la notice ont été validés selon la procédure de l’établissement. Le logiciel contrôle leur présence. La réalité de l’approbation est à vérifier auprès de l’établissement.

Le responsable attribue un compte dédié par personne, organise les séances sur plusieurs jours si possible, fixe la taille cible et la clôture de l’étude et contrôle la constance du matériel. Le logiciel ne vérifie pas l’identité physique, le calendrier réel ni le matériel. L’autorisation de consulter le test final après clôture reste une règle opératoire.
