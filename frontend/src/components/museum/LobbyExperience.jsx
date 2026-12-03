import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { LayoutGrid, MonitorOff, Move, Sparkles, X } from 'lucide-react'
import { useProgress } from '../../app/ProgressContext'
import { useSettings } from '../../app/SettingsContext'
import { findHall } from '../../data/halls'
import { useI18n } from '../../i18n/I18nContext'
import { createInputState } from '../../scenes/core/input'
import { useInputListeners } from '../../scenes/core/useInputListeners'
import { LobbyScene } from '../../scenes/lobby/LobbyScene'
import { DEFAULT_SPAWN, DOORS, spawnInFrontOf } from '../../scenes/lobby/layout'
import { isTouchDevice } from '../../utils/webgl'
import { DURATION } from '../../animations/tokens'
import { TouchJoystick } from '../interactive/TouchJoystick'
import { Button } from '../common/Button'
import { HallDirectory } from './HallDirectory'
import { HallFocusPanel } from './HallFocusPanel'
import { ProgressIndicator } from './ProgressIndicator'

/**
 * Walkable 3D lobby + its DOM overlay (HUD). Loaded lazily: Three.js is only
 * downloaded when the visitor actually reaches the lobby in 3D.
 */
export default function LobbyExperience() {
  const { t, lang, dir } = useI18n()
  const { reducedMotion, setView3D } = useSettings()
  const { visitedHalls, lastHallId } = useProgress()
  const navigate = useNavigate()

  const input = useMemo(() => createInputState(), [])
  const surfaceRef = useRef(null)
  const touch = useMemo(() => isTouchDevice(), [])
  // Only very small CPUs lose the effects; phones get a lighter version (see LobbyScene).
  const lowPower = useMemo(() => (navigator.hardwareConcurrency ?? 8) <= 2, [])
  // Fixed at mount: when coming back from a hall, start in front of its door.
  const [spawn] = useState(() => (lastHallId ? spawnInFrontOf(lastHallId) : DEFAULT_SPAWN))

  const [nearHallId, setNearHallId] = useState(null)
  const [hoveredHallId, setHoveredHallId] = useState(null)
  const [signHovered, setSignHovered] = useState(false)
  const [selectedHallId, setSelectedHallId] = useState(null)
  const [directoryOpen, setDirectoryOpen] = useState(false)
  const [showHint, setShowHint] = useState(true)
  // Set when the visitor enters a hall: the camera dives into that door, then we navigate.
  const [entering, setEntering] = useState(null)

  const focusedHallId = entering?.hallId ?? selectedHallId ?? hoveredHallId ?? nearHallId
  const focusedHall = focusedHallId ? findHall(focusedHallId) : null

  const enterHall = useCallback((hallId) => {
    const door = DOORS.find((d) => d.hall.id === hallId)
    if (!door) return
    // Aim slightly beyond the door surface so the camera passes through it.
    setEntering((current) => current ?? { hallId, accent: door.hall.accent, target: { x: door.x * 1.06, z: door.z * 1.06 } })
  }, [])

  const finishEntering = useCallback(() => {
    if (entering) navigate(`/hall/${entering.hallId}`)
  }, [entering, navigate])

  const onAction = useCallback(() => enterHall(focusedHallId), [enterHall, focusedHallId])
  useInputListeners(input, surfaceRef, onAction)

  // Hide the controls hint once the visitor has moved (checked twice per second, no re-render per frame).
  useEffect(() => {
    if (!showHint) return undefined
    const timer = setInterval(() => input.moved && setShowHint(false), 500)
    return () => clearInterval(timer)
  }, [input, showHint])

  // A click selection is dropped when the visitor walks up to another door.
  const handleNearChange = useCallback((hallId) => {
    setNearHallId(hallId)
    setSelectedHallId((selected) => (hallId && selected && selected !== hallId ? null : selected))
  }, [])

  useEffect(() => {
    document.body.style.cursor = hoveredHallId || signHovered ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [hoveredHallId, signHovered])

  useEffect(() => {
    if (!directoryOpen) return undefined
    const onKey = (event) => event.key === 'Escape' && setDirectoryOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [directoryOpen])

  return (
    <div className="fixed inset-0 overflow-hidden bg-void">
      {/* 3D canvas: drag anywhere to look around */}
      <div ref={surfaceRef} className="absolute inset-0 touch-none">
        <LobbyScene
          input={input}
          spawn={spawn}
          t={t}
          lang={lang}
          dir={dir}
          focusedHallId={focusedHallId}
          visitedHalls={visitedHalls}
          reducedMotion={reducedMotion}
          lowPower={lowPower}
          mobile={touch}
          onNearChange={handleNearChange}
          onEnterDoor={enterHall}
          onHoverHall={setHoveredHallId}
          onSelectHall={setSelectedHallId}
          onSelectYear={(year) => navigate(`/time-machine?year=${year}`)}
          onOpenExhibition={() => navigate('/exposition')}
          onHoverExhibition={setSignHovered}
          enterTarget={entering?.target ?? null}
          onEnterComplete={finishEntering}
        />
      </div>

      {/* Vignette for depth and legibility of the HUD */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgb(4_6_13/0.75))]" />

      {/* Flash in the hall's colour at the end of the dive into the door */}
      <AnimatePresence>
        {entering && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30"
            style={{ background: `radial-gradient(circle at center, ${entering.accent} 0%, ${entering.accent}88 35%, #04060d 80%)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: reducedMotion ? 0 : 0.55, duration: reducedMotion ? 0.01 : 0.5, ease: 'easeIn' } }}
          />
        )}
      </AnimatePresence>

      {/* HUD */}
      <div className={`pointer-events-none absolute inset-x-0 top-16 transition-opacity duration-300 ${entering ? 'opacity-0' : ''} flex flex-wrap items-start justify-between gap-3 px-4 sm:top-24 sm:px-8`}>
        <ProgressIndicator className="pointer-events-auto" />
        <div className="pointer-events-auto flex gap-2">
          {/* The temporary exhibition is announced in the lobby (§6.1). */}
          <Button to="/exposition" variant="ghost" size="sm" className="glass !border-relic/50 !text-relic" title={t('exhibition.sign')}>
            <Sparkles size={14} aria-hidden="true" />
            <span className="hidden sm:inline">{t('exhibition.sign')}</span>
            <span className="sm:hidden">{t('exhibition.signShort')}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setDirectoryOpen(true)} className="glass">
            <LayoutGrid size={14} aria-hidden="true" />
            <span className="hidden sm:inline">{t('lobby.directAccess')}</span>
            <span className="sr-only sm:hidden">{t('lobby.directAccess')}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setView3D(false)} className="glass" title={t('lobby.view2d')}>
            <MonitorOff size={14} aria-hidden="true" />
            <span className="hidden sm:inline">{t('lobby.view2d')}</span>
            <span className="sr-only sm:hidden">{t('lobby.view2d')}</span>
          </Button>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-32 flex justify-center px-4 sm:top-auto sm:bottom-10">
        <AnimatePresence mode="wait">
          {focusedHall && !entering && (
            <HallFocusPanel
              key={focusedHall.id}
              hall={focusedHall}
              visited={visitedHalls.includes(focusedHall.id)}
              showKeyHint={!touch}
              onExplore={() => enterHall(focusedHall.id)}
              onClose={selectedHallId ? () => setSelectedHallId(null) : undefined}
            />
          )}
        </AnimatePresence>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-52 flex justify-center px-4 sm:bottom-10">
      <AnimatePresence>
        {showHint && !focusedHall && (
          <motion.p
            className="glass flex items-center gap-2 rounded-full px-4 py-2 text-center text-xs text-ink-dim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.8, duration: DURATION.ui } }}
            exit={{ opacity: 0 }}
          >
            <Move size={14} aria-hidden="true" className="shrink-0 text-neon" />
            {touch ? t('lobby.hintTouch') : t('lobby.hintDesktop')}
          </motion.p>
        )}
      </AnimatePresence>
      </div>

      {/* Joystick always on the right, whatever the language (physical "right", not "end"). */}
      {touch && (
        <div className="pointer-events-none absolute bottom-20 right-5">
          <TouchJoystick input={input} label={t('lobby.joystick')} />
        </div>
      )}

      {/* Direct access: every hall without walking (menu de secours) */}
      <AnimatePresence>
        {directoryOpen && (
          <motion.div
            className="fixed inset-0 z-50 overflow-y-auto bg-void/80 px-4 py-20 backdrop-blur-md sm:px-8"
            role="dialog"
            aria-modal="true"
            aria-label={t('lobby.directAccess')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDirectoryOpen(false)}
          >
            <div className="mx-auto max-w-6xl" onClick={(event) => event.stopPropagation()}>
              <div className="mb-8 flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold">{t('lobby.directAccess')}</h2>
                <Button variant="icon" onClick={() => setDirectoryOpen(false)} aria-label={t('lobby.close')} autoFocus>
                  <X size={20} aria-hidden="true" />
                </Button>
              </div>
              <HallDirectory />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
