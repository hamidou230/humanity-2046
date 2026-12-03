import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CalendarDays, CheckCircle2, ExternalLink, RotateCcw, ScrollText, Sparkles, Target, TrendingUp, Users, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useMemoryCrisis } from '../../app/MemoryCrisisContext'
import { useProgress } from '../../app/ProgressContext'
import { useSettings } from '../../app/SettingsContext'
import { findMemory } from '../../data/memoryCrisis'
import { useI18n } from '../../i18n/I18nContext'
import { DURATION, EASE } from '../../animations/tokens'
import { isTouchDevice } from '../../utils/webgl'
import { Button } from '../common/Button'
import { ContentBadge } from '../common/ContentBadge'
import { ErrorBoundary } from '../common/ErrorBoundary'
import { Loader } from '../common/Loader'
import { ChallengeDialog } from '../memory/ChallengeDialog'
import { IntegrityBar } from '../memory/IntegrityBar'

const ArtifactViewer = lazy(() => import('./ArtifactViewer'))

/* Opening: the card unfolds from a glowing line, then its content appears piece by piece. */
const UNFOLD = 0.75
// clip-path rather than scale: the 3D canvas measures its real size from the first frame.
const LINE = 'inset(49.6% 32% 49.6% 32% round 24px)'
const cardMotion = {
  initial: { opacity: 0, clipPath: LINE },
  animate: {
    opacity: [0, 1, 1],
    clipPath: [LINE, 'inset(49.6% 0% 49.6% 0% round 24px)', 'inset(0% 0% 0% 0% round 24px)'],
    transition: { duration: UNFOLD, times: [0, 0.4, 1], ease: EASE.portal },
  },
  exit: { opacity: 0, clipPath: 'inset(49.6% 0% 49.6% 0% round 24px)', transition: { duration: DURATION.ui, ease: EASE.inOut } },
}
const contentMotion = {
  animate: { transition: { staggerChildren: 0.07, delayChildren: UNFOLD - 0.1 } },
}
const itemMotion = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: DURATION.ui, ease: EASE.portal } },
}

