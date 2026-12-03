import { useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronDown, Flag, Heart } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext'
import { ContentBadge } from '../common/ContentBadge'

/**
 * One invention of the gallery « THE INVENTIONS OF TOMORROW » (EF-11).
 * Always labelled « Idée imaginée par un visiteur ». Without `onLike` it is
 * the live preview of the form (no buttons: nothing decorative).
 */
export function InventionCard({ invention, liked = false, reported = false, onLike, onReport, preview = false }) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(preview)
  const [confirming, setConfirming] = useState(false)
  const placeholder = (field) => <span className="text-ink-dim/60 italic">{t(`lab.placeholders.${field}`)}</span>
  const date = invention.createdAt ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(invention.createdAt)) : null

  return (
    <motion.article
      layout={!preview}
      initial={preview ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="glass relative flex h-full flex-col gap-3 overflow-hidden rounded-2xl p-5"
    >
      <span aria-hidden="true" className="pointer-events-none absolute -end-12 -top-12 size-40 rounded-full bg-pink-400/15 blur-3xl" />
      <ContentBadge type="visitor" className="w-fit" />
      <h3 className="font-display text-xl font-semibold text-balance">{invention.name || placeholder('name')}</h3>
      <div>
        <p className="font-tech text-[0.55rem] uppercase tracking-[0.25em] text-pink-300">{t('lab.fields.problem')}</p>
        <p className="mt-1 text-sm text-ink-dim">{invention.problem || placeholder('problem')}</p>
      </div>
      <p className="text-sm leading-relaxed text-ink">{invention.description || placeholder('description')}</p>

      {preview ? (
        <div>
          <p className="font-tech text-[0.55rem] uppercase tracking-[0.25em] text-pink-300">{t('lab.fields.howItWorks')}</p>
          <p className="mt-1 text-sm text-ink-dim">{invention.howItWorks || placeholder('howItWorks')}</p>
        </div>
      ) : (
        <div>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="inline-flex items-center gap-1 font-tech text-[0.6rem] uppercase tracking-[0.2em] text-pink-300 hover:text-pink-200">
            {t('lab.fields.howItWorks')}
            <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
          {open && <p className="mt-1 text-sm text-ink-dim">{invention.howItWorks}</p>}
        </div>
      )}

      <p className="mt-auto pt-1 text-xs text-ink-dim">
        {t('lab.by', { author: '\u2068' + (invention.author || t('lab.anonymous')) + '\u2069' })}
        {date && ` · ${date}`}
      </p>

      {onLike && (
        <div className="flex flex-wrap items-center gap-2 border-t border-ink/10 pt-3">
          <button
            type="button"
            onClick={onLike}
            disabled={liked}
            aria-pressed={liked}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition ${liked ? 'border-pink-300/60 bg-pink-300/15 text-pink-200' : 'border-ink/15 text-ink-dim hover:border-pink-300/60 hover:text-pink-200'}`}
          >
            <motion.span key={invention.likes} initial={{ scale: liked ? 1.6 : 1 }} animate={{ scale: 1 }}>
              <Heart size={15} aria-hidden="true" fill={liked ? 'currentColor' : 'none'} />
            </motion.span>
            {liked ? t('lab.liked') : t('lab.like')}
            <span className="font-tech text-xs">{invention.likes}</span>
          </button>
          <span className="ms-auto">
            {reported ? (
              <span className="text-xs text-ink-dim">{t('lab.reported')}</span>
            ) : confirming ? (
              <span className="inline-flex items-center gap-2 text-xs">
                {t('lab.reportConfirm')}
                <button type="button" onClick={() => { setConfirming(false); onReport() }} className="rounded-full border border-red-400/50 px-2.5 py-1 text-red-200 hover:bg-red-400/10">
                  {t('lab.reportYes')}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="rounded-full border border-ink/15 px-2.5 py-1 text-ink-dim hover:text-ink">
                  {t('lab.reportNo')}
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="inline-flex items-center gap-1 text-xs text-ink-dim hover:text-red-200">
                <Flag size={13} aria-hidden="true" />
                {t('lab.report')}
              </button>
            )}
          </span>
        </div>
      )}
    </motion.article>
  )
}
