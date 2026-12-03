import { useMemo } from 'react'
import { useMemoryCrisis } from '../app/MemoryCrisisContext'
import { useProgress } from '../app/ProgressContext'
import { badgeStatus, visitProgress } from '../data/passport'

/**
 * Museum Passport (EF-13): the whole visit in one object, with its badges.
 * `visit` is what the badge rules read (data/passport.js).
 */
export function usePassport() {
  const progress = useProgress()
  const crisis = useMemoryCrisis()
  const { visitedHalls, years, artifacts, exhibits, novaAsked } = progress
  const visit = useMemo(
    () => ({ visitedHalls, years, artifacts, exhibits, novaAsked, savedMemories: crisis.saved }),
    [visitedHalls, years, artifacts, exhibits, novaAsked, crisis.saved],
  )
  const badges = useMemo(() => badgeStatus(visit), [visit])
  return { visit, badges, percent: visitProgress(visit), progress, crisis }
}
