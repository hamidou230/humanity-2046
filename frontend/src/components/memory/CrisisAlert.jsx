import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, PartyPopper, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useMemoryCrisis } from '../../app/MemoryCrisisContext'
import { useI18n } from '../../i18n/I18nContext'
import { DURATION, EASE } from '../../animations/tokens'

const SEEN_KEY = 'h2046.memoryAlertSeen'
const readSeen = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY)
  } catch {
    return null
  }
}
const writeSeen = (value) => {
  try {
    sessionStorage.setItem(SEEN_KEY, value)
  } catch {
    /* private browsing */
  }
}

/**
 * The alarm of the Memory Crisis (EF-10): a banner under the top bar when
 * the crisis breaks out, then a success banner when all memories are saved.
 * Never blocks anything for long: each banner shows once, closes by itself
 * after a few seconds, and can be closed at once.
 */
export function CrisisAlert() {
  const { t } = useI18n()
  const { started, startedAt, allSaved, total, saved } = useMemoryCrisis()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const kind = allSaved ? 'success' : 'alert'
  const id = started ? `${kind}:${startedAt}` : null
  const [seen, setSeen] = useState(readSeen)
  const visible = id !== null && seen !== id && pathname !== '/mission'

  // Both banners fade by themselves: on phones they sit over the hall's buttons,
  // so they must never stay in the way (the mission stays one tap away in the menu and with NOVA).
  useEffect(() => {
    if (!visible) return undefined
    const timer = setTimeout(
      () => {
        writeSeen(id)
        setSeen(id)
      },
      kind === 'success' ? 9000 : 12000,
    )
    return () => clearTimeout(timer)
  }, [visible, kind, id])

  const close = () => {
    writeSeen(id)
    setSeen(id)
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-3 sm:top-20">
      <AnimatePresence>
        {visible && (
          <motion.div
            key={id}
            role={kind === 'alert' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full max-w-xl items-start gap-3 rounded-2xl border p-3 backdrop-blur-md sm:p-4 ${kind === 'alert' ? 'memory-alert border-amber-400/60 bg-[#2a1408]/90' : 'border-emerald-400/60 bg-[#08261b]/90'}`}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DURATION.ui, ease: EASE.portal } }}
            exit={{ opacity: 0, y: -10, transition: { duration: DURATION.micro } }}
          >
            {kind === 'alert' ? <AlertTriangle size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-amber-300" /> : <PartyPopper size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-300" />}
            <div className="min-w-0 flex-1">
              <p className={`font-tech text-[0.65rem] uppercase tracking-[0.25em] ${kind === 'alert' ? 'text-amber-300' : 'text-emerald-300'}`}>
                {kind === 'alert' ? t('memory.alertTitle') : t('memory.successTitle')}
              </p>
              <p className="mt-1 text-sm">{kind === 'alert' ? t('memory.alertText', { count: total - saved.length }) : t('memory.successText')}</p>
              {kind === 'alert' && <p className="mt-1 font-tech text-[0.6rem] tracking-[0.15em] text-ink-dim">{t('memory.slogan')}</p>}
              {kind === 'alert' && (
                <button
                  type="button"
                  onClick={() => {
                    close()
                    navigate('/mission')
                  }}
                  className="mt-2 rounded-full bg-amber-300/20 px-4 py-1.5 text-xs text-amber-200 transition hover:bg-amber-300/30"
                >
                  {t('memory.seeMission')}
                </button>
              )}
            </div>
            <button type="button" onClick={close} aria-label={t('memory.dismissAlert')} className="rounded-full p-1.5 text-ink-dim transition hover:bg-ink/10 hover:text-ink">
              <X size={16} aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
