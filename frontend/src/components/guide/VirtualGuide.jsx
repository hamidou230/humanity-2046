import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Info, MessageCircle, MessageCircleOff, Volume2, VolumeX, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useMemoryCrisis } from '../../app/MemoryCrisisContext'
import { useProgress } from '../../app/ProgressContext'
import { useSettings } from '../../app/SettingsContext'
import { answer, greeting, guideContext, questionsFor } from '../../data/guide'
import { useI18n } from '../../i18n/I18nContext'
import { usePassport } from '../../hooks/usePassport'
import { useSpeech } from '../../hooks/useSpeech'
import { DURATION, EASE } from '../../animations/tokens'
import { readStorage, writeStorage } from '../../utils/storage'
import { isTouchDevice } from '../../utils/webgl'
import { ContentBadge } from '../common/ContentBadge'
import { GuideAvatar } from './GuideAvatar'

const BUBBLES_KEY = 'h2046.guideBubbles'
const GREETED_KEY = 'h2046.guideGreeted'
const VOICE_KEY = 'h2046.guideVoice'
// Used only from click handlers (the "surprise me" pick).
const randomPick = () => Math.random()
const contextKey = (context) => `${context.kind}:${context.hallId ?? ''}`

function readGreeted() {
  try {
    return JSON.parse(sessionStorage.getItem(GREETED_KEY) ?? '[]')
  } catch {
    return []
  }
}
function markGreeted(key) {
  try {
    sessionStorage.setItem(GREETED_KEY, JSON.stringify([...new Set([...readGreeted(), key])]))
  } catch {
    // Private browsing: the guide simply greets again.
  }
}

/** Text that types itself, like a voice (instant with reduced motion). */
function TypeText({ text, instant, onDone }) {
  const [count, setCount] = useState(instant ? text.length : 0)
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  })
  useEffect(() => {
    if (instant) {
      doneRef.current?.()
      return undefined
    }
    let shown = 0
    const id = setInterval(() => {
      shown = Math.min(text.length, shown + 2)
      setCount(shown)
      if (shown >= text.length) {
        clearInterval(id)
        doneRef.current?.()
      }
    }, 18)
    return () => clearInterval(id)
  }, [text, instant])
  return (
    <>
      <span aria-hidden="true">{instant ? text : text.slice(0, count)}</span>
      <span className="sr-only">{text}</span>
    </>
  )
}

/**
 * NOVA, the virtual guide (EF-09). A small hologram in the bottom-left
 * corner (the joystick lives on the right): it greets the visitor in each
 * place with a short bubble, and opens a dialogue panel with prepared
 * questions. It never blocks navigation: the panel is not modal, bubbles
 * fade by themselves and can be switched off, and every action button
 * really navigates. Scripted, and says so (no AI).
 */
