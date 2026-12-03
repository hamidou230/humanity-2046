import { createContext, useContext } from 'react'

export const ProgressContext = createContext(null)

/**
 * `const { visitedHalls, markHallVisited, lastHallId, years, artifacts, exhibits, novaAsked,
 *   trackYear, trackArtifact, trackExhibit, trackNova, resetPassport } = useProgress()`
 */
export function useProgress() {
  const value = useContext(ProgressContext)
  if (!value) throw new Error('useProgress must be used inside <ProgressProvider>')
  return value
}
