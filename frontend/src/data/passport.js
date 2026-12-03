/**
 * Museum Passport (EF-13): badges earned during the visit.
 * Pure function of the visit state, so it can be tested without rendering.
 * Texts live in the i18n dictionaries under `passport.badges.<id>`: name, hint.
 * `icon`: Lucide icon; `to`: where to earn it.
 */
import { Clock, Compass, MessageCircle, ScanSearch, ShieldCheck, Sparkles } from 'lucide-react'
import { ARTIFACTS } from './artifacts'
import { HALLS } from './halls'
import { MEMORIES } from './memoryCrisis'
import { YEARS } from './timeMachine'

const ARTIFACT_COUNT = Object.values(ARTIFACTS).flat().length

export const BADGES = [
  { id: 'explorer', to: '/lobby', icon: Compass, accent: '#2ee6ff', goal: HALLS.length, value: (v) => v.visitedHalls.length },
  { id: 'timeTraveler', to: '/time-machine', icon: Clock, accent: '#b58cff', goal: YEARS.length, value: (v) => v.years.length },
  { id: 'guardian', to: '/mission', icon: ShieldCheck, accent: '#5df2b0', goal: MEMORIES.length, value: (v) => v.savedMemories.length },
  // Half of the objects: curious, without having to read everything.
  { id: 'curious', to: '/lobby', icon: ScanSearch, accent: '#f5b26b', goal: Math.ceil(ARTIFACT_COUNT / 2), value: (v) => v.artifacts.length },
  { id: 'serendipity', to: '/exposition', icon: Sparkles, accent: '#e9b949', goal: 3, value: (v) => v.exhibits.length },
  { id: 'novaFriend', to: null, icon: MessageCircle, accent: '#ff7eb6', goal: 1, value: (v) => (v.novaAsked ? 1 : 0) },
]

/** Each badge with its progress: `{ ...badge, current, done }`. */
export function badgeStatus(visit) {
  return BADGES.map((badge) => {
    const current = Math.min(badge.goal, badge.value(visit))
    return { ...badge, current, done: current >= badge.goal }
  })
}

/** Overall progress of the visit, 0–100 (each badge counts the same). */
export function visitProgress(visit) {
  const list = badgeStatus(visit)
  return Math.round((list.reduce((sum, badge) => sum + badge.current / badge.goal, 0) / list.length) * 100)
}

/** First badge not earned yet (for NOVA's advice), or null. */
export function nextBadge(visit) {
  return badgeStatus(visit).find((badge) => !badge.done) ?? null
}
