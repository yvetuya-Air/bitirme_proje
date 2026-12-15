import { getLocale } from '../i18n';
export function formatDate(value){if(!value)return '—';const d=new Date(value);return Number.isNaN(d.getTime())?'—':d.toLocaleString(getLocale());}
