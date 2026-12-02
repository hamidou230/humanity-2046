import { I18nProvider } from '../i18n/I18nProvider'
import { SettingsProvider } from './SettingsProvider'

/** All global providers in one place (language, settings; passport in phase 6). */
export function AppProviders({ children }) {
  return (
    <I18nProvider>
      <SettingsProvider>{children}</SettingsProvider>
    </I18nProvider>
  )
}
