import { Home, Menu } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { Button } from '../common/Button'
import { LanguageSwitcher } from './LanguageSwitcher'
import { MotionToggle } from './MotionToggle'

/**
 * Top bar: logo, one-click return to the lobby (EF-04), settings, menu.
 * On phones it slides away while the visitor scrolls down (`hidden`) and
 * comes back on scroll up; it stays visible if focused with the keyboard.
 */
export function TopBar({ menuOpen, onOpenMenu, hidden = false }) {
  const { t } = useI18n()
  // On phones the page scrolls under the bar: a dark blurred background keeps both readable.
  return (
    <header className={`fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-3 bg-void/80 px-4 py-3 backdrop-blur-md transition-transform duration-300 focus-within:translate-y-0 sm:bg-transparent sm:px-8 sm:py-5 sm:backdrop-blur-none ${hidden && !menuOpen ? 'max-sm:-translate-y-full' : ''}`}>
      <Link to="/lobby" className="group flex items-baseline gap-2" aria-label={`${t('brand.name')} — ${t('nav.lobby')}`}>
        <span className="font-tech text-sm font-bold tracking-[0.25em] text-ink transition-colors group-hover:text-neon" dir="ltr">
          HUMANITY<span className="text-neon"> 2046</span>
        </span>
      </Link>

      <div className="flex items-center gap-1 sm:gap-2">
        <Button variant="icon" to="/lobby" aria-label={t('nav.lobby')} title={t('nav.lobby')}>
          <Home size={18} aria-hidden="true" />
        </Button>
        <MotionToggle />
        <div className="hidden sm:block">
          <LanguageSwitcher />
        </div>
        <Button
          variant="icon"
          onClick={onOpenMenu}
          aria-label={t('nav.openMenu')}
          aria-expanded={menuOpen}
          aria-controls="main-menu"
        >
          <Menu size={20} aria-hidden="true" />
        </Button>
      </div>
    </header>
  )
}
