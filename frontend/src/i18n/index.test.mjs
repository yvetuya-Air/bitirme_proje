import assert from 'node:assert/strict';
import { test } from 'node:test';
import catalog from './catalog.json' with { type: 'json' };

const saved = new Map();
globalThis.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
globalThis.document = { documentElement: { lang: '' }, title: '' };
const { translate, translateNode, setLanguage, getLanguage, getLocale } = await import('./index.js');

test('all catalog entries have three nonempty translations', () => {
  for (const entry of Object.values(catalog)) for (const language of ['fr', 'en', 'tr']) assert.ok(entry[language]?.trim());
});
test('language selection changes UI copy, locale, document language and saved preference', () => {
  for (const [language, locale, label] of [['en', 'en-GB', 'Secure sign in'], ['tr', 'tr-TR', 'Güvenli giriş'], ['fr', 'fr-FR', 'Connexion sécurisée']]) {
    setLanguage(language);
    assert.equal(translate('Connexion sécurisée'), label);
    assert.equal(getLocale(), locale);
    assert.equal(document.documentElement.lang, language);
    assert.equal(saved.get('bg_language'), language);
  }
  setLanguage('invalid');
  assert.equal(getLanguage(), 'fr');
});
test('dynamic copy translates without changing technical values', () => {
  setLanguage('tr');
  assert.equal(translate('Dernier événement : 22/10/2026'), 'Son olay: 22/10/2026');
  assert.equal(translate('1–10 sur 25'), '25 sonuçtan 1–10');
  assert.equal(translate('Request failed (HTTP 403).'), 'İstek başarısız (HTTP 403).');
  assert.equal(translate('Accès caméra impossible : autorisation refusée'), 'Kamera erişimi başarısız: izin reddedildi');
  assert.equal(translate('GET /projects/'), 'GET /projects/');
  assert.equal(translate('http://127.0.0.1:8001'), 'http://127.0.0.1:8001');
  assert.equal(translate('Unlisted project title'), 'Unlisted project title');
  assert.equal(translate(' Session : '), ' Oturum: ');
  assert.deepEqual(translateNode(['Keyboard', 42, null]), ['Klavye', 42, null]);
});
test('switching works when browser storage is disabled', () => {
  globalThis.localStorage.setItem = () => { throw new Error('Storage unavailable'); };
  setLanguage('en');
  assert.equal(getLanguage(), 'en');
  assert.equal(translate('Mot de passe'), 'Password');
});
