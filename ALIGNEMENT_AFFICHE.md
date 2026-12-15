# Behaviorguard — Correspondance avec l'affiche universitaire

## Objectif annoncé
Collecter les interactions clavier/souris, analyser des habitudes, identifier des anomalies **potentielles**, guider la vérification, conserver un historique technique et montrer des données réelles au tableau de bord.

## Implémentation disponible dans cette version
- Collecte clavier et souris dans le navigateur, transmission avec JWT à `POST /security/process-telemetry`.
- Stockage SQL de **caractéristiques numériques agrégées uniquement** dans `behavioral_features`, sans stockage de textes saisis ni trajectoires brutes.
- Moyennes de session correctes lors d'envois en plusieurs lots (sommes + nombres d'échantillons).
- Profil statistique historique utilisant au minimum **5 autres sessions**, chacune avec 5 mesures de durée clavier et 5 vitesses souris.
- Comparaison via médianes et dispersion robuste, résultat `LEARNING`, `INSUFFICIENT_DATA`, `CONSISTENT` ou `POTENTIAL_ANOMALY`.
- Journal d'audit en cas d'anomalie potentielle, sans attribuer automatiquement une identité ni verrouiller un compte.
- Tableau de bord montrant les événements réellement reçus et les journaux remontés de FastAPI.
- Création de projet et vote réellement reliés aux endpoints existants.
- Routes existantes préservées : `/`, `/health`, `/projects/`, `/projects/vote`, `/security/process-telemetry`, `/auth/verify-interactive-liveness`, `/auth/*`.

## Limites essentielles — à expliquer pendant la soutenance
- Le **profil n'est pas enrôlé par une cérémonie d'identification forte** : les sessions connectées ne sont pas nécessairement légitimes. Ne pas utiliser la sortie comme preuve d'identité.
- Le détecteur est **statistique exploratoire** et non un modèle d'IA entraîné : pas de classification ML, pas de taux d'erreur mesuré.
- `confidence_score` et `behavioral_confidence` sont `null`; le backend ne fabrique pas de pourcentage de sécurité.
- `session_state` reste `UNKNOWN` et aucun verrouillage n'est implémenté; les alertes ne remplacent pas une décision de sécurité validée.
- La vraie détection de vivacité reste `UNAVAILABLE`.
- Les facteurs de contexte (appareil, main utilisée, accessibilité) ne sont pas encore normalisés.
- L'affiche mentionne analyse continue et intervention automatisée : **ce sont encore des objectifs, pas des fonctions validées**.
- Pour la production : migrations Alembic, durcissement JWT, limitation de débit, consentement explicite, durée de conservation, calibration sur jeu de test, mesure des faux positifs et protection de l'enrôlement.

## Démarrage
Backend : créer `.env` à partir de `.env.example`, renseigner `JWT_SECRET` avec une nouvelle clé aléatoire, puis `python -m pip install -r requirements.txt` et `python -m uvicorn app.main:app --port 8001`.
Frontend : `npm install` puis `npm run dev` dans `frontend/`, en conservant `VITE_API_URL=http://127.0.0.1:8001`.
Tests backend : `python -m pytest -q` (10 tests réussis dans l'environnement de préparation).
La compilation Vite n'a pas pu être confirmée ici (installation npm expirée).

## Note base de données
Le modèle `behavioral_features` est **une nouvelle table**, créée au démarrage dans SQLite. Sauvegarder votre base de développement avant adoption. Un outil de migrations sera requis pour évoluer proprement sur PostgreSQL.
