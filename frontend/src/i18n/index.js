import { useSyncExternalStore } from 'react';
import catalog from './catalog.json' with { type: 'json' };

const supported = ['fr', 'en', 'tr'];
export const locales = { fr: 'fr-FR', en: 'en-GB', tr: 'tr-TR' };
let language = 'fr';
try { const saved = localStorage.getItem('bg_language'); if (supported.includes(saved)) language = saved; } catch { /* Storage may be disabled. */ }
const listeners = new Set();
const normalize = text => text.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
const entries = new Map(Object.entries(catalog).map(([key, value]) => [normalize(key), value]));
const templates = [];
export function getLanguage() { return language; }
export function getLocale() { return locales[language]; }
function updateDocument() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = language;
  document.title = `SecureVote | ${translate('Behavioral Security System')}`;
}
export function setLanguage(next) {
  if (!supported.includes(next) || next === language) return;
  language = next;
  try { localStorage.setItem('bg_language', next); } catch { /* Switching still works without storage. */ }
  updateDocument();
  listeners.forEach(listener => listener());
}
const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
export function useLanguage() { return useSyncExternalStore(subscribe, getLanguage, () => 'fr'); }
export function translate(text) {
  if (typeof text !== 'string' || !text.trim()) return text;
  const normalized = normalize(text);
  let result = entries.get(normalized)?.[language];
  if (result === undefined) {
    for (const [pattern, values] of templates) {
      const match = normalized.match(pattern);
      if (match) { result = values[language].replace(/\{(\d+)\}/g, (_, index) => translate(match[Number(index) + 1])); break; }
    }
  }
  if (result === undefined) return text;
  return (text.match(/^\s*/)?.[0] || '') + result + (text.match(/\s*$/)?.[0] || '');
}
// Only presentation values pass through this helper. API payloads and filter keys retain their original values.
export function translateNode(value) {
  if (typeof value === 'string') return translate(value);
  if (Array.isArray(value)) return value.map(translateNode);
  return value;
}
export function registerTemplates(rows) {
  for (const row of rows) {
    const values = { en: row[0], fr: row[1], tr: row[2] };
    for (const source of [row[0], row[1]]) {
      const pattern = normalize(source).split(/\{\d+\}/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*?)');
      templates.push([new RegExp(`^${pattern}$`), values]);
    }
  }
}
registerTemplates([
  ['Confidence: {0}% · Suggested band: {1} (UI only)', 'Confiance : {0}% · Niveau suggéré : {1} (interface uniquement)', 'Güven: %{0} · Önerilen düzey: {1} (yalnızca arayüz)'],
  ['Source: {0}', 'Source : {0}', 'Kaynak: {0}'],
  ['Telemetry API request failed{0}', 'Échec de la requête de télémétrie{0}', 'Telemetri API isteği başarısız{0}'],
  ['Last event: {0}', 'Dernier événement : {0}', 'Son olay: {0}'],
  ['Last response: {0}', 'Dernière réponse : {0}', 'Son yanıt: {0}'],
  ['Local collection: {0}', 'Collecte locale : {0}', 'Yerel veri toplama: {0}'],
  ['{0} keyboard · {1} mouse (local)', '{0} clavier · {1} souris (local)', '{0} klavye · {1} fare (yerel)'],
  ['{0} keyboard / {1} mouse', '{0} clavier / {1} souris', '{0} klavye / {1} fare'],
  ['{0} % (regularity)', '{0} % (régularité)', '{0} % (düzenlilik)'],
  ['{0}–{1} of {2}', '{0}–{1} sur {2}', '{2} sonuçtan {0}–{1}'],
  ['Request failed (HTTP {0}).', 'Échec de la requête (HTTP {0}).', 'İstek başarısız (HTTP {0}).'],
  ['Camera access failed: {0}', 'Accès caméra impossible : {0}', 'Kamera erişimi başarısız: {0}'],
  ['Verification failed: {0}. No identity was validated.', 'Échec de la vérification : {0}. Aucune identité n’a été validée.', 'Doğrulama başarısız: {0}. Kimlik doğrulanmadı.'],
  ['Send failed{0}. Check the server and CORS.', 'Envoi échoué{0}. Vérifie le serveur et CORS.', 'Gönderim başarısız{0}. Sunucuyu ve CORS ayarlarını kontrol edin.'],
  ['Sending unconfirmed ({0}). Data stays in memory.', 'Envoi non confirmé ({0}). Les données restent en mémoire.', 'Gönderim onaylanmadı ({0}). Veriler bellekte kalır.'],
  ['Limit of {0} events reached. Automatic stop.', 'Limite de {0} événements atteinte. Arrêt automatique.', '{0} olay sınırına ulaşıldı. Otomatik durduruldu.'],
  ['{0} events sent to FastAPI in batches of up to {1}.', '{0} événements envoyés à FastAPI en paquets de {1} maximum.', '{0} olay en fazla {1} olaylık paketlerle FastAPI’ye gönderildi.'],
  ['Sending interrupted ({0}): {1}. {2} events confirmed; the others stay in memory. Check /docs.', 'Envoi interrompu ({0}) : {1}. {2} événements confirmés; les autres restent en mémoire. Vérifiez /docs.', 'Gönderim kesildi ({0}): {1}. {2} olay onaylandı; diğerleri bellekte kalır. /docs sayfasını kontrol edin.'],
  ['Identity verification: {0}', 'Vérification d’identité : {0}', 'Kimlik doğrulama: {0}'],
  ['Project {0}', 'Projet {0}', 'Proje {0}'],
  ['{0}: response received.', '{0}: réponse reçue.', '{0}: yanıt alındı.'],
]);
updateDocument();
