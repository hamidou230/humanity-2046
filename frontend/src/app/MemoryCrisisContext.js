import { createContext, useContext } from 'react'

export const MemoryCrisisContext = createContext(null)

/** `const { started, integrity, isCorrupted, save, ... } = useMemoryCrisis()` */
export function useMemoryCrisis() {
  const value = useContext(MemoryCrisisContext)
  if (!value) throw new Error('useMemoryCrisis must be used inside <MemoryCrisisProvider>')
  return value
}
