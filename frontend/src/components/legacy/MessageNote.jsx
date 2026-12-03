import { useState } from 'react'
import { motion } from 'framer-motion'
import { Flag } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext'
import { floatStyle, kindOf } from '../../data/legacy'

/**
 * One message of the wall (Hall of Legacy, EF-12): a glowing note that floats
 * gently, coloured by its kind (message, wish, idea), with a « Signaler » button.
 */
export function MessageNote({ message, fresh = false, reported = false, onReport }) {
  const { t, lang } = useI18n()
  const [confirming, setConfirming] = useState(false)
  const kind = kindOf(message.kind)
  const Icon = kind.icon
  const date = message.createdAt
    ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(message.createdAt))
    : null

  return (
    <motion.li
      layout
      initial={fresh ? { opacity: 0, scale: 0.6, y: -30 } : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 160, damping: 18 }}
      className="mb-4 break-inside-avoid"
    >
      <article
        className="legacy-float relative rounded-2xl border bg-night/70 p-4 backdrop-blur-sm"
        style={{ ...floatStyle(message.id), borderColor: `${kind.color}55`, boxShadow: `0 0 ${fresh ? 34 : 18}px ${kind.color}${fresh ? '55' : '22'}` }}
      >
        <p className="flex items-center gap-1.5 font-tech text-[0.55rem] uppercase tracking-[0.25em]" style={{ color: kind.color }}>
          <Icon size={13} aria-hidden="true" />
          {t(`legacy.kinds.${message.kind}`)}
        </p>
        <p dir="auto" className="mt-2 whitespace-pre-line break-words text-start text-[0.95rem] leading-relaxed text-ink">
          {message.content}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-dim">
          <span>
            — <bdi>{message.author || t('lab.anonymous')}</bdi>
            {date && ` · ${date}`}
          </span>
          <span className="ms-auto">
            {reported ? (
              <span>{t('lab.reported')}</span>
            ) : confirming ? (
              <span className="inline-flex items-center gap-2">
                {t('legacy.reportConfirm')}
                <button
                  type="button"
                  onClick={() => {
                    setConfirming(false)
                    onReport()
                  }}
                  className="rounded-full border border-red-400/50 px-2.5 py-1 text-red-200 hover:bg-red-400/10"
                >
                  {t('lab.reportYes')}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="rounded-full border border-ink/15 px-2.5 py-1 hover:text-ink">
                  {t('lab.reportNo')}
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="inline-flex items-center gap-1 hover:text-red-200">
                <Flag size={12} aria-hidden="true" />
                {t('lab.report')}
              </button>
            )}
          </span>
        </div>
      </article>
    </motion.li>
  )
}
