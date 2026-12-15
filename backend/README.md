# Behaviorguard — backend Jour 2 (authentification)

**Important :** cette archive étend uniquement le socle Jour 1. Elle ne contient pas les anciennes routes `/projects/`, `/projects/vote`, `/auth/verify-interactive-liveness`, `/security/process-telemetry` : leurs fichiers sources n'ont pas été fournis. **Ne remplacez pas votre ancien backend par ce scaffold.** Fusionner les routers avec l'application existante après inspection.

## Démarrage (Git Bash / Windows)

```bash
python -m venv .venv
source .venv/Scripts/activate
python -m pip install -r requirements.txt
cp .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Copiez la chaîne générée dans `JWT_SECRET=` du `.env` (jamais dans Git). Puis :

```bash
python -m uvicorn app.main:app --reload --port 8001
python -m pytest tests -q
```

- Swagger : http://127.0.0.1:8001/docs
- `POST /auth/register` : `{ "username": "student", "password": "a-long-secret-password" }`
- `POST /auth/login` : mêmes champs, renvoie un JWT Bearer avec expiration.
- `GET /auth/me` : Authorization: Bearer `<token>`.
- `POST /auth/logout` : même en-tête ; révoque le jeton via haché SHA-256 de son jti.
- `GET /health` : santé SQLite.

## Permissions

Toute inscription publique crée un rôle `user`. Le privilège `admin` ne peut pas être attribué dans une requête d'inscription. Les routes nécessitant un administrateur peuvent utiliser `Depends(admin_user)` ; aucune route de promotion publique n'est fournie. Créer un administrateur uniquement via une procédure de provisioning hors API publique validée par l'exploitant.

## Sécurité et limites

- Mots de passe Argon2id, JWT HS256 avec secret externe obligatoire d'au moins 32 octets, 30 minutes par défaut, révocation par identifiant de jeton en base.
- Déconnecter le frontend signifie également effacer son jeton côté client. Préférer un stockage en mémoire et éviter localStorage pour les jetons.
- Le frontend démo existant n'est pas encore une authentification réelle.
- `create_all()` est une commodité de développement ; utiliser Alembic avant un déploiement ou une migration de schéma.
- Ajouter un contrôle de débit sur login/register, une politique de mots de passe renforcée, HTTPS, rotation des secrets et nettoyage des jetons expirés avant une mise en production.
- Les routes privées de l'ancien backend ne sont PAS sécurisées automatiquement par cet ajout : elles doivent être étudiées et protégées individuellement.
