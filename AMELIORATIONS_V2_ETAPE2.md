# Behaviorguard 2.0 — Étape 2 — Biométrie guidée

## Modifications
- Les pages Keyboard Biometrics et Mouse Tracking partagent désormais un identifiant de session **par utilisateur et par onglet**. Cela permet à l’analyse statistique backend d'utiliser les deux modalités dans la même session.
- La page Keyboard envoie le contrat réel attendu par `POST /security/process-telemetry` (`session_id`, `keyboard_events`, `mouse_events`). Le problème de payload incompatible (HTTP 422) est corrigé.
- Les caractères saisis ne sont pas envoyés. La clé individuelle n'est plus mémorisée dans le tableau d'événements, seule la catégorie `Character` ou `Backspace` est conservée en mémoire temporairement.
- La page Mouse présente un parcours de six cibles et envoie seulement les vitesses et distances calculées, **sans coordonnées brutes**.
- Un bouton « Nouvelle session expérimentale » permet de passer à l’expérience suivante **après** avoir envoyé clavier et souris.
- Les réponses de l'API sont prises en compte par les composants et leurs résultats apparaissent dans les journaux.

## Démarrage
Depuis `backend` : créer `backend/.env` avec `JWT_SECRET` secret de 32 octets minimum ; `python -m pip install -r requirements.txt` puis `python -m uvicorn app.main:app --reload --port 8001`.
Depuis `frontend` dans un deuxième terminal : `npm install` puis `npm run dev`. Naviguer vers `http://localhost:5173`.

## Protocole de test
1. Créer/ouvrir un compte. Aller dans Keyboard Biometrics : Start Collection, recopier le texte, Stop Collection, Send Data ; vérifier l'acceptation API.
2. Sans cliquer « Nouvelle session », aller dans Mouse Tracking, Start Collection, suivre les cibles et déplacer la souris, Stop Collection, Send Data.
3. Consulter Audit Logs (source FastAPI) pour les événements `Telemetry batch received`.
4. Cliquer « Nouvelle session expérimentale » sur une des deux pages et répéter pour cinq sessions **complètes** différentes, avec au moins 5 échantillons clavier et souris par session.
5. À la sixième session, comparer le résultat à l'historique (`LEARNING`, `CONSISTENT` ou `POTENTIAL_ANOMALY`, sans garantie de détection).

## Limites
Cette version utilise **un modèle statistique**, pas un classificateur d'IA entraîné. Les scores de confiance d'identité ne sont pas validés. Les tests du frontend et du backend doivent être exécutés dans le contexte du déploiement local.
