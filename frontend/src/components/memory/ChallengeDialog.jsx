import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { Check, Eye, LifeBuoy, X } from 'lucide-react'
import { useMemoryCrisis } from '../../app/MemoryCrisisContext'
import { useSettings } from '../../app/SettingsContext'
import { findArtifact } from '../../data/artifacts'
import { SEQUENCE_PADS, SOLUTION_AFTER, orderChallenge, quizChallenge, sequenceChallenge } from '../../data/memoryCrisis'
import { useSpeech } from '../../hooks/useSpeech'
import { useI18n } from '../../i18n/I18nContext'
import { DURATION, EASE } from '../../animations/tokens'
import { readStorage } from '../../utils/storage'
import { GuideAvatar } from '../guide/GuideAvatar'

/** NOVA's line inside a challenge (spoken too if the visitor turned her voice on). */
function NovaSays({ text, tone = 'info' }) {
  const { lang } = useI18n()
  const speech = useSpeech(lang)
  const voiceOn = readStorage('h2046.guideVoice') === 'on'
  const { speak } = speech
  useEffect(() => {
    if (voiceOn && text) speak(text)
  }, [text, voiceOn, speak])
  const border = { info: 'border-neon/30', wrong: 'border-red-400/50', good: 'border-emerald-400/50' }[tone]
  return (
    <div className={`flex items-start gap-3 rounded-2xl border bg-ink/5 p-3 ${border}`} aria-live="polite">
      <GuideAvatar size={36} speaking={speech.speaking} className="shrink-0" />
      <p className="text-sm leading-relaxed">{text}</p>
    </div>
  )
}

