import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { Award, BookOpen, Clock, FlaskConical, Home, IdCard, MessageSquareHeart, Orbit, X, ShieldAlert, Sparkles } from 'lucide-react'
import { HALLS } from '../../data/halls'
import { useI18n } from '../../i18n/I18nContext'
import { DURATION, EASE } from '../../animations/tokens'
import { Button } from '../common/Button'
import { BackendStatus } from './BackendStatus'

const SECONDARY_LINKS = [
  { to: '/time-machine', key: 'nav.timeMachine', icon: Clock },
  { to: '/mission', key: 'nav.memory', icon: ShieldAlert },
  { to: '/exposition', key: 'nav.exhibition', icon: Sparkles },
  { to: '/lab', key: 'nav.futureLab', icon: FlaskConical },
  { to: '/legacy', key: 'nav.legacy', icon: MessageSquareHeart },
  { to: '/passport', key: 'nav.passport', icon: IdCard },
  { to: '/certificat', key: 'nav.certificate', icon: Award },
  { to: '/credits', key: 'nav.credits', icon: BookOpen },
]

const linkClass = ({ isActive }) =>
  `group flex items-center gap-3 rounded-xl px-4 py-3 transition-colors ${
    isActive ? 'bg-neon/10 text-neon' : 'text-ink hover:bg-ink/5 hover:text-neon'
  }`

/**
 * Global menu, reachable from every screen (EF-04). It is also the
 * "menu de secours": every hall is one click away without walking.
 */
export function MainMenu({ open, onClose }) {
  const { t, dir } = useI18n()
  const offscreen = dir === 'rtl' ? '-100%' : '100%'
  const closeRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    closeRef.current?.focus()
    const onKey = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex justify-end bg-void/70 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION.ui }}
          onClick={onClose}
        >
          <motion.nav
            id="main-menu"
            role="dialog"
            aria-modal="true"
            aria-label={t('nav.menu')}
            className="glass flex h-full w-full max-w-sm flex-col gap-6 overflow-y-auto rounded-none p-6 sm:rounded-s-3xl"
            initial={{ x: offscreen }}
            animate={{ x: 0 }}
            exit={{ x: offscreen }}
            transition={{ duration: DURATION.ui, ease: EASE.portal }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-tech text-xs uppercase tracking-[0.3em] text-neon">{t('nav.menu')}</span>
              <Button ref={closeRef} variant="icon" onClick={onClose} aria-label={t('nav.closeMenu')}>
                <X size={20} aria-hidden="true" />
              </Button>
            </div>

            <NavLink to="/lobby" onClick={onClose} className={linkClass}>
              <Home size={18} aria-hidden="true" />
              <span className="font-display">{t('nav.lobby')}</span>
            </NavLink>
            {/* `replay` state: the Time Portal plays again even if already seen. */}
            <NavLink to="/" state={{ replay: true }} onClick={onClose} className={linkClass} end>
              <Orbit size={18} aria-hidden="true" />
              <span className="font-display">{t('nav.portal')}</span>
            </NavLink>

            <section>
              <h2 className="px-4 pb-2 font-tech text-[0.6rem] uppercase tracking-[0.3em] text-ink-dim">
                {t('nav.halls')}
              </h2>
              <ul>
                {HALLS.map((hall) => (
                  <li key={hall.id}>
                    <NavLink to={`/hall/${hall.id}`} onClick={onClose} className={linkClass}>
                      <span className="font-tech text-[0.65rem]" style={{ color: hall.accent }}>
                        {hall.number}
                      </span>
                      <span className="font-display">{t(`halls.${hall.id}.name`)}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </section>

            <ul className="border-t border-ink/10 pt-4">
              {SECONDARY_LINKS.map(({ to, key, icon: Icon }) => (
                <li key={to}>
                  <NavLink to={to} onClick={onClose} className={linkClass}>
                    <Icon size={18} aria-hidden="true" />
                    <span className="font-display">{t(key)}</span>
                  </NavLink>
                </li>
              ))}
            </ul>

            <div className="mt-auto border-t border-ink/10 pt-4">
              <BackendStatus />
            </div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
