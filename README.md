# Behaviorguard — projet intégré

## Lancement (développement)

### Backend
```bash
cd backend
python -m venv .venv
# Git Bash Windows : source .venv/Scripts/activate
python -m pip install -r requirements.txt
cp .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"
# Dans backend/.env, remplacer JWT_SECRET par la valeur aléatoire générée
python -m uvicorn app.main:app --reload --port 8001
```
Backend : http://127.0.0.1:8001/docs et /health

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Frontend : http://localhost:5173 (ou port indiqué par Vite).

## Fonctionnalités intégrées
- Authentification JWT/Argon2id, révocation de jetons, profil; connexion React réelle.
- Création et lecture de projets, vote authentifié (un vote par utilisateur et par projet).
- Télémétrie clavier/souris agrégée : collecte et stockage de compteurs et moyennes, pas de frappes brutes.
- Dashboard, audit utilisateur et résumé des sessions.
- Endpoint de vivacité retournant `UNAVAILABLE` : aucune vérification biométrique réelle implémentée.

## Limites et précautions
Cette version fournit de nouveaux schémas pour les routes annoncées car le backend historique n'a pas été fourni. Les clients du backend historique devront adapter leurs champs. Les scores biométriques ne sont ni simulés ni revendiqués.
Le JWT est conservé dans sessionStorage pour ce prototype universitaire : pour la production, envisager une session serveur avec cookie HttpOnly, CSRF, rate limiting, migrations Alembic, politique de confidentialité et HTTPS.
`create_all` ne remplace pas les migrations. Ne pas publier l'application en l'état.

## Alignement avec l'affiche de présentation
Lire [ALIGNEMENT_AFFICHE.md](ALIGNEMENT_AFFICHE.md) pour les correspondances entre objectifs annoncés, fonctionnalités présentes et limites de validité biométrique.
