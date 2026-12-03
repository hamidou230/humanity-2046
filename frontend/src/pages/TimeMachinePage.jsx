import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, ExternalLink, Landmark, Lightbulb, Sparkles, Telescope, Users } from 'lucide-react'
import { useProgress } from '../app/ProgressContext'
import { useSettings } from '../app/SettingsContext'
import { findArtifact } from '../data/artifacts'
import { findHall } from '../data/halls'
import { KINDS, YEARS } from '../data/timeMachine'
import { useI18n } from '../i18n/I18nContext'
import { DURATION, EASE } from '../animations/tokens'
import { isTouchDevice } from '../utils/webgl'
import { ArtifactCard } from '../components/museum/ArtifactCard'
import { ContentBadge } from '../components/common/ContentBadge'
import { ErrorBoundary } from '../components/common/ErrorBoundary'

// Three.js is downloaded only when the Time Machine is opened in 3D.
const TimeMachineScene = lazy(() => import('../scenes/timeMachine/TimeMachineScene'))

const KIND_ICONS = { event: Landmark, innovation: Lightbulb, discovery: Telescope, society: Users }
const TODAY_INDEX = YEARS.findIndex((entry) => entry.today)

/** Without 3D: a sky gradient that still changes with the year. */
const FALLBACK_SKIES = ['#b8683c', '#55479a', '#1d4c7d', '#1c8269', '#7240b8']
function SkyFallback({ index }) {
  return (
    <div
      className="absolute inset-0 transition-[background] duration-1000"
      style={{ background: `radial-gradient(ellipse 120% 70% at 50% 100%, ${FALLBACK_SKIES[index]}88, #050814 70%)` }}
    />
  )
}

/** Big year that rolls from the previous stop to the new one. */
function RollingYear({ year, reducedMotion }) {
  const [shown, setShown] = useState(year)
  const from = useRef(year)
  useEffect(() => {
    if (reducedMotion) {
      from.current = year
      return undefined
    }
    const start = performance.now()
    const origin = from.current
    let frame = 0
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 900)
      const eased = 1 - (1 - p) ** 3
      // `from` follows the displayed value, so a jump started mid-roll continues from there.
      from.current = Math.round(origin + (year - origin) * eased)
      setShown(from.current)
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [year, reducedMotion])
  return <span aria-hidden="true">{reducedMotion ? year : shown}</span>
}

