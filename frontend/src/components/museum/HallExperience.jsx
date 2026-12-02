import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, List, Move, X } from 'lucide-react'
import { useSettings } from '../../app/SettingsContext'
import { artifactsOf } from '../../data/artifacts'
import { useI18n } from '../../i18n/I18nContext'
import { createInputState } from '../../scenes/core/input'
import { useInputListeners } from '../../scenes/core/useInputListeners'
import { AiHallScene } from '../../scenes/halls/ai/AiHallScene'
import { isTouchDevice } from '../../utils/webgl'
import { DURATION, EASE } from '../../animations/tokens'
import { TouchJoystick } from '../interactive/TouchJoystick'
import { Button } from '../common/Button'
import { ContentBadge } from '../common/ContentBadge'
import { ArtifactCard } from './ArtifactCard'
import { ArtifactList } from './ArtifactList'
import { DigitalReveal } from './DigitalReveal'

/** Walkable 3D scene of each hall (keep in sync with WALKABLE_HALLS in pages/HallPage.jsx). */
const HALL_SCENES = { ai: AiHallScene }

/**
 * A walkable 3D hall (EF-05) and its DOM overlay: entry transition, focus
 * panel for the nearest exhibit, artifact cards (EF-08), list of objects
 * (no need to walk), exit back to the lobby. Loaded lazily with Three.js.
 */