/** The year counts up to its value, like a time machine dial. */
function CountUp({ value, reducedMotion }) {
  const [shown, setShown] = useState(reducedMotion ? value : value - 24)
  useEffect(() => {
    if (reducedMotion) return undefined
    let frame = 0
    let start = 0
    const delay = setTimeout(() => {
      const tick = (now) => {
        start ||= now
        const p = Math.min(1, (now - start) / 900)
        setShown(Math.round(value - 24 * (1 - p) ** 3))
        if (p < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, UNFOLD * 1000)
    return () => {
      clearTimeout(delay)
      cancelAnimationFrame(frame)
    }
  }, [value, reducedMotion])
  return <span aria-hidden="true">{shown}</span>
}

function Field({ icon: Icon, label, accent, children }) {
  return (
    <motion.div variants={itemMotion} className="flex gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border" style={{ borderColor: `${accent}40`, background: `${accent}14`, color: accent }}>
        <Icon size={15} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h3 className="font-tech text-[0.6rem] uppercase tracking-[0.25em] text-ink-dim">{label}</h3>
        <p className="mt-1 text-sm leading-relaxed text-ink">{children}</p>
      </div>
    </motion.div>
  )
}

/** HUD corners around the 3D viewer. */
function Corners({ accent }) {
  const base = 'pointer-events-none absolute size-6 border-2'
  const style = { borderColor: accent }
  return (
    <>
      <span className={`${base} start-3 top-3 rounded-ss-lg border-e-0 border-b-0`} style={style} />
      <span className={`${base} end-3 top-3 hidden rounded-se-lg md:block border-s-0 border-b-0`} style={style} />
      <span className={`${base} start-3 bottom-3 rounded-es-lg border-e-0 border-t-0`} style={style} />
      <span className={`${base} end-3 bottom-3 rounded-ee-lg border-s-0 border-t-0`} style={style} />
    </>
  )
}

/**
 * Artifact card (EF-08): name, date, inventor or team, description,
 * problem solved, impact, before / after comparison, source, and the object
 * in 3D (rotate, zoom). Imagined objects carry the "Projection imaginée"
 * badge and an explicit notice, and have no source.
 * Animated like a hologram switching on (skipped with reduced motion).
 */
export function ArtifactCard({ artifact, accent, onClose }) {
  const { t, dir } = useI18n()
  const { reducedMotion, webglAvailable } = useSettings()
  const commandsRef = useRef(null)
  const fiction = artifact.type === 'fiction'
  const key = `artifacts.${artifact.id}`
  const rtl = dir === 'rtl'
  // Memory Crisis (EF-10): a corrupted memory fragments; it can be restored from here.
  const crisis = useMemoryCrisis()
  const memory = findMemory(artifact.id)
  const corrupted = crisis.isCorrupted(artifact.id)
  const integrity = crisis.integrity(artifact.id)
  const [challengeOpen, setChallengeOpen] = useState(false)
  // Museum Passport: objects looked at count for the « Curieux » badge.
  const { trackArtifact } = useProgress()
  useEffect(() => {
    trackArtifact(artifact.id)
  }, [artifact.id, trackArtifact])

  useEffect(() => {
    // While a challenge is open, Escape closes the challenge only.
    const onKey = (event) => event.key === 'Escape' && !challengeOpen && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, challengeOpen])

  // Portal: above every layer of the page (top bar, 3D hall, language switcher).
  return createPortal(
    <motion.div
      className="fixed inset-0 z-[60] overflow-y-auto bg-void/80 px-3 py-6 backdrop-blur-md sm:px-6 sm:py-12"
      role="dialog"
      aria-modal="true"
      aria-labelledby="artifact-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { delay: 0.1, duration: DURATION.ui } }}
      transition={{ duration: DURATION.ui }}
      onClick={onClose}
    >
      <motion.article
        className="card-frame mx-auto max-w-5xl rounded-3xl"
        style={{ '--accent': accent, boxShadow: `0 0 80px ${accent}26, 0 30px 80px rgb(0 0 0 / 0.5)` }}
        {...cardMotion}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className={`card-frame-inner relative grid overflow-hidden md:grid-cols-[1.1fr_1fr] ${corrupted ? 'memory-glitch' : ''}`}
          style={corrupted ? { '--glitch': (100 - integrity) / 75 } : undefined}
        >
          {/* Scan line sweeping once over the card as it switches on */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-20 h-16"
            style={{ background: `linear-gradient(to bottom, transparent, ${accent}22 70%, ${accent}cc 98%, transparent)` }}
            initial={{ top: '-10%', opacity: 1 }}
            animate={{ top: '105%', opacity: [1, 1, 0], transition: { delay: UNFOLD - 0.15, duration: 1.1, ease: 'easeInOut' } }}
          />

          <Button variant="icon" onClick={onClose} aria-label={t('artifact.close')} className="absolute end-3 top-3 z-30 bg-void/60" autoFocus>
            <X size={20} aria-hidden="true" />
          </Button>

          {/* 3D viewer */}
          <div className="relative h-[22rem] sm:h-96 md:h-auto md:min-h-[36rem]" style={{ '--accent': accent }}>
            <div className="holo-grid absolute inset-0">
              {webglAvailable ? (
                <ErrorBoundary fallback={<p className="p-8 text-center text-sm text-ink-dim">{t('artifact.noViewer')}</p>}>
                  <Suspense fallback={<Loader />}>
                    <ArtifactViewer model={artifact.model} accent={accent} reducedMotion={reducedMotion} mobile={isTouchDevice()} commandsRef={commandsRef} />
                  </Suspense>
                </ErrorBoundary>
              ) : (
                <p className="p-8 text-center text-sm text-ink-dim">{t('artifact.noViewer')}</p>
              )}
            </div>
            <Corners accent={accent} />
            <p className="pointer-events-none absolute start-12 top-4 font-tech text-[0.55rem] uppercase tracking-[0.3em]" style={{ color: accent }}>
              <motion.span
                aria-hidden="true"
                className="me-1.5 inline-block size-1.5 rounded-full align-middle"
                style={{ background: accent }}
                animate={{ opacity: [1, 0.2, 1] }}
                transition={{ duration: 1.6, repeat: Infinity }}
              />
              {t('artifact.viewerLive')}
            </p>
            {webglAvailable && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 bg-gradient-to-t from-void/85 to-transparent p-4 pb-5">
                <div className="pointer-events-auto flex gap-1.5">
                  <Button variant="icon" className="glass" onClick={() => commandsRef.current?.zoom(1.25)} aria-label={t('artifact.zoomOut')} title={t('artifact.zoomOut')}>
                    <ZoomOut size={16} aria-hidden="true" />
                  </Button>
                  <Button variant="icon" className="glass" onClick={() => commandsRef.current?.reset()} aria-label={t('artifact.reset')} title={t('artifact.reset')}>
                    <RotateCcw size={16} aria-hidden="true" />
                  </Button>
                  <Button variant="icon" className="glass" onClick={() => commandsRef.current?.zoom(0.8)} aria-label={t('artifact.zoomIn')} title={t('artifact.zoomIn')}>
                    <ZoomIn size={16} aria-hidden="true" />
                  </Button>
                </div>
                <p className="text-[0.7rem] text-ink-dim">{t('artifact.viewerHint')}</p>
              </div>
            )}
          </div>

          {/* Card */}
          <motion.div className="flex flex-col gap-5 p-6 sm:p-8" variants={contentMotion} initial="initial" animate="animate">
            <motion.div variants={itemMotion}>
              <ContentBadge type={artifact.type} />
              <p className="mt-5 font-tech text-4xl font-bold leading-none tracking-[0.12em] sm:text-5xl" style={{ color: accent, textShadow: `0 0 24px ${accent}88` }}>
                <CountUp value={artifact.year} reducedMotion={reducedMotion} />
                <span className="sr-only">{artifact.year}</span>
              </p>
              <motion.h2
                id="artifact-title"
                className={`mt-3 font-display text-2xl font-semibold sm:text-3xl ${corrupted ? 'memory-glitch-title' : ''}`}
                initial={{ clipPath: rtl ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }}
                animate={{ clipPath: 'inset(0 0% 0 0%)', transition: { delay: UNFOLD + 0.1, duration: 0.7, ease: EASE.portal } }}
              >
                {t(`${key}.name`)}
              </motion.h2>
              <motion.div
                aria-hidden="true"
                className="mt-3 h-px"
                style={{ background: `linear-gradient(${rtl ? 'to left' : 'to right'}, ${accent}, transparent)`, transformOrigin: rtl ? 'right' : 'left' }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1, transition: { delay: UNFOLD + 0.2, duration: 0.8, ease: EASE.portal } }}
              />
            </motion.div>

            {memory && corrupted && (
              <motion.div variants={itemMotion} className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                  <AlertTriangle size={16} aria-hidden="true" />
                  {t('memory.corrupted')}
                </p>
                <p className="mt-1 text-xs text-ink-dim">{t('memory.cardNotice')}</p>
                <div className="mt-2">
                  <IntegrityBar value={integrity} label={t('memory.integrity', { value: integrity })} />
                </div>
                <button type="button" onClick={() => setChallengeOpen(true)} className="mt-3 rounded-full bg-amber-300/20 px-4 py-1.5 text-sm text-amber-100 transition hover:bg-amber-300/30">
                  {t('memory.restore')}
                </button>
              </motion.div>
            )}
            {memory && crisis.isSaved(artifact.id) && (
              <motion.p variants={itemMotion} className="flex items-center gap-2 text-sm text-emerald-300">
                <CheckCircle2 size={16} aria-hidden="true" />
                {t('memory.savedLabel')}
              </motion.p>
            )}

            {fiction && (
              <motion.p variants={itemMotion} className="relative flex gap-2 overflow-hidden rounded-xl border border-plasma/50 bg-plasma/10 p-3 text-sm text-ink">
                <Sparkles size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-plasma" />
                {t('artifact.fictionNotice')}
                {/* Shimmer: this object is imagined */}
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-plasma/25 to-transparent"
                  initial={{ left: '-35%' }}
                  animate={{ left: '110%' }}
                  transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1.6, ease: 'easeInOut' }}
                />
              </motion.p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field icon={CalendarDays} label={t('artifact.date')} accent={accent}>
                {t(`${key}.date`)}
              </Field>
              <Field icon={Users} label={t('artifact.team')} accent={accent}>
                {t(`${key}.team`)}
              </Field>
            </div>
            <Field icon={ScrollText} label={t('artifact.description')} accent={accent}>
              {t(`${key}.description`)}
            </Field>
            <Field icon={Target} label={t('artifact.problem')} accent={accent}>
              {t(`${key}.problem`)}
            </Field>
            <Field icon={TrendingUp} label={t('artifact.impact')} accent={accent}>
              {t(`${key}.impact`)}
            </Field>

            {/* Before / after: a small timeline that draws itself */}
            <motion.section variants={itemMotion}>
              <h3 className="font-tech text-[0.6rem] uppercase tracking-[0.25em] text-ink-dim">{t('artifact.compare')}</h3>
              <div className="mt-3 flex items-center gap-2" aria-hidden="true">
                <span className="size-3 shrink-0 rounded-full border-2 border-ink-dim" />
                <motion.span
                  className="h-0.5 flex-1"
                  style={{ background: `linear-gradient(${rtl ? 'to left' : 'to right'}, rgb(169 180 214 / 0.5), ${accent})`, transformOrigin: rtl ? 'right' : 'left' }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1, transition: { delay: UNFOLD + 0.7, duration: 0.9, ease: EASE.inOut } }}
                />
                <motion.span
                  className="size-3 shrink-0 rounded-full"
                  style={{ background: accent, boxShadow: `0 0 12px ${accent}` }}
                  initial={{ scale: 0 }}
                  animate={{ scale: [0, 1.6, 1], transition: { delay: UNFOLD + 1.5, duration: 0.5 } }}
                />
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-ink/10 bg-ink/5 p-3">
                  <p className="font-tech text-[0.6rem] uppercase tracking-[0.2em] text-ink-dim">{t('artifact.before')}</p>
                  <p className="mt-1 text-sm leading-relaxed">{t(`${key}.before`)}</p>
                </div>
                <div className="rounded-xl border p-3" style={{ borderColor: `${accent}55`, background: `${accent}14` }}>
                  <p className="font-tech text-[0.6rem] uppercase tracking-[0.2em]" style={{ color: accent }}>
                    {t('artifact.after')}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed">{t(`${key}.after`)}</p>
                </div>
              </div>
            </motion.section>

            {artifact.source && (
              <motion.p variants={itemMotion} className="border-t border-ink/10 pt-4 text-xs text-ink-dim">
                {t('artifact.source')} :{' '}
                {[artifact.source, artifact.extraSource].filter(Boolean).map((source, i) => (
                  <span key={source.url}>
                    {i > 0 && ' · '}
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-neon underline-offset-2 hover:underline">
                      {source.label}
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </span>
                ))}
              </motion.p>
            )}
          </motion.div>
        </div>
      </motion.article>
      <AnimatePresence>{challengeOpen && <ChallengeDialog memory={memory} onClose={() => setChallengeOpen(false)} />}</AnimatePresence>
    </motion.div>,
    document.body,
  )
}
