import { useCallback, useMemo, useState } from 'react'
import { ProgressContext } from './ProgressContext'
import { HALLS } from '../data/halls'
import { readStorage, writeStorage } from '../utils/storage'

const STORAGE_KEY = 'h2046.visited'

function loadVisited() {
  try {
    const ids = JSON.parse(readStorage(STORAGE_KEY) ?? '[]')
    return Array.isArray(ids) ? ids.filter((id) => HALLS.some((hall) => hall.id === id)) : []
  } catch {
    return []
  }
}

/**
 * Visit progress (progress indicator of EF-02 / EF-04). Persists during the
 * visit in localStorage; phase 6 extends it into the full Museum Passport.
 * `lastHallId` lets the lobby place the visitor back in front of the door
 * they came out of.
 */
export function ProgressProvider({ children }) {
  const [visitedHalls, setVisitedHalls] = useState(loadVisited)
  const [lastHallId, setLastHallId] = useState(null)

  const markHallVisited = useCallback((hallId) => {
    setLastHallId(hallId)
    setVisitedHalls((current) => {
      if (current.includes(hallId)) return current
      const next = [...current, hallId]
      writeStorage(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const value = useMemo(
    () => ({ visitedHalls, markHallVisited, lastHallId, totalHalls: HALLS.length }),
    [visitedHalls, markHallVisited, lastHallId],
  )

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}
