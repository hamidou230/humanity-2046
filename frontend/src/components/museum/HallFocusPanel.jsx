import { motion } from 'framer-motion'
import { ArrowRight, X } from 'lucide-react'
import { DURATION, EASE } from '../../animations/tokens'
import { useI18n } from '../../i18n/I18nContext'
import { Button } from '../common/Button'

/**
 * Shown when a hall door is near, hovered or clicked (EF-03):
 * hall number, name, short description and the "Explore" button.
 */
export function HallFocusPanel({ hall, visited, showKeyHint, onExplore, onClose }) {
  const { t } = useI18n()
  return (
    <motion.section
      key={hall.id}
      aria-live="polite"
      aria-label={t(`halls.${hall.id}.name`)}
      className="glass pointer-events-auto relative w-[min(92vw,26rem)] rounded-2xl p-5"
      style={{ borderColor: `${hall.accent}66`, boxShadow: `0 0 40px ${hall.accent}26` }}
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.98 }}
      transition={{ duration: DURATION.ui, ease: EASE.portal }}
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={t('lobby.close')}
          className="absolute end-3 top-3 rounded-full p-1.5 text-ink-dim transition-colors hover:bg-ink/10 hover:text-ink"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
      <p className="font-tech text-[0.65rem] tracking-[0.3em]" style={{ color: hall.accent }}>
        HALL {hall.number}
        {visited && <span className="ms-3 text-relic">· {t('lobby.visited')}</span>}
      </p>
      <h2 className="mt-2 font-display text-2xl font-semibold">{t(`halls.${hall.id}.name`)}</h2>
      <p className="mt-1 text-sm text-ink-dim">{t(`halls.${hall.id}.tagline`)}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={onExplore} size="sm">
          {t('pages.explore')}
          <ArrowRight size={14} aria-hidden="true" className="rtl:rotate-180" />
        </Button>
        {showKeyHint && (
          <span className="text-xs text-ink-dim">
            {t('lobby.pressE')} <kbd className="rounded border border-ink/25 px-1.5 py-0.5 font-tech text-[0.65rem]">E</kbd>
          </span>
        )}
      </div>
    </motion.section>
  )
}