export default function HallExperience({ hall }) {
  const { t, lang, dir } = useI18n()
  const { reducedMotion } = useSettings()
  const navigate = useNavigate()
  const Scene = HALL_SCENES[hall.id]
  const artifacts = useMemo(() => artifactsOf(hall.id), [hall.id])

  const input = useMemo(() => createInputState(), [])
  const surfaceRef = useRef(null)
  const touch = useMemo(() => isTouchDevice(), [])
  const lowPower = useMemo(() => (navigator.hardwareConcurrency ?? 8) <= 2, [])

  const [revealed, setRevealed] = useState(false)
  const [nearId, setNearId] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [listOpen, setListOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [showHint, setShowHint] = useState(true)

  const focusedId = leaving ? 'exit' : (hoveredId ?? nearId)
  const focused = focusedId && focusedId !== 'exit' ? artifacts.find((a) => a.id === focusedId) : null
  const openArtifact = openId ? artifacts.find((a) => a.id === openId) : null

  const leave = useCallback(() => setLeaving(true), [])
  const onRevealed = useCallback(() => setRevealed(true), [])
  const closeCard = useCallback(() => setOpenId(null), [])

  const onAction = useCallback(() => {
    if (openId || leaving) return
    if (nearId === 'exit') leave()
    else if (nearId) setOpenId(nearId)
  }, [nearId, openId, leaving, leave])
  useInputListeners(input, surfaceRef, onAction)

  useEffect(() => {
    if (!showHint) return undefined
    const timer = setInterval(() => input.moved && setShowHint(false), 500)
    return () => clearInterval(timer)
  }, [input, showHint])

  useEffect(() => {
    document.body.style.cursor = hoveredId ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [hoveredId])

  useEffect(() => {
    if (!listOpen) return undefined
    const onKey = (event) => event.key === 'Escape' && setListOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [listOpen])

  return (
    <div className="fixed inset-0 overflow-hidden bg-void">
      <div ref={surfaceRef} className="absolute inset-0 touch-none">
        <Scene
          input={input}
          t={t}
          lang={lang}
          dir={dir}
          focusedId={focusedId}
          reducedMotion={reducedMotion}
          lowPower={lowPower}
          mobile={touch}
          paused={Boolean(openArtifact)}
          onNearChange={setNearId}
          onHover={setHoveredId}
          onSelect={setOpenId}
          onExit={leave}
          leaving={leaving}
          onLeaveComplete={() => navigate('/lobby')}
        />
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgb(4_6_13/0.75))]" />

      {!revealed && <DigitalReveal color={hall.accent} reducedMotion={reducedMotion} onDone={onRevealed} />}

      {/* Leaving: flash of the lobby portal */}
      <AnimatePresence>
        {leaving && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30"
            style={{ background: 'radial-gradient(circle at center, #2ee6ff 0%, #2ee6ff88 35%, #04060d 80%)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: reducedMotion ? 0 : 0.55, duration: reducedMotion ? 0.01 : 0.5, ease: 'easeIn' } }}
          />
        )}
      </AnimatePresence>

      {/* HUD */}
      <div className={`pointer-events-none absolute inset-x-0 top-16 flex flex-wrap items-start justify-between gap-3 px-4 transition-opacity duration-300 sm:top-24 sm:px-8 ${leaving ? 'opacity-0' : ''}`}>
        <div className="glass pointer-events-auto rounded-2xl px-4 py-2.5" style={{ borderColor: `${hall.accent}55` }}>
          <p className="font-tech text-[0.6rem] tracking-[0.3em]" style={{ color: hall.accent }}>
            HALL {hall.number}
          </p>
          <h1 className="font-display text-base font-semibold sm:text-lg">{t(`halls.${hall.id}.name`)}</h1>
        </div>
        <div className="pointer-events-auto flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setListOpen(true)} className="glass">
            <List size={14} aria-hidden="true" />
            <span className="hidden sm:inline">{t('hall.list')}</span>
            <span className="sr-only sm:hidden">{t('hall.list')}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={leave} className="glass">
            <ArrowLeft size={14} aria-hidden="true" className="rtl:rotate-180" />
            <span className="hidden sm:inline">{t('hall.exit')}</span>
            <span className="sr-only sm:hidden">{t('hall.exit')}</span>
          </Button>
        </div>
      </div>

      {/* Focus panel: nearest / hovered exhibit, or the exit */}
      <div className="pointer-events-none absolute inset-x-0 top-36 flex justify-center px-4 sm:top-auto sm:bottom-10">
        <AnimatePresence mode="wait">
          {!leaving && !openArtifact && focused && (
            <motion.section
              key={focused.id}
              aria-live="polite"
              className="glass pointer-events-auto w-[min(92vw,26rem)] rounded-2xl p-4"
              style={{ borderColor: `${hall.accent}66` }}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: DURATION.ui, ease: EASE.portal }}
            >
              <div className="flex items-center justify-between gap-3">
                <ContentBadge type={focused.type} />
                <span className="font-tech text-xs tracking-[0.2em]" style={{ color: hall.accent }}>
                  {focused.year}
                </span>
              </div>
              <h2 className="mt-2 font-display text-xl font-semibold">{t(`artifacts.${focused.id}.name`)}</h2>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button size="sm" onClick={() => setOpenId(focused.id)}>
                  {t('artifact.open')}
                  <ArrowRight size={14} aria-hidden="true" className="rtl:rotate-180" />
                </Button>
                {!touch && nearId === focused.id && (
                  <span className="text-xs text-ink-dim">
                    {t('lobby.pressE')} <kbd className="rounded border border-ink/25 px-1.5 py-0.5 font-tech text-[0.65rem]">E</kbd>
                  </span>
                )}
              </div>
            </motion.section>
          )}
          {!leaving && !openArtifact && focusedId === 'exit' && (
            <motion.div
              key="exit"
              className="pointer-events-auto"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
            >
              <Button onClick={leave}>
                <ArrowLeft size={14} aria-hidden="true" className="rtl:rotate-180" />
                {t('hall.exit')}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-52 flex justify-center px-4 sm:bottom-10">
        <AnimatePresence>
          {revealed && showHint && !focusedId && !openArtifact && (
            <motion.p
              className="glass flex items-center gap-2 rounded-full px-4 py-2 text-center text-xs text-ink-dim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.8, duration: DURATION.ui } }}
              exit={{ opacity: 0 }}
            >
              <Move size={14} aria-hidden="true" className="shrink-0" style={{ color: hall.accent }} />
              {touch ? t('hall.hintTouch') : t('hall.hintDesktop')}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Joystick always on the right, whatever the language (physical "right", not "end"). */}
      {touch && !openArtifact && (
        <div className="pointer-events-none absolute bottom-20 right-5">
          <TouchJoystick input={input} label={t('lobby.joystick')} />
        </div>
      )}

      {/* List of objects: open any card without walking */}
      <AnimatePresence>
        {listOpen && (
          <motion.div
            className="fixed inset-0 z-50 overflow-y-auto bg-void/80 px-4 py-20 backdrop-blur-md sm:px-8"
            role="dialog"
            aria-modal="true"
            aria-label={t('hall.list')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setListOpen(false)}
          >
            <div className="mx-auto max-w-4xl" onClick={(event) => event.stopPropagation()}>
              <div className="mb-6 flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold">{t('hall.list')}</h2>
                <Button variant="icon" onClick={() => setListOpen(false)} aria-label={t('lobby.close')} autoFocus>
                  <X size={20} aria-hidden="true" />
                </Button>
              </div>
              <ArtifactList
                artifacts={artifacts}
                accent={hall.accent}
                onOpen={(id) => {
                  setListOpen(false)
                  setOpenId(id)
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{openArtifact && <ArtifactCard key={openArtifact.id} artifact={openArtifact} accent={hall.accent} onClose={closeCard} />}</AnimatePresence>
    </div>
  )
}