/* ---------- 1. chronological order ---------- */
function OrderGame({ memory, t, onWin, onMistake, onProgress, helpLevel, solution }) {
  const { items, solution: answer } = useMemo(() => orderChallenge(memory), [memory])
  const [placed, setPlaced] = useState([])
  const [shake, setShake] = useState(null)
  const next = answer[placed.length]
  const guided = solution || helpLevel > 0 ? next : null

  const pick = (id) => {
    if (placed.includes(id)) return
    if (id !== next) {
      setShake(id)
      onMistake('wrong')
      return
    }
    const done = [...placed, id]
    setPlaced(done)
    onProgress(done.length)
    if (done.length === answer.length) onWin()
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <ol className="grid gap-2" aria-label={t('memory.challengeTypes.order')}>
        {answer.map((_, i) => {
          const id = placed[i]
          const found = id ? findArtifact(id).artifact : null
          return (
            <li key={i} className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 text-sm ${found ? 'border-emerald-400/50 bg-emerald-400/10' : 'border-dashed border-ink/20 text-ink-dim'}`}>
              <span className="font-tech text-xs">{i + 1}</span>
              {found ? (
                <>
                  <span className="font-tech text-xs text-emerald-300">{found.year}</span>
                  <span>{t(`artifacts.${id}.name`)}</span>
                </>
              ) : (
                '…'
              )}
            </li>
          )
        })}
      </ol>
      <div className="grid content-start gap-2">
        {items
          .filter((id) => !placed.includes(id))
          .map((id) => (
            <motion.button
              key={id}
              type="button"
              onClick={() => pick(id)}
              animate={shake === id ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
              transition={{ duration: 0.4 }}
              onAnimationComplete={() => setShake(null)}
              className={`rounded-xl border px-3 py-2.5 text-start text-sm transition hover:bg-neon/10 ${guided === id ? 'border-neon bg-neon/15 shadow-[0_0_18px_rgb(46_230_255/0.4)]' : 'border-ink/15 bg-ink/5'}`}
            >
              {t(`artifacts.${id}.name`)}
            </motion.button>
          ))}
      </div>
    </div>
  )
}

/* ---------- 2. which problem did it solve ---------- */
function QuizGame({ memory, t, onWin, onMistake, helpLevel, solution }) {
  const { options, answer } = useMemo(() => quizChallenge(memory), [memory])
  const [wrong, setWrong] = useState([])
  // Help removes wrong answers one by one (never the right one).
  const removed = options.filter((id) => id !== answer && !wrong.includes(id)).slice(0, helpLevel)
  const pick = (id) => {
    if (id === answer) onWin()
    else {
      setWrong((list) => [...list, id])
      onMistake('wrong')
    }
  }
  return (
    <div className="grid gap-2">
      {options.map((id) => {
        const disabled = wrong.includes(id) || removed.includes(id)
        return (
          <button
            key={id}
            type="button"
            onClick={() => pick(id)}
            disabled={disabled}
            className={`rounded-xl border px-4 py-3 text-start text-sm leading-relaxed transition hover:bg-neon/10 disabled:cursor-not-allowed disabled:line-through disabled:opacity-35 ${solution && id === answer ? 'border-neon bg-neon/15 shadow-[0_0_18px_rgb(46_230_255/0.4)]' : 'border-ink/15 bg-ink/5'}`}
          >
            {t(`artifacts.${id}.problem`)}
          </button>
        )
      })}
    </div>
  )
}

/* ---------- 3. light sequence ---------- */
function SequenceGame({ memory, t, onWin, onMistake, helpLevel, solution }) {
  const { sequence } = useMemo(() => sequenceChallenge(memory), [memory])
  const [lit, setLit] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState(false)
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const play = (slow) => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setPlaying(true)
    setStep(0)
    const on = slow ? 1000 : 550
    const gap = slow ? 350 : 200
    sequence.forEach((pad, i) => {
      timers.current.push(setTimeout(() => setLit(pad), i * (on + gap)))
      timers.current.push(setTimeout(() => setLit(null), i * (on + gap) + on))
    })
    timers.current.push(
      setTimeout(() => {
        setPlaying(false)
        setSeen(true)
      }, sequence.length * (on + gap)),
    )
  }

  // NOVA's help: replay slowly.
  const playRef = useRef(play)
  useEffect(() => {
    playRef.current = play
  })
  useEffect(() => {
    if (!helpLevel) return undefined
    const id = setTimeout(() => playRef.current(true), 0)
    return () => clearTimeout(id)
  }, [helpLevel])

  const press = (pad) => {
    if (playing) return
    if (pad !== sequence[step]) {
      onMistake('wrong')
      setStep(0)
      if (!solution) play(false)
      return
    }
    setLit(pad)
    timers.current.push(setTimeout(() => setLit(null), 220))
    if (step + 1 === sequence.length) onWin()
    else setStep(step + 1)
  }

  const guidedPad = solution && !playing ? sequence[step] : null
  return (
    <div className="grid justify-items-center gap-4">
      <div className="grid grid-cols-2 gap-3">
        {SEQUENCE_PADS.map((pad) => {
          const on = lit === pad.id || guidedPad === pad.id
          return (
            <button
              key={pad.id}
              type="button"
              onClick={() => press(pad.id)}
              disabled={playing || (!seen && !solution)}
              aria-label={t(`memory.challenge.sequence.colors.${pad.id}`)}
              className="size-24 rounded-2xl border-2 transition-[box-shadow,background-color] duration-150 disabled:cursor-default sm:size-28"
              style={{
                borderColor: pad.color,
                background: on ? pad.color : `${pad.color}22`,
                boxShadow: on ? `0 0 36px ${pad.color}` : 'none',
              }}
            />
          )
        })}
      </div>
      <p className="text-xs text-ink-dim" aria-live="polite">
        {playing ? t('memory.challenge.sequence.watching') : seen || solution ? t('memory.challenge.sequence.yourTurn', { step: step + 1, total: sequence.length }) : ''}
      </p>
      {!playing && !solution && (
        <button type="button" onClick={() => play(false)} className="inline-flex items-center gap-2 rounded-full border border-neon/50 px-4 py-2 text-sm text-neon transition hover:bg-neon/10">
          <Eye size={15} aria-hidden="true" />
          {t('memory.challenge.sequence.watch')}
        </button>
      )}
    </div>
  )
}

const GAMES = { order: OrderGame, quiz: QuizGame, sequence: SequenceGame }

/**
 * Mini-challenge that restores one memory (EF-10). No time limit and no
 * game over: the visitor can retry forever, ask NOVA for step-by-step help,
 * and after a few mistakes ask for the solution (the memory is restored all
 * the same — the point is to learn, not to fail).
 */
export function ChallengeDialog({ memory, onClose }) {
  const { t, dir } = useI18n()
  const { reducedMotion } = useSettings()
  const { save } = useMemoryCrisis()
  const { artifact } = findArtifact(memory.id)
  const name = t(`artifacts.${memory.id}.name`)
  const Game = GAMES[memory.challenge]

  const [mistakes, setMistakes] = useState(0)
  const [helpLevel, setHelpLevel] = useState(0)
  const [solution, setSolution] = useState(false)
  const [won, setWon] = useState(false)
  const [progress, setProgress] = useState(0)
  const intro = memory.challenge === 'quiz' ? t('memory.challenge.quiz.intro', { name }) : t(`memory.challenge.${memory.challenge}.intro`)
  const [line, setLine] = useState({ text: intro, tone: 'info' })

  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const onMistake = () => {
    setMistakes((n) => n + 1)
    setLine({ text: t(`memory.challenge.${memory.challenge}.wrong`), tone: 'wrong' })
  }

  const onWin = () => {
    save(memory.id)
    setWon(true)
    setLine({ text: t('memory.challenge.restoredText', { name }), tone: 'good' })
  }

  const help = () => {
    const level = helpLevel + 1
    setHelpLevel(level)
    if (memory.challenge === 'order') {
      // The game highlights the next object; NOVA names it.
      const { solution: answer } = orderChallenge(memory)
      setLine({ text: t('memory.challenge.order.hint', { name: t(`artifacts.${answer[progress]}.name`) }), tone: 'info' })
    } else if (memory.challenge === 'quiz') {
      setLine({ text: level <= 1 ? t('memory.challenge.quiz.hint') : t('memory.challenge.quiz.hintNone'), tone: 'info' })
    } else {
      const { sequence } = sequenceChallenge(memory)
      const list = sequence.map((pad) => t(`memory.challenge.sequence.colors.${pad}`)).join(', ')
      setLine({ text: t('memory.challenge.sequence.hint', { list }), tone: 'info' })
    }
  }

  const showSolution = () => {
    setSolution(true)
    if (memory.challenge === 'order') {
      const { solution: answer } = orderChallenge(memory)
      const list = answer.map((id) => `${t(`artifacts.${id}.name`)} (${findArtifact(id).artifact.year})`).join(' → ')
      setLine({ text: t('memory.challenge.order.solution', { list }), tone: 'info' })
    } else {
      setLine({ text: t(`memory.challenge.${memory.challenge}.solution`), tone: 'info' })
    }
  }

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[70] overflow-y-auto bg-void/85 px-3 py-6 backdrop-blur-md sm:px-6 sm:py-12"
      role="dialog"
      aria-modal="true"
      aria-labelledby="challenge-title"
      dir={dir}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: DURATION.ui }}
      // Portals bubble through React: stop here so the artifact card behind stays open.
      onClick={(event) => {
        event.stopPropagation()
        onClose()
      }}
    >
      <motion.section
        className="glass relative mx-auto max-w-2xl rounded-3xl bg-night/95 p-5 sm:p-7"
        initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: DURATION.ui, ease: EASE.portal } }}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" onClick={onClose} aria-label={t('memory.challenge.close')} className="absolute end-3 top-3 rounded-full p-2 text-ink-dim transition hover:bg-ink/10 hover:text-ink" autoFocus>
          <X size={20} aria-hidden="true" />
        </button>
        <p className="font-tech text-[0.6rem] uppercase tracking-[0.3em] text-amber-300">
          {t('memory.alertTitle')} · {t(`memory.challengeTypes.${memory.challenge}`)}
        </p>
        <h2 id="challenge-title" className="mt-2 pe-10 font-display text-xl font-semibold sm:text-2xl">
          {t('memory.challenge.title', { name })}
          <span className="ms-2 font-tech text-sm text-ink-dim">{artifact.year}</span>
        </h2>

        <div className="mt-4">
          <NovaSays text={line.text} tone={line.tone} />
        </div>

        <div className="mt-5">
          {won ? (
            <div className="grid justify-items-center gap-3 py-6 text-center">
              <motion.span
                className="grid size-16 place-items-center rounded-full bg-emerald-400/20 text-emerald-300"
                initial={reducedMotion ? false : { scale: 0 }}
                animate={{ scale: [0, 1.25, 1] }}
                transition={{ duration: 0.5 }}
              >
                <Check size={30} aria-hidden="true" />
              </motion.span>
              <p className="font-display text-xl font-semibold">{t('memory.challenge.restored')}</p>
              <button type="button" onClick={onClose} className="mt-2 rounded-full bg-neon/20 px-5 py-2 text-sm text-neon transition hover:bg-neon/30">
                {t('memory.challenge.done')}
              </button>
            </div>
          ) : (
            <Game memory={memory} t={t} onWin={onWin} onMistake={onMistake} onProgress={setProgress} helpLevel={helpLevel} solution={solution} />
          )}
        </div>

        {!won && (
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-4">
            <button type="button" onClick={help} className="inline-flex items-center gap-2 rounded-full border border-plasma/60 bg-plasma/10 px-4 py-2 text-sm transition hover:bg-plasma/20">
              <LifeBuoy size={15} aria-hidden="true" className="text-plasma" />
              {t('memory.challenge.help')}
            </button>
            {mistakes >= SOLUTION_AFTER[memory.challenge] && !solution && (
              <button type="button" onClick={showSolution} className="rounded-full border border-ink/20 px-4 py-2 text-sm text-ink-dim transition hover:bg-ink/10 hover:text-ink">
                {t('memory.challenge.showSolution')}
              </button>
            )}
            <p className="w-full text-xs text-ink-dim sm:ms-auto sm:w-auto">{t('memory.challenge.noLimit')}</p>
          </div>
        )}
      </motion.section>
    </motion.div>,
    document.body,
  )
}
