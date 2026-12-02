import fr from '../data/i18n/fr.json'
import en from '../data/i18n/en.json'
import ar from '../data/i18n/ar.json'

export const DICTIONARIES = { fr, en, ar }
export const LANGUAGES = [
  { code: 'fr', label: 'FR', name: 'Français', dir: 'ltr' },
  { code: 'en', label: 'EN', name: 'English', dir: 'ltr' },
  { code: 'ar', label: 'ع', name: 'العربية', dir: 'rtl' },
]
export const DEFAULT_LANGUAGE = 'fr'

function lookup(dictionary, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dictionary)
}

/**
 * Pure translation function: `translate('ar', 'nav.menu')`.
 * Falls back to French, then to the key itself, so a missing string is
 * visible during development instead of crashing the page.
 * `{name}` placeholders are replaced from `params`.
 */
export function translate(lang, key, params) {
  let value = lookup(DICTIONARIES[lang], key)
  if (typeof value !== 'string') value = lookup(DICTIONARIES[DEFAULT_LANGUAGE], key)
  if (typeof value !== 'string') return key
  if (!params) return value
  return value.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
}

export function directionOf(lang) {
  return LANGUAGES.find((l) => l.code === lang)?.dir ?? 'ltr'
}
