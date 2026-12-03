import { I18nProvider } from '../i18n/I18nProvider'
import { MemoryCrisisProvider } from './MemoryCrisisProvider'
import { ProgressProvider } from './ProgressProvider'
import { SettingsProvider } from './SettingsProvider'

/** All global providers in one place (language, settings, visit progress, Memory Crisis). */
export function AppProviders({ children }) {
  return (
    <I18nProvider>
      <SettingsProvider>
        <ProgressProvider>
          <MemoryCrisisProvider>{children}</MemoryCrisisProvider>
        </ProgressProvider>
      </SettingsProvider>
    </I18nProvider>
  )
}
