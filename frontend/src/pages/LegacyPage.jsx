import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Award, CheckCircle2, CloudOff, Infinity as InfinityIcon, Loader2, RefreshCw, Send } from 'lucide-react'
import { AUTHOR_MAX, MESSAGE_KINDS, MESSAGE_MAX, MESSAGE_MIN, cleanText, isValidMessage, toMessagePayload } from '../data/legacy'
import { useI18n } from '../i18n/I18nContext'
import { config } from '../config'
import { api, contributionError } from '../services/api'
import { useRememberedIds } from '../hooks/useRememberedIds'
import { Button } from '../components/common/Button'
import { ContentBadge } from '../components/common/ContentBadge'
import { GlassPanel } from '../components/common/GlassPanel'
import { MessageNote } from '../components/legacy/MessageNote'

const REPORTED_KEY = 'h2046.legacyReported'
// The closing sentence of the museum (EF-12), kept in its original English.
const FINAL_WORDS = 'The future is not something we discover. It is something we build together.'.split(' ')

/**
 * Hall of Legacy (EF-12): the visitor leaves a message, a wish or an idea for
 * 2046; every message appears on an animated digital wall seen by all
 * visitors. The visit ends with the museum's final message.
 */
export default function LegacyPage() {
  const { t, lang } = useI18n()
  const [kind, setKind] = useState('message')
  const [content, setContent] = useState('')
  const [author, setAuthor] = useState('')
  const [touched, setTouched] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(null)
  const [justSent, setJustSent] = useState(null)

  const [wall, setWall] = useState({ status: 'loading', items: [] })
  const [waking, setWaking] = useState(false)
  const [reported, addReported] = useRememberedIds(REPORTED_KEY)
  const wallRef = useRef(null)

  const length = cleanText(content).length
  const showError = (touched && !isValidMessage(content)) || sendError?.fields.includes('content')

  const load = useCallback((signal) => {
    const wakingTimer = setTimeout(() => setWaking(true), config.wakingNoticeMs)
    return api
      .messages({ signal })
      .then((data) => setWall({ status: 'ready', items: data.messages }))
      .catch(() => {
        if (!signal?.aborted) setWall((current) => ({ ...current, status: 'offline' }))
      })
      .finally(() => {
        clearTimeout(wakingTimer)
        setWaking(false)
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  const retry = () => {
    setWall((current) => ({ ...current, status: 'loading' }))
    load()
  }

  const submit = async (event) => {
    event.preventDefault()
    setTouched(true)
    if (!isValidMessage(content)) return
    setSending(true)
    setSendError(null)
    try {
      const { message } = await api.leaveMessage(toMessagePayload({ kind, content, author }))
      setContent('')
      setTouched(false)
      setJustSent(message.id)
      setWall((current) => ({ status: 'ready', items: [message, ...current.items.filter((item) => item.id !== message.id)] }))
      wallRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (error) {
      setSendError({ key: `lab.errors.${contributionError(error)}`, fields: (error.details ?? []).map((detail) => detail.field) })
    } finally {
      setSending(false)
    }
  }

  const report = async (id) => {
    addReported(id)
    try {
      const { hidden } = await api.reportMessage(id)
      if (hidden) setWall((current) => ({ ...current, items: current.items.filter((item) => item.id !== id) }))
    } catch {
      /* reporting is best effort */
    }
  }

  const inputClass = 'rounded-xl border bg-void/60 px-4 py-2.5 text-ink outline-none transition placeholder:text-ink-dim/50 focus:border-neon focus:shadow-[0_0_18px_rgb(46_230_255/0.25)]'

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center gap-2 font-tech text-[0.65rem] uppercase tracking-[0.35em] text-neon">
          <InfinityIcon size={14} aria-hidden="true" />
          HALL OF LEGACY
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-balance sm:text-5xl">{t('legacy.title')}</h1>
        <p className="mt-4 text-ink-dim text-pretty">{t('legacy.lead')}</p>
      </header>

      {/* Form */}
      <GlassPanel as="form" onSubmit={submit} noValidate className="mx-auto mt-10 flex max-w-2xl flex-col gap-5 p-5 sm:p-7">
        <fieldset>
          <legend className="text-sm font-medium text-ink">{t('legacy.kindLabel')}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {MESSAGE_KINDS.map((option) => {
              const Icon = option.icon
              const selected = kind === option.id
              return (
                <label
                  key={option.id}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-neon ${selected ? 'text-night' : 'border-ink/15 text-ink-dim hover:text-ink'}`}
                  style={selected ? { background: option.color, borderColor: option.color } : undefined}
                >
                  <input type="radio" name="legacy-kind" value={option.id} checked={selected} onChange={() => setKind(option.id)} className="sr-only" />
                  <Icon size={14} aria-hidden="true" />
                  {t(`legacy.kinds.${option.id}`)}
                </label>
              )
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="legacy-content" className="text-sm font-medium text-ink">
            {t('legacy.contentLabel')}
          </label>
          <textarea
            id="legacy-content"
            value={content}
            rows={4}
            maxLength={MESSAGE_MAX}
            placeholder={t(`legacy.placeholders.${kind}`)}
            aria-invalid={showError || undefined}
            aria-describedby="legacy-content-help"
            onChange={(event) => setContent(event.target.value)}
            onBlur={() => content && setTouched(true)}
            className={`resize-none ${inputClass} ${showError ? 'border-red-400/70' : 'border-ink/20'}`}
          />
          <p id="legacy-content-help" className={`flex justify-between gap-2 text-xs ${showError ? 'text-red-300' : 'text-ink-dim'}`}>
            <span>{showError && length < MESSAGE_MIN ? t('lab.tooShort', { min: MESSAGE_MIN }) : ''}</span>
            <span className="font-tech">
              {length}/{MESSAGE_MAX}
            </span>
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="legacy-author" className="flex items-baseline gap-2 text-sm font-medium text-ink">
            {t('lab.fields.author')}
            <span className="text-xs font-normal text-ink-dim">({t('lab.optional')})</span>
          </label>
          <input
            id="legacy-author"
            value={author}
            maxLength={AUTHOR_MAX}
            autoComplete="nickname"
            placeholder={t('lab.placeholders.author')}
            aria-describedby="legacy-author-help"
            onChange={(event) => setAuthor(event.target.value)}
            className={`${inputClass} border-ink/20`}
          />
          <p id="legacy-author-help" className="text-xs text-ink-dim">
            {t('legacy.authorHelp')}
          </p>
        </div>

        <p className="text-xs text-ink-dim">{t('legacy.rules')}</p>

        <AnimatePresence>
          {sendError && (
            <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="rounded-xl border border-red-400/50 bg-red-400/10 p-3 text-sm text-red-100">
              {t(sendError.key)}
            </motion.p>
          )}
        </AnimatePresence>

        <Button type="submit" disabled={sending}>
          {sending ? <Loader2 size={16} aria-hidden="true" className="animate-spin" /> : <Send size={16} aria-hidden="true" />}
          {sending ? t('lab.sending') : t('legacy.send')}
        </Button>
      </GlassPanel>

      {/* The wall */}
      <section ref={wallRef} className="mt-16 scroll-mt-24" aria-labelledby="legacy-wall">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="legacy-wall" className="font-tech text-lg font-bold tracking-[0.2em] text-neon sm:text-2xl">
              {t('legacy.wallTitle')}
            </h2>
            <p className="mt-1 text-sm text-ink-dim">{t('legacy.wallLead')}</p>
          </div>
          <ContentBadge type="visitor" />
        </div>

        <AnimatePresence>
          {justSent && (
            <motion.p initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-400/10 p-3 text-sm text-emerald-100">
              <CheckCircle2 size={16} aria-hidden="true" />
              {t('legacy.sent')}
            </motion.p>
          )}
        </AnimatePresence>

        <div className="legacy-wall relative mt-6 min-h-48 overflow-hidden rounded-3xl border border-neon/15 p-4 sm:p-6">
          {wall.status === 'loading' && (
            <p role="status" className="flex items-center gap-2 text-sm text-ink-dim">
              <Loader2 size={16} aria-hidden="true" className="animate-spin text-neon" />
              {waking ? t('lab.waking') : t('legacy.loading')}
            </p>
          )}

          {wall.status === 'offline' && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <CloudOff size={28} aria-hidden="true" className="text-ink-dim" />
              <p className="text-sm text-ink-dim">{t('legacy.offline')}</p>
              <Button variant="ghost" size="sm" onClick={retry}>
                <RefreshCw size={14} aria-hidden="true" />
                {t('lab.retry')}
              </Button>
            </div>
          )}

          {wall.status === 'ready' && wall.items.length === 0 && <p className="py-6 text-center text-sm text-ink-dim">{t('legacy.empty')}</p>}

          {wall.status === 'ready' && wall.items.length > 0 && (
            <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3">
              <AnimatePresence initial={false}>
                {wall.items.map((message) => (
                  <MessageNote key={message.id} message={message} fresh={message.id === justSent} reported={reported.includes(message.id)} onReport={() => report(message.id)} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </section>

      {/* Final message of the museum */}
      <section className="mx-auto mt-20 max-w-3xl pb-6 text-center" aria-labelledby="legacy-final">
        <p className="font-tech text-[0.6rem] uppercase tracking-[0.35em] text-relic">{t('legacy.finalKicker')}</p>
        <h2 id="legacy-final" lang="en" dir="ltr" className="mt-5 font-display text-3xl font-semibold leading-snug text-balance sm:text-4xl">
          {FINAL_WORDS.map((word, index) => (
            <Fragment key={index}>
              <motion.span
                className="inline-block"
                initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
                whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ delay: index * 0.12, duration: 0.6 }}
              >
                {word}
              </motion.span>{' '}
            </Fragment>
          ))}
        </h2>
        {lang !== 'en' && <p className="mt-4 text-ink-dim">{t('legacy.finalTranslation')}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button to="/certificat">
            <Award size={15} aria-hidden="true" />
            {t('legacy.goCertificate')}
          </Button>
          <Button variant="ghost" to="/lobby">
            {t('nav.lobby')}
          </Button>
        </div>
      </section>
    </div>
  )
}
