import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, CloudOff, FlaskConical, Loader2, RefreshCw, Rocket } from 'lucide-react'
import { LAB_FIELDS, emptyInvention, invalidFields, toPayload } from '../data/futureLab'
import { useI18n } from '../i18n/I18nContext'
import { api } from '../services/api'
import { readStorage, writeStorage } from '../utils/storage'
import { Button } from '../components/common/Button'
import { GlassPanel } from '../components/common/GlassPanel'
import { InventionCard } from '../components/lab/InventionCard'

const LIKED_KEY = 'h2046.labLiked'
const REPORTED_KEY = 'h2046.labReported'
// After this delay without answer, the visitor is told that the server is waking up.
const WAKING_AFTER_MS = 3000

const loadIds = (key) => {
  try {
    const ids = JSON.parse(readStorage(key) ?? '[]')
    return Array.isArray(ids) ? ids : []
  } catch {
    return []
  }
}

/** Ids remembered on this device (likes, reports): one appreciation per visitor and invention. */
function useRememberedIds(key) {
  const [ids, setIds] = useState(() => loadIds(key))
  const add = useCallback(
    (id) =>
      setIds((current) => {
        if (current.includes(id)) return current
        const next = [...current, id]
        writeStorage(key, JSON.stringify(next))
        return next
      }),
    [key],
  )
  return [ids, add]
}

/** Message for an API error, by kind. */
function errorKey(error) {
  if (error?.status === 422) return 'lab.errors.words'
  if (error?.status === 429) return 'lab.errors.tooMany'
  if (error?.status === 400) return 'lab.errors.invalid'
  return 'lab.errors.offline'
}

/**
 * Future Lab (EF-11): the visitor describes a problem, proposes an invention,
 * names it, explains how it works and sends it; every visitor sees the
 * gallery « THE INVENTIONS OF TOMORROW » and can appreciate or report ideas.
 * Contributions are labelled as ideas imagined by visitors.
 */
