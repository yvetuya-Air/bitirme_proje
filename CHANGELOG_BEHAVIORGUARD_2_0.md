# Behaviorguard 2.0 — Diagnostic et corrections

## Démarrage et connexion

- Les chemins relatifs de configuration et de SQLite dépendaient du dossier courant. FastAPI les résout depuis `backend`. Le lanceur fixe les dossiers de travail, gère les dépendances et le secret local, vérifie les ports et attend les réponses HTTP.
- Le client HTTP distingue les identifiants incorrects, la session expirée, le refus d’accès, les erreurs de transport et les réponses serveur. Les réponses 500 restent lisibles en CORS. Settings affiche le statut et l’heure de la vérification.

## Collecte, analyse et restitution

- La collecte guidée clavier envoie les durées, les WPM et la régularité. Le parcours souris compte six cibles et mesure vitesse, accélération, changements de direction et intervalles entre clics. Les coordonnées utilisées pour la trajectoire restent dans le navigateur, y compris dans le parcours combiné.
- Les parcours guidés partagent l’identifiant de session. Chaque lot des nouveaux clients porte un identifiant stable pour dédupliquer les retransmissions et leurs événements d’audit.
- L’analyse conserve la médiane et l’écart absolu médian. Elle utilise jusqu’à 50 sessions antérieures admissibles du compte. Les résultats sont persistés dans une nouvelle table et incluent les écarts par caractéristique lorsque la référence est suffisante. Le calcul statistique est isolé pour une future évaluation d’Isolation Forest.
- Dashboard affiche les sessions, les comparaisons abouties, les sessions ayant eu un écart potentiel et les mesures historiques. Les compteurs d’analyse reposent sur les résultats enregistrés à partir de cette version. Audit Logs utilise les identifiants du serveur et conserve son actualisation manuelle.
- Security Verification affiche les trois scores comme indisponibles. L’état statistique comportemental vient de FastAPI. L’aperçu caméra facultatif reste local.

## Validation

- 12 tests backend et 11 tests frontend réussis. Compilation React réussie avec avertissement sur la taille d’un bundle.
- Démarrage de FastAPI et Vite vérifié depuis le dossier parent et libération des deux ports constatée après `-CheckOnly`.
- Test HTTP sur une base isolée avec inscription, connexion, tableau de bord vide puis alimenté, envoi clavier et souris sous un même identifiant, et lecture des journaux.
- Affichage de la connexion observé dans Chrome. La soumission des formulaires et les gestes de collecte dans le navigateur restent à valider.

## Suites proposées

- Automatiser dans Chrome le parcours complet, y compris la frappe, les six cibles et le diagnostic Settings.
- Mesurer les faux positifs sur des sessions répétées avant de comparer Isolation Forest au moteur statistique.
- Définir une durée de rétention des agrégats et versionner les prochaines évolutions du schéma SQLite.
