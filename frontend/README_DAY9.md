# Jour 9 — Tests et intégration

## Test local

Depuis le dossier `securevote-frontend` :

```bash
npm install
npm run build
npm run dev
```

Ouvrir le serveur Vite, puis `/integration-tests`. Swagger : http://127.0.0.1:8000/docs.

Les tests GET peuvent être exécutés directement. Les tests POST exigent un objet JSON basé sur le schéma exact Swagger et une confirmation explicite, car ils modifient réellement des données. Les résultats HTTP sont affichés sans supposer qu'un succès HTTP vérifie une identité.

## Vérifications manuelles à réaliser sur votre machine

- Pages : Dashboard, Projects/Voting, Biometrics, Mouse Tracking, Behavioral Security, Identity Verification, Audit Logs, Settings.
- Navigateurs Chrome et Edge ; résolutions téléphone 375px, tablette 768px, ordinateur 1440px.
- Console JavaScript, réseau, permissions caméra, CORS ; attention aux différences de ports Vite (5173, 5174).
- La présence d'un code HTTP 422 signifie souvent que les données JSON doivent être alignées avec Pydantic.

## Limites

Aucune API de lecture des logs, d'état réel de session ou de scores n'a été fournie ; l'application n'en simule pas. Le backend local de l'utilisateur n'est pas accessible depuis l'environnement de création. Une compilation réussie n'est pas un test de fonctionnement réel des endpoints, de la caméra ou des navigateurs.