export default function FutureLabPage() {
  const { t } = useI18n()
  const [draft, setDraft] = useState(emptyInvention)
  const [touched, setTouched] = useState({})
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(null)
  const [justSent, setJustSent] = useState(null)

  const [sort, setSort] = useState('recent')
  const [gallery, setGallery] = useState({ status: 'loading', items: [] })
  const [waking, setWaking] = useState(false)
  const [liked, addLiked] = useRememberedIds(LIKED_KEY)
  const [reported, addReported] = useRememberedIds(REPORTED_KEY)
  const galleryRef = useRef(null)

  const invalid = invalidFields(draft)

  const load = useCallback((order, signal) => {
    const wakingTimer = setTimeout(() => setWaking(true), WAKING_AFTER_MS)
    return api
      .inventions(order, { signal })
      .then((data) => setGallery({ status: 'ready', items: data.inventions }))
      .catch(() => {
        if (!signal?.aborted) setGallery((current) => ({ ...current, status: 'offline' }))
      })
      .finally(() => {
        clearTimeout(wakingTimer)
        setWaking(false)
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    load(sort, controller.signal)
    return () => controller.abort()
  }, [sort, load])

  const retry = () => {
    setGallery((current) => ({ ...current, status: 'loading' }))
    load(sort)
  }

  const submit = async (event) => {
    event.preventDefault()
    setTouched(Object.fromEntries(LAB_FIELDS.map((field) => [field.id, true])))
    if (invalid.length) return
    setSending(true)
    setSendError(null)
    try {
      const { invention } = await api.proposeInvention(toPayload(draft))
      setDraft(emptyInvention())
      setTouched({})
      setJustSent(invention.id)
      setSort('recent')
      setGallery((current) => ({ status: 'ready', items: [invention, ...current.items.filter((item) => item.id !== invention.id)] }))
      galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (error) {
      setSendError({ key: errorKey(error), fields: (error.details ?? []).map((detail) => detail.field) })
    } finally {
      setSending(false)
    }
  }

  const like = async (id) => {
    addLiked(id)
    setGallery((current) => ({ ...current, items: current.items.map((item) => (item.id === id ? { ...item, likes: item.likes + 1 } : item)) }))
    try {
      const { likes } = await api.likeInvention(id)
      setGallery((current) => ({ ...current, items: current.items.map((item) => (item.id === id ? { ...item, likes } : item)) }))
    } catch {
      /* the optimistic count stays; it is corrected at the next loading */
    }
  }

  const report = async (id) => {
    addReported(id)
    try {
      const { hidden } = await api.reportInvention(id)
      if (hidden) setGallery((current) => ({ ...current, items: current.items.filter((item) => item.id !== id) }))
    } catch {
      /* reporting is best effort */
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center gap-2 font-tech text-[0.65rem] uppercase tracking-[0.35em] text-pink-300">
          <FlaskConical size={14} aria-hidden="true" />
          FUTURE LAB
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-balance sm:text-5xl">{t('lab.title')}</h1>
        <p className="mt-4 text-ink-dim text-pretty">{t('lab.lead')}</p>
      </header>

      {/* Form + live preview */}
      <div className="mt-10 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <GlassPanel as="form" onSubmit={submit} noValidate className="flex flex-col gap-5 p-5 sm:p-7">
          {LAB_FIELDS.map((field, index) => {
            const value = draft[field.id]
            const length = value.replace(/[ \t]+/g, ' ').trim().length
            const showError = (touched[field.id] && invalid.includes(field.id)) || sendError?.fields.includes(field.id)
            const Input = field.multiline ? 'textarea' : 'input'
            return (
              <div key={field.id} className="flex flex-col gap-1.5">
                <label htmlFor={`lab-${field.id}`} className="flex items-baseline gap-2 text-sm font-medium text-ink">
                  {!field.optional && <span className="font-tech text-[0.6rem] text-pink-300">0{index + 1}</span>}
                  {t(`lab.fields.${field.id}`)}
                  {field.optional && <span className="text-xs font-normal text-ink-dim">({t('lab.optional')})</span>}
                </label>
                <Input
                  id={`lab-${field.id}`}
                  value={value}
                  maxLength={field.max}
                  rows={field.multiline ? 3 : undefined}
                  placeholder={t(`lab.placeholders.${field.id}`)}
                  aria-invalid={showError || undefined}
                  aria-describedby={`lab-${field.id}-help`}
                  onChange={(event) => setDraft((current) => ({ ...current, [field.id]: event.target.value }))}
                  onBlur={() => setTouched((current) => ({ ...current, [field.id]: true }))}
                  className={`resize-none rounded-xl border bg-void/60 px-4 py-2.5 text-ink outline-none transition placeholder:text-ink-dim/50 focus:border-pink-300 focus:shadow-[0_0_18px_rgb(249_168_212/0.25)] ${showError ? 'border-red-400/70' : 'border-ink/20'}`}
                />
                <p id={`lab-${field.id}-help`} className={`flex justify-between gap-2 text-xs ${showError ? 'text-red-300' : 'text-ink-dim'}`}>
                  <span>{showError && length < field.min ? t('lab.tooShort', { min: field.min }) : field.optional ? t('lab.authorHelp') : ''}</span>
                  <span className="font-tech">
                    {length}/{field.max}
                  </span>
                </p>
              </div>
            )
          })}

          <p className="text-xs text-ink-dim">{t('lab.rules')}</p>

          <AnimatePresence>
            {sendError && (
              <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="rounded-xl border border-red-400/50 bg-red-400/10 p-3 text-sm text-red-100">
                {t(sendError.key)}
              </motion.p>
            )}
          </AnimatePresence>

          <Button type="submit" disabled={sending} className="!border-pink-300/60 !bg-pink-300/10 !text-pink-200">
            {sending ? <Loader2 size={16} aria-hidden="true" className="animate-spin" /> : <Rocket size={16} aria-hidden="true" />}
            {sending ? t('lab.sending') : t('lab.send')}
          </Button>
        </GlassPanel>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 font-tech text-[0.6rem] uppercase tracking-[0.3em] text-ink-dim">{t('lab.preview')}</p>
          <InventionCard invention={toPayload(draft)} preview />
        </div>
      </div>

      {/* Gallery */}
      <section ref={galleryRef} className="mt-16 scroll-mt-24" aria-labelledby="lab-gallery">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="lab-gallery" className="font-tech text-lg font-bold tracking-[0.2em] text-pink-200 sm:text-2xl">
              THE INVENTIONS OF TOMORROW
            </h2>
            <p className="mt-1 text-sm text-ink-dim">{t('lab.galleryLead')}</p>
          </div>
          <div className="glass flex rounded-full p-1" role="group" aria-label={t('lab.sortLabel')}>
            {['recent', 'popular'].map((order) => (
              <button
                key={order}
                type="button"
                aria-pressed={sort === order}
                onClick={() => setSort(order)}
                className={`rounded-full px-4 py-1.5 text-xs transition ${sort === order ? 'bg-pink-300/20 text-pink-100' : 'text-ink-dim hover:text-ink'}`}
              >
                {t(`lab.sort.${order}`)}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {justSent && (
            <motion.p initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-400/10 p-3 text-sm text-emerald-100">
              <CheckCircle2 size={16} aria-hidden="true" />
              {t('lab.sent')}
            </motion.p>
          )}
        </AnimatePresence>

        {gallery.status === 'loading' && (
          <div className="mt-6" role="status">
            <p className="flex items-center gap-2 text-sm text-ink-dim">
              <Loader2 size={16} aria-hidden="true" className="animate-spin text-pink-300" />
              {waking ? t('lab.waking') : t('lab.loading')}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="glass h-48 animate-pulse rounded-2xl" />
              ))}
            </div>
          </div>
        )}

        {gallery.status === 'offline' && (
          <GlassPanel className="mt-6 flex flex-col items-center gap-3 p-6 text-center">
            <CloudOff size={28} aria-hidden="true" className="text-ink-dim" />
            <p className="text-sm text-ink-dim">{t('lab.offline')}</p>
            <Button variant="ghost" size="sm" onClick={retry}>
              <RefreshCw size={14} aria-hidden="true" />
              {t('lab.retry')}
            </Button>
          </GlassPanel>
        )}

        {gallery.status === 'ready' && gallery.items.length === 0 && <p className="mt-6 text-sm text-ink-dim">{t('lab.empty')}</p>}

        {gallery.status === 'ready' && gallery.items.length > 0 && (
          <motion.ul layout className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence initial={false}>
              {gallery.items.map((invention) => (
                <motion.li key={invention.id} layout className={invention.id === justSent ? 'rounded-2xl ring-2 ring-pink-300/60' : ''}>
                  <InventionCard
                    invention={invention}
                    liked={liked.includes(invention.id)}
                    reported={reported.includes(invention.id)}
                    onLike={() => like(invention.id)}
                    onReport={() => report(invention.id)}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </section>
    </div>
  )
}
