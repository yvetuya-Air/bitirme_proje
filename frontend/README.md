# SecureVote — Jour 10 / architecture finale

Frontend React + Vite. Inclut les modules Jours 1–9, les pages System Status et About, les services dédiés et les composants réutilisables.

## Démarrage

```bash
cd frontend
npm install
npm run build
npm run dev
```

Utiliser le lien `Local:` imprimé par Vite. Si le dossier extrait s’appelle `securevote-jour10`, **entrer dans `frontend`**, qui contient `package.json`.

Copier `.env.example` vers `.env` pour personnaliser `VITE_API_URL`. Valeur par défaut : `http://127.0.0.1:8000`. Activer CORS pour l'origine Vite côté FastAPI.

## Contraintes

- Aucun faux backend. Les endpoints réels sont centralisés dans `src/services/api.js`.
- Les POST de projets, vote, vivacité et télémétrie doivent correspondre aux schémas Pydantic présents dans `/docs`.
- Les scores et statuts biométriques ne sont pas inventés ; l'authentification UI reste une démonstration.
- Les journaux locaux ne remplacent pas un système de journalisation d'audit côté serveur.
- Les composants et hooks de regroupement ajoutés au Jour 10 offrent une architecture d'extension ; certaines anciennes fonctionnalités sont toujours implémentées dans leurs composants d'origine.
- La marque graphique est actuellement un composant React `Logo.jsx`; aucun `logo.png` artificiel n'est fourni.

## Tests recommandés

Exécuter `npm run build`, ouvrir chaque page, puis `Integration Tests` pour les appels GET. Ne soumettre les POST qu'avec les payloads confirmés dans Swagger. Tester Chrome, Edge et les formats mobile/tablette.

## Interface languages

Use the language selector on the login page or in the application header to choose Français, English, or Türkçe. The selection is saved in browser storage; French is the default. Switching languages preserves form input and active sessions. Dates use the selected locale. API paths, payload values and user-created project content stay unchanged.

Translations are maintained in `src/i18n/catalog.json`, with dynamic message templates in `src/i18n/index.js`. Run `npm run test:i18n` to check language selection and translation behavior. Keyboard test sentences use the language selected when the component opens and stay fixed during collection so typing scores remain consistent.
