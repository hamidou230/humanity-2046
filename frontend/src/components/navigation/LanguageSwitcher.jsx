import { useI18n } from '../../i18n/I18nContext'
import { LANGUAGES } from '../../i18n/translate'

export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n()
  return (
    <div role="group" aria-label={t('nav.language')} className="flex items-center rounded-full border border-ink/10 p-0.5">
      {LANGUAGES.map((language) => {
        const active = language.code === lang
        return (
          <button
            key={language.code}
            type="button"
            lang={language.code}
            aria-pressed={active}
            aria-label={language.name}
            onClick={() => setLang(language.code)}
            className={`min-w-9 rounded-full px-2.5 py-1.5 font-tech text-[0.65rem] tracking-widest transition-colors ${
              active ? 'bg-neon/15 text-neon' : 'text-ink-dim hover:text-ink'
            }`}
          >
            {language.label}
          </button>
        )
      })}
    </div>
  )
}
