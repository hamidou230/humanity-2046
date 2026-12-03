import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { usePassport } from '../../hooks/usePassport'
import { DURATION, EASE } from '../../animations/tokens'

const SHOW_MS = 5000

/**
 * « Badge débloqué ! » (EF-13): announced once, wherever the visitor is,
 * then the badge is marked as seen. Clicking opens the passport.
 */
export function BadgeToast() {
  const { t } = useI18n()
  const { badges, progress } = usePassport()
  const fresh = badges.find((badge) => badge.done && !progress.badgesSeen.includes(badge.id))
  const { markBadgeSeen } = progress

  useEffect(() => {
    if (!fresh) return undefined
    const id = setTimeout(() => markBadgeSeen(fresh.id), SHOW_MS)
    return () => clearTimeout(id)
  }, [fresh, markBadgeSeen])

  const Icon = fresh?.icon
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-[45] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {fresh && (
          <motion.div
            key={fresh.id}
            initial={{ opacity: 0, y: -16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE.portal } }}
            exit={{ opacity: 0, y: -10, transition: { duration: DURATION.ui } }}
            className="pointer-events-auto"
          >
            <Link
              to="/passport"
              onClick={() => markBadgeSeen(fresh.id)}
              // Opaque: it may appear over the memory alert for a few seconds.
              className="flex items-center gap-3 rounded-2xl border bg-night/95 px-4 py-3 backdrop-blur-md"
              style={{ borderColor: `${fresh.accent}88`, boxShadow: `0 0 30px ${fresh.accent}44` }}
            >
              <motion.span
                className="grid size-11 shrink-0 place-items-center rounded-xl"
                style={{ background: `${fresh.accent}22`, color: fresh.accent }}
                initial={{ rotate: -30, scale: 0.4 }}
                animate={{ rotate: 0, scale: [0.4, 1.25, 1] }}
                transition={{ duration: 0.7, delay: 0.15 }}
              >
                <Icon size={22} aria-hidden="true" />
              </motion.span>
              <span>
                <span className="block font-tech text-[0.6rem] uppercase tracking-[0.25em]" style={{ color: fresh.accent }}>
                  {t('passport.unlocked')}
                </span>
                <span className="block font-display font-semibold">{t(`passport.badges.${fresh.id}.name`)}</span>
                <span className="block text-xs text-ink-dim">{t('passport.see')}</span>
              </span>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
