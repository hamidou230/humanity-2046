import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, List, MousePointerClick, Move, X } from 'lucide-react'
import { useSettings } from '../../app/SettingsContext'
import { artifactsOf } from '../../data/artifacts'
import { useI18n } from '../../i18n/I18nContext'
import { createInputState } from '../../scenes/core/input'
import { useInputListeners } from '../../scenes/core/useInputListeners'
import { HallScene } from '../../scenes/halls/HallScene'
import { HALL_CONFIGS } from '../../scenes/halls/registry'
import { isTouchDevice } from '../../utils/webgl'
import { DURATION, EASE } from '../../animations/tokens'
import { TouchJoystick } from '../interactive/TouchJoystick'
import { Button } from '../common/Button'
import { ContentBadge } from '../common/ContentBadge'
import { ArtifactCard } from './ArtifactCard'
import { ArtifactList } from './ArtifactList'
import { HallTransition } from './HallTransition'

const panelMotion = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 10 },
  transition: { duration: DURATION.ui, ease: EASE.portal },
}

/** View modes of a centrepiece (e.g. polluted / sustainable planet). */
function ModeSwitch({ hallId, modes, mode, onChange, accent }) {
  const { t } = useI18n()
  return (
    <div role="radiogroup" aria-label={t(`centerpiece.${hallId}.modesLabel`)} className="glass inline-flex rounded-full p-1">
      {modes.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={mode === id}
          onClick={() => onChange(id)}
          className="rounded-full px-3 py-1.5 font-tech text-[0.6rem] uppercase tracking-[0.15em] text-ink-dim transition-colors"
          style={mode === id ? { background: `${accent}33`, color: accent } : undefined}
        >
          {t(`centerpiece.${hallId}.modes.${id}`)}
        </button>
      ))}
    </div>
  )
}

/**
 * A walkable 3D hall (EF-05) and its DOM overlay: entry transition (EF-06),
 * focus panel (nearest exhibit, centrepiece or exit), the centrepiece's
 * interactive points, artifact cards (EF-08), list of everything (no need
 * to walk), exit back to the lobby. Loaded lazily with Three.js.
 */
