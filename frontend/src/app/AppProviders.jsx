import { I18nProvider } from '../i18n/I18nProvider'
import { ProgressProvider } from './ProgressProvider'
import { SettingsProvider } from './SettingsProvider'

/** All global providers in one place (language, settings, visit progress). */
export function AppProviders({ children }) {
  return (
    <I18nProvider>
      <SettingsProvider>
        <ProgressProvider>{children}</ProgressProvider>
      </SettingsProvider>
    </I18nProvider>
  )
}
