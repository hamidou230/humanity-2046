import { useCallback, useEffect, useMemo, useState } from 'react'
import { MEMORIES, findMemory, integrityAt } from '../data/memoryCrisis'
import { readStorage, writeStorage } from '../utils/storage'
import { MemoryCrisisContext } from './MemoryCrisisContext'
import { useProgress } from './ProgressContext'

const STORAGE_KEY = 'h2046.memoryCrisis'
// The alarm goes off a little while after the visitor has entered a first hall.
const AUTO_START_DELAY = 20000

function load() {
  try {
    const data = JSON.parse(readStorage(STORAGE_KEY) ?? 'null')
    if (data && typeof data.startedAt === 'number' && Array.isArray(data.saved)) {
      return { startedAt: data.startedAt, saved: data.saved.filter((id) => findMemory(id)) }
    }
  } catch {
    /* corrupted storage: start fresh */
  }
  return { startedAt: null, saved: [] }
}

/**
 * State of the Memory Crisis (EF-10), kept during the visit (localStorage):
 * when it started, which memories are saved, and a clock that makes the
 * corrupted ones fade.
 */
export function MemoryCrisisProvider({ children }) {
  const { visitedHalls } = useProgress()
  const [state, setState] = useState(load)
  const [now, setNow] = useState(() => Date.now())
  const { startedAt, saved } = state
  const allSaved = saved.length === MEMORIES.length

  const persist = useCallback((next) => {
    writeStorage(STORAGE_KEY, next.startedAt === null ? null : JSON.stringify(next))
    return next
  }, [])

  const start = useCallback(() => {
    setState((current) => (current.startedAt !== null ? current : persist({ startedAt: Date.now(), saved: [] })))
    setNow(Date.now())
  }, [persist])

  const save = useCallback((id) => {
    setState((current) => (current.saved.includes(id) ? current : persist({ ...current, saved: [...current.saved, id] })))
  }, [persist])

  const reset = useCallback(() => setState(persist({ startedAt: null, saved: [] })), [persist])

  // Automatic alarm after the first hall.
  useEffect(() => {
    if (startedAt !== null || visitedHalls.length === 0) return undefined
    const id = setTimeout(start, AUTO_START_DELAY)
    return () => clearTimeout(id)
  }, [startedAt, visitedHalls.length, start])

  // The clock only ticks while memories are fading.
  useEffect(() => {
    if (startedAt === null || allSaved) return undefined
    const id = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(id)
  }, [startedAt, allSaved])

  const value = useMemo(() => {
    const isSaved = (id) => saved.includes(id)
    const isCorrupted = (id) => startedAt !== null && Boolean(findMemory(id)) && !saved.includes(id)
    const integrity = (id) => (isSaved(id) || startedAt === null ? 100 : integrityAt(id, now - startedAt))
    return { started: startedAt !== null, startedAt, saved, allSaved, total: MEMORIES.length, start, save, reset, isSaved, isCorrupted, integrity }
  }, [startedAt, saved, allSaved, now, start, save, reset])

  return <MemoryCrisisContext.Provider value={value}>{children}</MemoryCrisisContext.Provider>
}