export function VirtualGuide({ hidden = false }) {
  const { t, lang } = useI18n()
  const { reducedMotion } = useSettings()
  const progress = useProgress()
  const { visitedHalls } = progress
  const crisis = useMemoryCrisis()
  const { visit } = usePassport()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const context = useMemo(() => guideContext(pathname), [pathname])
  const touch = useMemo(() => isTouchDevice(), [])

  const [open, setOpen] = useState(false)
  const [bubbleKey, setBubbleKey] = useState(null)
  const [bubblesOn, setBubblesOn] = useState(() => readStorage(BUBBLES_KEY) !== 'off')
  // Messages keep what they are about (not their text): they follow a language change.
  const [messages, setMessages] = useState([])
  const [spokenId, setSpokenId] = useState(null)
  // Voice: off by default (public places, and the site must work without sound).
  const [voiceOn, setVoiceOn] = useState(() => readStorage(VOICE_KEY) === 'on')
  const speech = useSpeech(lang)
  const say = (text) => voiceOn && speech.speak(text)
  const sayRef = useRef(say)
  const nextId = useRef(1)
  const lastGreetedKey = useRef(null)
  const logRef = useRef(null)
  const key = contextKey(context)

  useEffect(() => {
    sayRef.current = say
  })
  // A new language: the sentence in progress is dropped.
  const stopSpeech = speech.stop
  useEffect(() => stopSpeech, [lang, stopSpeech])

  // Greeting bubble, once per place and per visit.
  useEffect(() => {
    if (!bubblesOn || open || readGreeted().includes(key)) return undefined
    const show = setTimeout(
      () => {
        markGreeted(key)
        setBubbleKey(key)
        sayRef.current(greeting(context, t))
      },
      context.kind === 'hall' ? 3200 : 1400,
    )
    return () => clearTimeout(show)
  }, [key, context, t, bubblesOn, open])

  useEffect(() => {
    if (!bubbleKey) return undefined
    const hide = setTimeout(() => setBubbleKey(null), 11000)
    return () => clearTimeout(hide)
  }, [bubbleKey])

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages, open])

  const push = (...items) => {
    const withIds = items.map((item) => ({ ...item, id: nextId.current++ }))
    setMessages((current) => [...current, ...withIds].slice(-14))
  }

  const openPanel = () => {
    setBubbleKey(null)
    setOpen(true)
    if (lastGreetedKey.current !== key) {
      lastGreetedKey.current = key
      push({ from: 'guide', greet: true, context })
      say(greeting(context, t))
    }
  }

  const close = () => {
    setOpen(false)
    speech.stop()
  }

  const ask = (question) => {
    progress.trackNova() // Museum Passport: « Ami de NOVA » badge
    // The random pick is made now and stored, so the message never changes afterwards.
    const reply = { from: 'guide', question, context, snapshot: { visitedHalls, pick: randomPick(), crisis: { started: crisis.started, saved: crisis.saved }, visit: { ...visit, novaAsked: true } } }
    push({ from: 'visitor', question, context }, reply)
    say(render(reply).text)
  }

  const toggleVoice = () => {
    const next = !voiceOn
    setVoiceOn(next)
    writeStorage(VOICE_KEY, next ? 'on' : null)
    if (!next) speech.stop()
    else {
      const last = [...messages].reverse().find((m) => m.from === 'guide')
      if (last) speech.speak(render(last).text)
    }
  }

  const toggleBubbles = () => {
    const next = !bubblesOn
    setBubblesOn(next)
    writeStorage(BUBBLES_KEY, next ? null : 'off')
    if (!next) setBubbleKey(null)
  }

  const go = (to) => {
    close()
    navigate(to)
  }

  const render = (message) => {
    if (message.greet) return { text: greeting(message.context, t), actions: [] }
    return answer(message.question, message.context, t, {
      visitedHalls: message.snapshot.visitedHalls,
      touch,
      random: () => message.snapshot.pick,
      crisis: message.snapshot.crisis,
      visit: message.snapshot.visit,
    })
  }
  const labelOf = (question, ctx) => questionsFor(ctx, t).find((q) => q.id === question.id && q.artifactId === question.artifactId)?.label
  const questions = questionsFor(context, t)
  const lastGuideId = [...messages].reverse().find((m) => m.from === 'guide')?.id
  const typing = open && lastGuideId !== undefined && spokenId !== lastGuideId && !reducedMotion
  const speaking = typing || speech.speaking

  // The panel sits outside the sliding wrapper: a translated parent would trap `position: fixed`.
  return (
    <>
      {/* Dialogue panel (not modal: the rest of the page stays usable) */}
      <AnimatePresence>
        {open && (
          <motion.section
            id="nova-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="nova-title"
            onKeyDown={(event) => event.key === 'Escape' && close()}
            className="glass fixed inset-x-3 bottom-20 z-40 flex max-h-[64svh] flex-col overflow-hidden rounded-3xl bg-night/95 shadow-[0_0_60px_rgb(139_92_246/0.25)] sm:inset-x-auto sm:bottom-24 sm:left-6 sm:max-h-[min(70svh,36rem)] sm:w-[24rem]"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: DURATION.ui, ease: EASE.portal },
            }}
            exit={{
              opacity: 0,
              y: 12,
              transition: { duration: DURATION.micro },
            }}
            lang={lang}
          >
            <header className="flex items-center gap-3 border-b border-ink/10 p-3">
              <GuideAvatar speaking={speaking} size={42} />
              <div className="min-w-0 flex-1">
                <h2 id="nova-title" className="font-tech text-sm tracking-[0.25em] text-neon">
                  {t('guide.name')}
                </h2>
                <p className="text-xs text-ink-dim">{t('guide.role')}</p>
              </div>
              {speech.supported && (
                <button
                  type="button"
                  onClick={toggleVoice}
                  disabled={!speech.available}
                  aria-pressed={voiceOn && speech.available}
                  aria-label={!speech.available ? t('guide.voiceUnavailable') : voiceOn ? t('guide.voiceOn') : t('guide.voiceOff')}
                  title={!speech.available ? t('guide.voiceUnavailable') : voiceOn ? t('guide.voiceOn') : t('guide.voiceOff')}
                  className={`rounded-full p-2 transition-colors hover:bg-ink/10 disabled:opacity-40 ${voiceOn && speech.available ? 'text-neon' : 'text-ink-dim hover:text-ink'}`}
                >
                  {voiceOn && speech.available ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
                </button>
              )}
              <button
                type="button"
                onClick={toggleBubbles}
                aria-pressed={bubblesOn}
                aria-label={bubblesOn ? t('guide.bubblesOn') : t('guide.bubblesOff')}
                title={bubblesOn ? t('guide.bubblesOn') : t('guide.bubblesOff')}
                className="rounded-full p-2 text-ink-dim transition-colors hover:bg-ink/10 hover:text-ink"
              >
                {bubblesOn ? <MessageCircle size={17} aria-hidden="true" /> : <MessageCircleOff size={17} aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={close}
                aria-label={t('guide.close')}
                className="rounded-full p-2 text-ink-dim transition-colors hover:bg-ink/10 hover:text-ink"
                autoFocus
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>

            <p className="flex items-start gap-2 bg-plasma/10 px-3 py-2 text-[0.7rem] leading-snug text-ink-dim">
              <Info size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-plasma" />
              {t('guide.disclaimer')}
            </p>

            <ol ref={logRef} role="log" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3">
              {messages.map((message) =>
                message.from === 'visitor' ? (
                  <li key={message.id} className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-neon/15 px-3 py-2 text-sm">
                    <span className="sr-only">{t('guide.you')} : </span>
                    {labelOf(message.question, message.context)}
                  </li>
                ) : (
                  <GuideMessage
                    key={message.id}
                    reply={render(message)}
                    instant={reducedMotion || message.id !== lastGuideId || spokenId === message.id}
                    onDone={() => setSpokenId(message.id)}
                    onGo={go}
                  />
                ),
              )}
            </ol>

            <div className="border-t border-ink/10 p-3">
              <p className="font-tech text-[0.6rem] uppercase tracking-[0.25em] text-ink-dim">{t('guide.askTitle')}</p>
              <div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                {questions.map((question) => (
                  <button
                    key={`${question.id}-${question.artifactId ?? ''}`}
                    type="button"
                    onClick={() => ask(question)}
                    disabled={typing}
                    className="rounded-full border border-neon/40 px-3 py-1 text-xs text-ink transition hover:bg-neon/15 disabled:opacity-40"
                  >
                    {question.label}
                  </button>
                ))}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <div
        className={`fixed bottom-4 left-4 z-40 transition-transform duration-300 focus-within:translate-y-0 sm:bottom-6 sm:left-6 ${hidden && !open ? 'max-sm:translate-y-[150%]' : ''}`}
      >
        {/* Greeting bubble */}
        <AnimatePresence>
          {bubbleKey === key && !open && (
            <motion.div
              className="glass absolute bottom-16 left-0 flex w-[min(62vw,19rem)] items-start gap-2 rounded-2xl rounded-bl-sm bg-night/90 p-3 text-[0.8rem] leading-relaxed sm:text-sm shadow-[0_0_30px_rgb(46_230_255/0.15)]"
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { duration: DURATION.ui, ease: EASE.portal },
              }}
              exit={{
                opacity: 0,
                y: 6,
                transition: { duration: DURATION.micro },
              }}
              role="status"
            >
              <button type="button" onClick={openPanel} className="flex-1 text-start">
                <span className="block font-tech text-[0.6rem] uppercase tracking-[0.25em] text-neon">{t('guide.name')}</span>
                {greeting(context, t)}
              </button>
              <button
                type="button"
                onClick={() => setBubbleKey(null)}
                aria-label={t('guide.dismiss')}
                className="rounded-full p-1 text-ink-dim transition-colors hover:bg-ink/10 hover:text-ink"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The guide herself */}
        <button
          type="button"
          onClick={() => (open ? close() : openPanel())}
          aria-label={open ? t('guide.close') : t('guide.open')}
          aria-expanded={open}
          aria-controls="nova-panel"
          className="group relative grid size-14 place-items-center rounded-full transition-transform hover:scale-105"
        >
          <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-neon/20 [animation-duration:2.8s]" />
          <GuideAvatar speaking={speaking} size={56} className="relative drop-shadow-[0_0_12px_rgb(46_230_255/0.6)]" />
        </button>
      </div>
    </>
  )
}

function GuideMessage({ reply, instant, onDone, onGo }) {
  return (
    <li className="max-w-[92%] self-start rounded-2xl rounded-bl-sm border border-neon/20 bg-ink/5 px-3 py-2 text-sm leading-relaxed">
      {reply.badge && <ContentBadge type={reply.badge} className="mb-1.5" />}
      <p>
        <TypeText text={reply.text} instant={instant} onDone={onDone} />
      </p>
      {reply.actions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {reply.actions.map((action) => (
            <button
              key={action.to}
              type="button"
              onClick={() => onGo(action.to)}
              className="inline-flex items-center gap-1 rounded-full bg-neon/15 px-3 py-1 text-xs text-neon transition hover:bg-neon/25"
            >
              {action.label}
              <ArrowRight size={12} aria-hidden="true" className="rtl:rotate-180" />
            </button>
          ))}
        </div>
      )}
    </li>
  )
}
