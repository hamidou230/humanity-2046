import { Suspense, useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useOutlet } from 'react-router-dom'
import { pageVariants } from '../animations/tokens'
import { useI18n } from '../i18n/I18nContext'
import { Loader } from '../components/common/Loader'
import { LanguageSwitcher } from '../components/navigation/LanguageSwitcher'
import { MainMenu } from '../components/navigation/MainMenu'
import { TopBar } from '../components/navigation/TopBar'

/**
 * Shell for every screen after the Time Portal: top bar, global menu and a
 * smooth page transition (no abrupt page change — EF-06).
 */
export function MuseumLayout() {
  const { t } = useI18n()
  const location = useLocation()
  const outlet = useOutlet()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-night focus:px-4 focus:py-2"
      >
        {t('nav.skipToContent')}
      </a>
      <TopBar menuOpen={menuOpen} onOpenMenu={() => setMenuOpen(true)} />
      <MainMenu open={menuOpen} onClose={closeMenu} />

      <main id="content" className="px-4 pb-16 pt-24 sm:px-8 sm:pt-32">
        <AnimatePresence mode="wait">
          <motion.div key={location.pathname} variants={pageVariants} initial="initial" animate="animate" exit="exit">
            <Suspense fallback={<Loader />}>{outlet}</Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* On phones the language switcher moves to the bottom so the top bar stays light. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center sm:hidden">
        <div className="glass pointer-events-auto rounded-full">
          <LanguageSwitcher />
        </div>
      </div>
    </>
  )
}
