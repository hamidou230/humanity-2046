import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'
import { Button } from '../components/common/Button'
import { LanguageSwitcher } from '../components/navigation/LanguageSwitcher'
import { DURATION, EASE } from '../animations/tokens'

/**
 * Time Portal (EF-01). Phase 2 shell: brand + entry button.
 * Phase 3 replaces the body with the 6-step GSAP sequence + skip button.
 */
export default function IntroPage() {
  const { t } = useI18n()
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div className="absolute end-4 top-4">
        <LanguageSwitcher />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: DURATION.cinematic, ease: EASE.portal }}
        className="flex flex-col items-center"
      >
        <p className="font-tech text-xs uppercase tracking-[0.5em] text-neon">YEAR 2046</p>
        <h1 className="mt-6 font-tech text-5xl font-bold tracking-[0.12em] text-glow sm:text-7xl" dir="ltr">
          HUMANITY <span className="text-neon">2046</span>
        </h1>
        <p className="mt-4 font-display text-lg text-ink-dim sm:text-xl">{t('brand.subtitle')}</p>
        <p className="mt-8 max-w-xl text-sm leading-relaxed text-ink-dim">{t('brand.slogan')}</p>

        <Button to="/lobby" size="lg" className="mt-12">
          {t('intro.enter')}
          <ArrowRight size={16} aria-hidden="true" className="rtl:rotate-180" />
        </Button>

        <p className="mt-10 font-tech text-[0.6rem] uppercase tracking-[0.3em] text-ink-dim/70">{t('brand.team')}</p>
      </motion.div>
    </main>
  )
}
