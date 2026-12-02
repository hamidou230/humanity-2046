import { useCallback, useEffect, useMemo, useState } from 'react'
import { I18nContext } from './I18nContext'
import { DEFAULT_LANGUAGE, DICTIONARIES, directionOf, translate } from './translate'
import { readStorage, writeStorage } from '../utils/storage'

const STORAGE_KEY = 'h2046.lang'

function initialLanguage() {
  const saved = readStorage(STORAGE_KEY)
  if (saved && DICTIONARIES[saved]) return saved
  const browser = (typeof navigator !== 'undefined' && navigator.language?.slice(0, 2)) || ''
  return DICTIONARIES[browser] ? browser : DEFAULT_LANGUAGE
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLanguage)
  const dir = directionOf(lang)

  // Keep <html lang dir> in sync: this is what flips the whole layout to RTL.
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
  }, [lang, dir])

  const setLang = useCallback((next) => {
    if (!DICTIONARIES[next]) return
    setLangState(next)
    writeStorage(STORAGE_KEY, next)
  }, [])

  const value = useMemo(
    () => ({ lang, dir, setLang, t: (key, params) => translate(lang, key, params) }),
    [lang, dir, setLang],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