/** Timeline of the five stops (radio group: arrows move between years). */
function YearDial({ index, onChange, t, rtl }) {
  const refs = useRef([])
  const onKeyDown = (event) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
    let step = keys[event.key]
    if (event.key === 'Home') step = -index
    if (event.key === 'End') step = YEARS.length - 1 - index
    if (step === undefined) return
    event.preventDefault()
    // In RTL the timeline is mirrored: left/right follow what the eye sees.
    if (rtl && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) step = -step
    const next = Math.min(YEARS.length - 1, Math.max(0, index + step))
    onChange(next)
    refs.current[next]?.focus()
  }
  const accent = YEARS[index].accent
  return (
    <div className="glass rounded-2xl bg-night/90 px-2 pb-3 pt-7 sm:px-6 md:bg-transparent">
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          className="grid size-8 shrink-0 place-items-center rounded-full sm:size-9 text-ink-dim transition hover:bg-ink/10 hover:text-ink disabled:opacity-30"
          onClick={() => onChange(index - 1)}
          disabled={index === 0}
          aria-label={t('timeMachine.previous')}
        >
          <ChevronLeft size={18} aria-hidden="true" className="rtl:rotate-180" />
        </button>
        <div role="radiogroup" aria-label={t('timeMachine.chooseYear')} className="relative flex flex-1 items-start justify-between" onKeyDown={onKeyDown}>
          {/* Rail, with the travelled part lit */}
          <span aria-hidden="true" className="absolute inset-x-4 top-[0.7rem] h-px bg-ink/20" />
          <motion.span
            aria-hidden="true"
            className="absolute start-4 top-[0.65rem] h-0.5 origin-left rtl:origin-right"
            style={{ width: 'calc(100% - 2rem)', background: `linear-gradient(${rtl ? '270deg' : '90deg'}, ${YEARS[0].accent}, ${accent})` }}
            animate={{ scaleX: index / (YEARS.length - 1) }}
            transition={{ duration: 0.8, ease: EASE.inOut }}
          />
          {YEARS.map((entry, i) => {
            const selected = i === index
            const fiction = entry.type === 'fiction'
            return (
              <button
                key={entry.year}
                ref={(el) => {
                  refs.current[i] = el
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onChange(i)}
                className="group relative z-10 flex w-11 flex-col items-center gap-1.5 rounded-lg pb-1 outline-offset-4 sm:w-16 md:w-14 lg:w-16"
              >
                <span
                  aria-hidden="true"
                  className={`grid size-6 place-items-center transition-transform duration-300 group-hover:scale-110 ${fiction ? 'rotate-45 rounded-[0.3rem]' : 'rounded-full'} ${selected ? 'scale-110' : ''}`}
                  style={{
                    border: `2px ${fiction ? 'dashed' : 'solid'} ${entry.accent}`,
                    background: selected ? entry.accent : '#050814',
                    boxShadow: selected ? `0 0 18px ${entry.accent}` : 'none',
                  }}
                />
                <span className={`font-tech text-[0.68rem] tracking-wider sm:text-sm sm:tracking-widest transition-colors sm:text-sm ${selected ? 'text-ink' : 'text-ink-dim'}`}>{entry.year}</span>
                {entry.today && (
                  <span className="absolute -top-[1.15rem] whitespace-nowrap font-tech text-[0.5rem] uppercase tracking-[0.2em]" style={{ color: entry.accent }}>
                    {t('timeMachine.today')}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className="grid size-8 shrink-0 place-items-center rounded-full sm:size-9 text-ink-dim transition hover:bg-ink/10 hover:text-ink disabled:opacity-30"
          onClick={() => onChange(index + 1)}
          disabled={index === YEARS.length - 1}
          aria-label={t('timeMachine.next')}
        >
          <ChevronRight size={18} aria-hidden="true" className="rtl:rotate-180" />
        </button>
      </div>
      <p className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[0.65rem] text-ink-dim" aria-hidden="true">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full border border-relic" />
          {t('timeMachine.legendReal')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rotate-45 border border-dashed border-plasma" />
          {t('timeMachine.legendFiction')}
        </span>
      </p>
    </div>
  )
}

const listMotion = {
  initial: {},
  animate: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } },
  exit: { opacity: 0, transition: { duration: DURATION.micro } },
}
const cardMotion = {
  initial: { opacity: 0, x: 24, filter: 'blur(6px)' },
  animate: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { duration: 0.45, ease: EASE.portal } },
}

function ItemCard({ entry, kind, t, onOpenArtifact }) {
  const item = entry.items[kind]
  const fiction = item.type === 'fiction'
  const Icon = KIND_ICONS[kind]
  const base = `timeMachine.years.${entry.year}.${kind}`
  return (
    <motion.article
      variants={cardMotion}
      className={`relative overflow-hidden rounded-2xl p-4 backdrop-blur-md sm:p-5 ${fiction ? 'holo-stripes border border-dashed border-plasma/60 bg-plasma/[0.07]' : 'border border-ink/10 bg-night/70'}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-tech text-[0.6rem] uppercase tracking-[0.25em]" style={{ color: entry.accent }}>
          <Icon size={14} aria-hidden="true" />
          {t(`timeMachine.kinds.${kind}`)}
        </p>
        <ContentBadge type={item.type} />
      </div>
      <h3 className="mt-3 font-display text-lg font-semibold leading-snug">{t(`${base}.title`)}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-dim">{t(`${base}.text`)}</p>
      {(item.source || item.artifact) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          {item.source && (
            <a href={item.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-neon underline-offset-2 hover:underline">
              {t('artifact.source')} : {item.source.label}
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          )}
          {item.artifact && (
            <button
              type="button"
              onClick={() => onOpenArtifact(item.artifact)}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-tech text-[0.6rem] uppercase tracking-[0.15em] transition hover:bg-ink/10"
              style={{ borderColor: `${entry.accent}88`, color: entry.accent }}
            >
              {t('timeMachine.openArtifact')}
            </button>
          )}
        </div>
      )}
    </motion.article>
  )
}

/**
 * Time Machine (EF-07): choose 2006, 2016, 2026, 2036 or 2046; the diorama
 * city and the four cards (event, innovation, discovery, society) change
 * with the year. Documented years and imagined years look different:
 * round solid markers vs dashed diamonds, hologram stripes, a banner and
 * the "Projection imaginée" badge on every imagined card.
 */
export default function TimeMachinePage() {
  const { t, dir } = useI18n()
  const { reducedMotion, view3D } = useSettings()
  const [index, setIndex] = useState(TODAY_INDEX)
  const [contextLost, setContextLost] = useState(false)
  const [openArtifactId, setOpenArtifactId] = useState(null)
  const entry = YEARS[index]
  const fiction = entry.type === 'fiction'
  const mobile = useMemo(() => isTouchDevice(), [])
  const lowPower = useMemo(() => (navigator.hardwareConcurrency ?? 8) <= 2, [])
  const opened = openArtifactId ? findArtifact(openArtifactId) : null
  const go = (next) => setIndex(Math.min(YEARS.length - 1, Math.max(0, next)))
  // Museum Passport: each year visited counts for the « Voyageur du temps » badge.
  const { trackYear } = useProgress()
  useEffect(() => {
    trackYear(entry.year)
  }, [entry.year, trackYear])

  return (
    <div className="relative">
      {/* Environment: 3D diorama (or a sky gradient without 3D) */}
      <div className="fixed inset-0 z-0 bg-void">
        {view3D && !contextLost ? (
          <ErrorBoundary fallback={<SkyFallback index={index} />}>
            <Suspense fallback={<SkyFallback index={index} />}>
              <TimeMachineScene
                index={index}
                reducedMotion={reducedMotion}
                lowPower={lowPower}
                mobile={mobile}
                panelSide={dir === 'rtl' ? -1 : 1}
                paused={Boolean(opened)}
                onContextLost={() => setContextLost(true)}
              />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <SkyFallback index={index} />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-void/70 via-transparent to-void/60" />
        {/* Keeps the text readable over the city on wide screens */}
        <div className="pointer-events-none absolute inset-y-0 start-0 hidden w-2/3 bg-gradient-to-r from-void/75 via-void/25 to-transparent md:block rtl:bg-gradient-to-l" />
        {/* Flash of the time jump */}
        <AnimatePresence>
          {!reducedMotion && (
            <motion.div
              key={entry.year}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: `radial-gradient(circle at 50% 55%, ${entry.accent}55, transparent 60%)` }}
              initial={{ opacity: 0.9 }}
              animate={{ opacity: 0, transition: { duration: 1.1, ease: 'easeOut' } }}
              exit={{ opacity: 0 }}
            />
          )}
        </AnimatePresence>
      </div>

      <p className="sr-only relative" aria-live="polite">
        {t('timeMachine.jumping', { year: entry.year })} — {t(`timeMachine.years.${entry.year}.era`)}
      </p>

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 md:min-h-[calc(100svh-11rem)] md:grid-cols-[1fr_24rem] md:grid-rows-[1fr_auto] lg:grid-cols-[1fr_28rem]">
        {/* Year, era and tagline */}
        <header className="order-1 md:order-none md:col-start-1 md:row-start-1">
          <p className="font-tech text-[0.7rem] uppercase tracking-[0.35em] text-neon">{t('timeMachine.eyebrow')}</p>
          <h1 className="mt-2 font-tech text-6xl font-bold leading-none tracking-[0.08em] sm:text-7xl lg:text-8xl" style={{ color: entry.accent, textShadow: `0 0 40px ${entry.accent}88` }}>
            <RollingYear year={entry.year} reducedMotion={reducedMotion} />
            <span className="sr-only">{entry.year}</span>
          </h1>
          <AnimatePresence mode="wait">
            <motion.div
              key={entry.year}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: DURATION.page, ease: EASE.portal } }}
              exit={{ opacity: 0, y: -8, transition: { duration: DURATION.micro } }}
              className="max-w-xl"
            >
              <p className="mt-3 font-display text-2xl font-semibold sm:text-3xl">{t(`timeMachine.years.${entry.year}.era`)}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-dim sm:text-base">{t(`timeMachine.years.${entry.year}.tagline`)}</p>
              {fiction && (
                <p className="holo-stripes mt-4 inline-flex items-center gap-2 rounded-xl border border-dashed border-plasma/60 bg-plasma/10 px-3 py-2 text-sm">
                  <Sparkles size={15} aria-hidden="true" className="shrink-0 text-plasma" />
                  {t('timeMachine.fictionBanner')}
                </p>
              )}
            </motion.div>
          </AnimatePresence>
          {index === TODAY_INDEX && <p className="mt-4 text-xs text-ink-dim">{t('timeMachine.lead')}</p>}
        </header>

        {/* Four cards: event, innovation, discovery, society */}
        <section aria-label={t(`timeMachine.years.${entry.year}.era`)} className="order-3 md:order-none md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 md:max-h-[calc(100svh-11rem)] md:overflow-y-auto md:pe-1">
          <AnimatePresence mode="wait">
            <motion.div key={entry.year} className="grid gap-3" variants={listMotion} initial="initial" animate="animate" exit="exit">
              {KINDS.map((kind) => (
                <ItemCard key={kind} entry={entry} kind={kind} t={t} onOpenArtifact={setOpenArtifactId} />
              ))}
            </motion.div>
          </AnimatePresence>
        </section>

        {/* Year dial: on phones it sits above the cards (never over the text), with the city visible above it */}
        <div className="order-2 mt-[18svh] md:order-none md:col-start-1 md:row-start-2 md:mt-0 md:self-end">
          <YearDial index={index} onChange={go} t={t} rtl={dir === 'rtl'} />
        </div>
      </div>

      <AnimatePresence>
        {opened && (
          <ArtifactCard key={opened.artifact.id} artifact={opened.artifact} accent={findHall(opened.hallId).accent} onClose={() => setOpenArtifactId(null)} />
        )}
      </AnimatePresence>
    </div>
  )
}
