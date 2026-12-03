import { useCallback, useEffect, useMemo, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { SettingsContext } from './SettingsContext'
import { readStorage, writeStorage } from '../utils/storage'
import { isWebGLAvailable } from '../utils/webgl'

const MOTION_KEY = 'h2046.motion' // 'reduced' | 'full' | absent (= follow the OS)
const VIEW_KEY = 'h2046.view' // '2d' when the visitor prefers the version without 3D
const QUERY = '(prefers-reduced-motion: reduce)'

function systemPrefersReduced() {
  return typeof window !== 'undefined' && window.matchMedia?.(QUERY).matches === true
}

export function SettingsProvider({ children }) {
  const [motionChoice, setMotionChoice] = useState(() => readStorage(MOTION_KEY))
  const [systemReduced, setSystemReduced] = useState(systemPrefersReduced)
  const [webglAvailable] = useState(isWebGLAvailable)
  const [prefers2D, setPrefers2D] = useState(() => readStorage(VIEW_KEY) === '2d')

  // Follow live changes of the OS setting.
  useEffect(() => {
    const media = window.matchMedia?.(QUERY)
    if (!media) return undefined
    const onChange = () => setSystemReduced(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const reducedMotion = motionChoice ? motionChoice === 'reduced' : systemReduced

  // CSS reads data-motion (see styles/index.css) to neutralise CSS animations.
  useEffect(() => {
    if (motionChoice) document.documentElement.dataset.motion = motionChoice
    else delete document.documentElement.dataset.motion
  }, [motionChoice])

  const toggleMotion = useCallback(() => {
    const next = reducedMotion ? 'full' : 'reduced'
    setMotionChoice(next)
    writeStorage(MOTION_KEY, next)
  }, [reducedMotion])

  const setView3D = useCallback((enabled) => {
    setPrefers2D(!enabled)
    writeStorage(VIEW_KEY, enabled ? null : '2d')
  }, [])

  const value = useMemo(
    () => ({
      reducedMotion,
      toggleMotion,
      webglAvailable,
      // 3D is used only if the device supports it AND the visitor did not opt out.
      view3D: webglAvailable && !prefers2D,
      setView3D,
    }),
    [reducedMotion, toggleMotion, webglAvailable, prefers2D, setView3D],
  )

  return (
    <SettingsContext.Provider value={value}>
      {/* Framer Motion skips transform/layout animations when reduced. */}
      <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>{children}</MotionConfig>
    </SettingsContext.Provider>
  )
}
