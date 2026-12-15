# Démarrer Behaviorguard sous Windows

Installez Python avec le module `venv`, ainsi que Node.js et npm. La validation a utilisé Python 3.13 et Node.js 24.

Dans PowerShell, depuis le dossier qui contient `Behaviorguard` :

```powershell
.\Behaviorguard\start-behaviorguard.ps1
```

Depuis `Behaviorguard`, utilisez `.\start-behaviorguard.ps1`. Un chemin absolu permet de lancer le script depuis n’importe quel dossier.

Le script prépare les dépendances, vérifie les ports et contrôle les réponses HTTP. Lorsque les deux services sont prêts, ouvrez [SecureVote](http://127.0.0.1:5173/). [Le diagnostic FastAPI](http://127.0.0.1:8001/health) contrôle SQLite. [Swagger](http://127.0.0.1:8001/docs) affiche les routes.

Gardez le terminal ouvert. **Ctrl+C** arrête les deux services. Le mode `-CheckOnly` contrôle leur disponibilité puis les arrête.

## Configuration et dépannage

- FastAPI résout le chemin SQLite relatif depuis `backend`. La base par défaut est `backend/behaviorguard.db`. Les tables manquantes sont créées au démarrage.
- La priorité de configuration backend est la variable d’environnement, puis `backend/.env`, puis `backend/.env.local`. En l’absence de secret JWT, le lanceur crée `backend/.env.local` avec un secret aléatoire. Un secret configuré mais trop court doit être corrigé à sa source. Un changement de secret invalide les anciens jetons.
- Si un port est occupé, identifiez le service avec `Get-Process -Id <PID>`, puis fermez le service concerné avant de relancer. Le lanceur utilise les ports 8001 et 5173.
- Pour une autre URL d’API, modifiez `VITE_API_URL` dans `frontend/.env.local` et redémarrez Vite. Autorisez l’origine exacte du frontend dans `CORS_ORIGINS`. Settings affiche le diagnostic et l’heure du dernier contrôle.
- Pour un démarrage manuel de FastAPI, placez-vous dans `backend` et exécutez `.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001`.
- Si npm signale des dépendances incohérentes, lancez `npm.cmd ci` depuis `frontend`. Pour suivre une erreur de démarrage, ouvrez un second terminal dans `Behaviorguard`.

```powershell
Get-Content .\.behaviorguard-logs\backend-error.log -Tail 30 -Wait
Get-Content .\.behaviorguard-logs\frontend-error.log -Tail 30 -Wait
```

## Validation

Depuis `Behaviorguard` :

```powershell
Push-Location backend
.\.venv\Scripts\python.exe -m pytest -q
Pop-Location
Push-Location frontend
node --test
npm.cmd run build
Pop-Location
```

Pour essayer l’expérience guidée, envoyez l’exercice clavier, ouvrez Mouse Tracking et vérifiez le même identifiant. Cliquez les six cibles, arrêtez la collecte et envoyez les données. Retrouvez la session dans Dashboard et ses envois dans Audit Logs. Après cinq sessions complètes, une session supplémentaire peut être comparée à cette référence.

## Tests Playwright en navigateur

Depuis `Behaviorguard`, avec les dépendances Python déjà installées dans `backend/.venv` :

```powershell
Push-Location frontend
npm.cmd ci
$env:BG_E2E_BROWSER = 'chrome'
npm.cmd run test:e2e
Pop-Location
```

Cette commande utilise Chrome s’il est installé. Pour utiliser le Chromium fourni par Playwright,
exécutez `npx.cmd playwright install chromium` depuis `frontend` et retirez `BG_E2E_BROWSER` de la session PowerShell.

La suite lance ses propres services sur deux ports de bouclage libres, signe les jetons avec un secret
éphémère et supprime sa base SQLite temporaire en fin de test. Elle exerce les formulaires, les protections
JWT, la collecte clavier et les six cibles souris. Les gestes sont automatisés par Playwright. Leurs
mesures servent à vérifier le logiciel et les seuils existants.
