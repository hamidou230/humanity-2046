import { useCallback, useMemo, useState } from 'react'
import { ProgressContext } from './ProgressContext'
import { HALLS } from '../data/halls'
import { readStorage, writeStorage } from '../utils/storage'

const STORAGE_KEY = 'h2046.visited'
// Museum Passport (EF-13): what else the visitor did. Only ids, no personal data.
const PASSPORT_KEY = 'h2046.passport'
// `badgesSeen`: badges already announced (the « Badge débloqué » message shows once).
const EMPTY = { years: [], artifacts: [], exhibits: [], novaAsked: false, badgesSeen: [] }

function loadVisited() {
  try {
    const ids = JSON.parse(readStorage(STORAGE_KEY) ?? '[]')
    return Array.isArray(ids) ? ids.filter((id) => HALLS.some((hall) => hall.id === id)) : []
  } catch {
    return []
  }
}

function loadPassport() {
  try {
    const saved = JSON.parse(readStorage(PASSPORT_KEY) ?? '{}')
    const list = (value) => (Array.isArray(value) ? value : [])
    return { years: list(saved.years), artifacts: list(saved.artifacts), exhibits: list(saved.exhibits), novaAsked: saved.novaAsked === true, badgesSeen: list(saved.badgesSeen) }
  } catch {
    return EMPTY
  }
}

/**
 * Visit progress (EF-02 / EF-04) and Museum Passport (EF-13). Persists during
 * the visit in localStorage. `lastHallId` lets the lobby place the visitor
 * back in front of the door they came out of.
 */
export function ProgressProvider({ children }) {
  const [visitedHalls, setVisitedHalls] = useState(loadVisited)
  const [lastHallId, setLastHallId] = useState(null)
  const [passport, setPassport] = useState(loadPassport)

  const markHallVisited = useCallback((hallId) => {
    setLastHallId(hallId)
    setVisitedHalls((current) => {
      if (current.includes(hallId)) return current
      const next = [...current, hallId]
      writeStorage(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  // Adds `item` to the list `field` of the passport (once).
  const track = useCallback((field, item) => {
    setPassport((current) => {
      const already = field === 'novaAsked' ? current.novaAsked : current[field].includes(item)
      if (already) return current
      const next = { ...current, [field]: field === 'novaAsked' ? true : [...current[field], item] }
      writeStorage(PASSPORT_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const resetPassport = useCallback(() => {
    writeStorage(PASSPORT_KEY, null)
    writeStorage(STORAGE_KEY, null)
    setPassport(EMPTY)
    setVisitedHalls([])
  }, [])

  // Stable functions: safe to use in effect dependencies.
  const trackers = useMemo(
    () => ({
      trackYear: (year) => track('years', year),
      trackArtifact: (id) => track('artifacts', id),
      trackExhibit: (id) => track('exhibits', id),
      trackNova: () => track('novaAsked'),
      markBadgeSeen: (id) => track('badgesSeen', id),
    }),
    [track],
  )

  const value = useMemo(
    () => ({
      visitedHalls,
      markHallVisited,
      lastHallId,
      totalHalls: HALLS.length,
      ...passport,
      ...trackers,
      resetPassport,
    }),
    [visitedHalls, markHallVisited, lastHallId, passport, trackers, resetPassport],
  )

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}
