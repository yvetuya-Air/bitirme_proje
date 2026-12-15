# Behaviorguard 2.0 — Étape 1 : intégration frontend/backend

## Corrigé
- Page **Audit Logs** : lecture des événements réels depuis `GET /audit-logs/` avec le JWT de la session ; rafraîchissement manuel et états d’erreur visibles.
- Les événements persistants FastAPI et événements locaux temporaires sont désormais **séparés** par un sélecteur. L’export CSV reflète la source sélectionnée.
- **Dashboard** : une erreur de chargement de FastAPI n'est plus silencieuse.
- Commentaires techniques obsolètes retirés du client et du serveur.

## Démarrage local (Windows, PowerShell)
Dans `Behaviorguard/backend`, installer `python -m pip install -r requirements.txt`, puis créer un `.env` contenant `JWT_SECRET=<secret aléatoire de 32 octets minimum>`. Ne pas publier cette valeur. Lancer `python -m uvicorn app.main:app --host 127.0.0.1 --port 8001`.
Dans un **deuxième terminal**, exécuter `cd Behaviorguard/frontend`, `npm install`, puis `npm run dev`.
Accéder à **http://localhost:5173** depuis la même machine, pas à l'adresse IP du réseau : une origine HTTP sur une IP locale peut être bloquée lorsqu'elle appelle l'adresse loopback `127.0.0.1` (Private Network Access).
Dans `frontend/.env`, `VITE_API_URL=http://127.0.0.1:8001`.

## Vérification manuelle
1. Créer un compte (mot de passe >=12 caractères), puis se connecter.
2. Aller à **Behavioral Security** ; démarrer une session, interagir avec le clavier et la souris, arrêter et envoyer volontairement la télémétrie.
3. Ouvrir **Audit Logs**, choisir la source **FastAPI**, puis cliquer sur « Actualiser le serveur ». Les événements envoyés doivent être visibles.
4. Choisir la source **Navigateur** pour comparer les événements temporaires.
5. Vérifier la page **Dashboard** : elle ne doit pas masquer une erreur réseau.

## Limites non modifiées
Cette étape **ne crée pas** de modèle IA entraîné, de score biométrique fiable, ni de reconnaissance faciale. Les états inconnus sont conservés. Aucune preuve de précision ou de conformité professionnelle n'est revendiquée.
