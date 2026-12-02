import { createContext, useContext } from 'react'

export const SettingsContext = createContext(null)

/** `const { reducedMotion, toggleMotion } = useSettings()` */
export function useSettings() {
  const value = useContext(SettingsContext)
  if (!value) throw new Error('useSettings must be used inside <SettingsProvider>')
  return value
}