export default function HallExperience({ hall }) {
  const { t, lang, dir } = useI18n()
  const { reducedMotion } = useSettings()
  const navigate = useNavigate()
  const config = HALL_CONFIGS[hall.id]
  const hotspots = useMemo(() => hall.hotspots ?? [], [hall])
  const artifacts = useMemo(() => artifactsOf(hall.id), [hall.id])

  const input = useMemo(() => createInputState(), [])
  const surfaceRef = useRef(null)
  const touch = useMemo(() => isTouchDevice(), [])
  const lowPower = useMemo(() => (navigator.hardwareConcurrency ?? 8) <= 2, [])

  const [revealed, setRevealed] = useState(false)
  const [nearId, setNearId] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [hotspot, setHotspot] = useState(null)
  const [mode, setMode] = useState(hall.modes?.[0] ?? null)
  const [listOpen, setListOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [showHint, setShowHint] = useState(true)
  const [contextLost, setContextLost] = useState(false)
  // Lost WebGL context: hand over to the page's error boundary (2D fallback with a notice).
  if (contextLost) throw new Error('WebGL context lost')

  const focusedId = leaving ? 'exit' : (hoveredId ?? nearId)
  const focused = focusedId ? artifacts.find((a) => a.id === focusedId) : null
  const centreFocused = focusedId === 'center' && hotspots.length > 0
  const openArtifact = openId ? artifacts.find((a) => a.id === openId) : null

  const leave = useCallback(() => setLeaving(true), [])
  const onRevealed = useCallback(() => setRevealed(true), [])
  const closeCard = useCallback(() => setOpenId(null), [])
  const openCard = useCallback((id) => {
    setHotspot(null)
    setOpenId(id)
  }, [])

  const onAction = useCallback(() => {
    if (openId || leaving) return
    if (nearId === 'exit') leave()
    else if (nearId === 'center') setHotspot((current) => current ?? hotspots[0] ?? null)
    else if (nearId) openCard(nearId)
  }, [nearId, openId, leaving, leave, hotspots, openCard])
  useInputListeners(input, surfaceRef, onAction)

  // Walking up to an exhibit or the exit closes the centrepiece's info panel.
  const onNearChange = useCallback((id) => {
    setNearId(id)
    if (id && id !== 'center') setHotspot(null)
  }, [])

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

  const hotspotIndex = hotspot ? hotspots.indexOf(hotspot) : -1
  const stepHotspot = (step) => setHotspot(hotspots[(hotspotIndex + step + hotspots.length) % hotspots.length])

  return (
    <div className="fixed inset-0 overflow-hidden bg-void">
      <div ref={surfaceRef} className="absolute inset-0 touch-none">
        <HallScene
          config={config}
          input={input}
          t={t}
          lang={lang}
          dir={dir}
          focusedId={focusedId}
          activeHotspot={hotspot}
          mode={mode}
          reducedMotion={reducedMotion}
          lowPower={lowPower}
          mobile={touch}
          paused={Boolean(openArtifact)}
          onNearChange={onNearChange}
          onHover={setHoveredId}
          onSelect={openCard}
          onHotspot={setHotspot}
          onExit={leave}
          leaving={leaving}
          onLeaveComplete={() => navigate('/lobby')}
          onContextLost={() => setContextLost(true)}
        />
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgb(4_6_13/0.75))]" />

      {!revealed && <HallTransition type={hall.transition} color={hall.accent} background={config.background} reducedMotion={reducedMotion} onDone={onRevealed} />}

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
        <div className="pointer-events-auto flex flex-wrap justify-end gap-2">
          {hall.modes && <ModeSwitch hallId={hall.id} modes={hall.modes} mode={mode} onChange={setMode} accent={hall.accent} />}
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

      {/* Centrepiece point: at the bottom, so the centrepiece stays visible (the joystick hides meanwhile) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-20 flex justify-center px-4 sm:bottom-10">
        <AnimatePresence mode="wait">
          {!leaving && !openArtifact && hotspot && (
            <motion.section
              key={`hotspot-${hotspot}`}
              aria-live="polite"
              className="glass pointer-events-auto relative w-[min(92vw,30rem)] rounded-2xl p-5"
              style={{ borderColor: `${hall.accent}66`, boxShadow: `0 0 40px ${hall.accent}22` }}
              {...panelMotion}
            >
              <button
                type="button"
                onClick={() => setHotspot(null)}
                aria-label={t('lobby.close')}
                className="absolute end-3 top-3 rounded-full p-1.5 text-ink-dim transition-colors hover:bg-ink/10 hover:text-ink"
              >
                <X size={16} aria-hidden="true" />
              </button>
              <p className="font-tech text-[0.6rem] uppercase tracking-[0.25em]" style={{ color: hall.accent }}>
                {t(`centerpiece.${hall.id}.title`)} · {hotspotIndex + 1}/{hotspots.length}
              </p>
              <h2 className="mt-1.5 pe-8 font-display text-xl font-semibold">{t(`hotspots.${hall.id}.${hotspot}.title`)}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-dim">{t(`hotspots.${hall.id}.${hotspot}.text`)}</p>
              <div className="mt-4 flex justify-between gap-2">
                <Button variant="ghost" size="sm" onClick={() => stepHotspot(-1)} aria-label={t('hall.previous')}>
                  <ArrowLeft size={14} aria-hidden="true" className="rtl:rotate-180" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => stepHotspot(1)} aria-label={t('hall.next')}>
                  <ArrowRight size={14} aria-hidden="true" className="rtl:rotate-180" />
                </Button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Focus panel: nearest / hovered exhibit, centrepiece, or the exit (under the HUD on phones, above the joystick) */}
      <div className={`pointer-events-none absolute inset-x-0 flex justify-center px-4 sm:top-auto sm:bottom-10 ${hall.modes ? 'top-52' : 'top-36'}`}>
        <AnimatePresence mode="wait">
          {!leaving && !openArtifact && !hotspot && centreFocused && (
            <motion.section key="center" aria-live="polite" className="glass pointer-events-auto w-[min(92vw,26rem)] rounded-2xl p-4" style={{ borderColor: `${hall.accent}66` }} {...panelMotion}>
              <p className="font-tech text-[0.6rem] uppercase tracking-[0.25em]" style={{ color: hall.accent }}>
                {t('hall.interactive')}
              </p>
              <h2 className="mt-1.5 font-display text-xl font-semibold">{t(`centerpiece.${hall.id}.title`)}</h2>
              <p className="mt-1 flex items-start gap-2 text-sm text-ink-dim">
                <MousePointerClick size={16} aria-hidden="true" className="mt-0.5 shrink-0" style={{ color: hall.accent }} />
                {t(`centerpiece.${hall.id}.hint`)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button size="sm" onClick={() => setHotspot(hotspots[0])}>
                  {t('hall.discover')}
                  <ArrowRight size={14} aria-hidden="true" className="rtl:rotate-180" />
                </Button>
                {!touch && nearId === 'center' && (
                  <span className="text-xs text-ink-dim">
                    {t('lobby.pressE')} <kbd className="rounded border border-ink/25 px-1.5 py-0.5 font-tech text-[0.65rem]">E</kbd>
                  </span>
                )}
              </div>
            </motion.section>
          )}
          {!leaving && !openArtifact && !hotspot && focused && (
            <motion.section key={focused.id} aria-live="polite" className="glass pointer-events-auto w-[min(92vw,26rem)] rounded-2xl p-4" style={{ borderColor: `${hall.accent}66` }} {...panelMotion}>
              <div className="flex items-center justify-between gap-3">
                <ContentBadge type={focused.type} />
                <span className="font-tech text-xs tracking-[0.2em]" style={{ color: hall.accent }}>
                  {focused.year}
                </span>
              </div>
              <h2 className="mt-2 font-display text-xl font-semibold">{t(`artifacts.${focused.id}.name`)}</h2>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button size="sm" onClick={() => openCard(focused.id)}>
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
          {!leaving && !openArtifact && !hotspot && focusedId === 'exit' && (
            <motion.div key="exit" className="pointer-events-auto" {...panelMotion}>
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
          {revealed && showHint && !focusedId && !hotspot && !openArtifact && (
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
      {touch && !openArtifact && !hotspot && (
        <div className="pointer-events-none absolute bottom-20 right-5">
          <TouchJoystick input={input} label={t('lobby.joystick')} />
        </div>
      )}

      {/* List of everything in the hall: open any card without walking */}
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
                  openCard(id)
                }}
              />
              {hotspots.length > 0 && (
                <section className="mt-8">
                  <h3 className="font-tech text-xs uppercase tracking-[0.3em] text-ink-dim">
                    {t('hall.interactive')} — {t(`centerpiece.${hall.id}.title`)}
                  </h3>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {hotspots.map((id) => (
                      <li key={id}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setListOpen(false)
                            setHotspot(id)
                          }}
                        >
                          {t(`hotspots.${hall.id}.${id}.title`)}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{openArtifact && <ArtifactCard key={openArtifact.id} artifact={openArtifact} accent={hall.accent} onClose={closeCard} />}</AnimatePresence>
    </div>
  )
}
