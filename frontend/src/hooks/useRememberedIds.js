import { useCallback, useState } from 'react'
import { readStorage, writeStorage } from '../utils/storage'

const loadIds = (key) => {
  try {
    const ids = JSON.parse(readStorage(key) ?? '[]')
    return Array.isArray(ids) ? ids : []
  } catch {
    return []
  }
}

/**
 * Ids remembered on this device (likes, reports), so a visitor appreciates or
 * reports a contribution only once. `const [ids, add] = useRememberedIds(key)`
 */
export function useRememberedIds(key) {
  const [ids, setIds] = useState(() => loadIds(key))
  const add = useCallback(
    (id) =>
      setIds((current) => {
        if (current.includes(id)) return current
        const next = [...current, id]
        writeStorage(key, JSON.stringify(next))
        return next
      }),
    [key],
  )
  return [ids, add]
}
