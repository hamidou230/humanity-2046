import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useLocation } from 'react-router-dom'
import { ArrowRight, RotateCcw, SkipForward } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'
import { useSettings } from '../app/SettingsContext'
import { Button } from '../components/common/Button'
import { LanguageSwitcher } from '../components/navigation/LanguageSwitcher'
import { Starfield } from '../components/intro/Starfield'
import { PortalRing } from '../components/intro/PortalRing'
import { readStorage, writeStorage } from '../utils/storage'

const SEEN_KEY = 'h2046.introSeen'
const COUNTDOWN = ['3', '2', '1']

/**
 * The Time Portal (EF-01): a ~7.5 s GSAP sequence in six steps —
 *  1. space environment, 2. countdown with a warp jump, 3. "YEAR 2046",
 *  4. the time gate opens, 5. HUMANITY 2046 logo, 6. ENTER THE MUSEUM.
 * Short and optional: a skip button (or Escape) jumps to the end; it is
 * skipped automatically on later visits and with reduced motion.
 */
export default function IntroPage() {
  const { t } = useI18n()
  const { reducedMotion } = useSettings()
  // Opened from the menu's "Time Portal" link: play it even if already seen.
  const replayRequested = Boolean(useLocation().state?.replay)
  const root = useRef(null)
  const countdownNumber = useRef(null)
  const timeline = useRef(null)
  const speed = useMemo(() => ({ value: 0 }), [])
  const [run, setRun] = useState(0)
  const [finished, setFinished] = useState(false)

  const finish = useCallback(() => {
    setFinished(true)
    writeStorage(SEEN_KEY, '1')
  }, [])

  const skip = useCallback(() => {
    timeline.current?.progress(1)
    finish()
  }, [finish])

  useLayoutEffect(() => {
    const autoSkip = reducedMotion || (run === 0 && !replayRequested && readStorage(SEEN_KEY) === '1')
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root)
      const [stars, countdown, year, flash, portal, logo, details] = [
        '[data-step=stars]',
        '[data-step=countdown]',
        '[data-step=year]',
        '[data-step=flash]',
        '[data-step=portal]',
        '[data-step=logo]',
        '[data-step=details]',
      ].map((selector) => q(selector))
      const number = countdownNumber.current

      gsap.set([countdown, year, portal, logo, details], { autoAlpha: 0 })
      gsap.set(stars, { opacity: 0 })
      gsap.set(flash, { opacity: 0 })
      speed.value = 0

      const tl = gsap.timeline({ onComplete: finish })

      // 1. Space environment
      tl.to(stars, { opacity: 1, duration: 1.2, ease: 'power1.out' }, 0)
      tl.to(speed, { value: 0.4, duration: 1.2 }, 0)

      // 2. Countdown while the stars accelerate into a warp jump
      tl.set(countdown, { autoAlpha: 1 }, 1)
      COUNTDOWN.forEach((digit, i) => {
        const at = 1 + i * 0.8
        tl.call(() => (number.textContent = digit), null, at)
        tl.fromTo(number, { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' }, at)
        tl.to(number, { opacity: 0, scale: 0.8, duration: 0.3, ease: 'power1.in' }, at + 0.5)
      })
      tl.to(speed, { value: 9, duration: 2.4, ease: 'power2.in' }, 1)
      tl.set(countdown, { autoAlpha: 0 }, 3.4)

      // 3. Arrival flash and "YEAR 2046"
      tl.to(flash, { opacity: 0.7, duration: 0.1 }, 3.4)
      tl.to(flash, { opacity: 0, duration: 0.5, ease: 'power2.out' }, 3.5)
      tl.to(speed, { value: 0.3, duration: 1.3, ease: 'power3.out' }, 3.45)
      tl.fromTo(
        year,
        { autoAlpha: 0, scale: 1.2, letterSpacing: '0.9em' },
        { autoAlpha: 1, scale: 1, letterSpacing: '0.3em', duration: 1, ease: 'power3.out' },
        3.5,
      )
      tl.to(year, { autoAlpha: 0, y: -24, duration: 0.5, ease: 'power1.in' }, 4.9)

      // 4. The time gate opens
      tl.fromTo(portal, { autoAlpha: 0, scale: 0.15, rotate: -90 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 1.4, ease: 'expo.out' }, 5.1)

      // 5. Logo
      tl.fromTo(logo, { autoAlpha: 0, scale: 0.9, filter: 'blur(12px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 1, ease: 'power2.out' }, 6)

      // 6. Subtitle, slogan and the ENTER button
      tl.fromTo(details, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out' }, 6.7)

      timeline.current = tl
      if (autoSkip) {
        tl.progress(1)
        finish()
      }
    }, root)

    return () => {
      timeline.current = null
      ctx.revert()
    }
  }, [run, reducedMotion, replayRequested, speed, finish])

  // Escape skips the introduction.
  useEffect(() => {
    if (finished) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') skip()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finished, skip])

  const replay = () => {
    setFinished(false)
    setRun((n) => n + 1)
  }

  return (
    <main ref={root} className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div data-step="stars" className="absolute inset-0">
        <Starfield speed={speed} reducedMotion={reducedMotion} />
        <div
          className="absolute inset-0"
          style={{ background: 'radial-gradient(ellipse 70% 55% at 50% 50%, rgb(139 92 246 / 0.16), transparent 70%)' }}
        />
      </div>

      <div className="absolute end-4 top-4 z-20">
        <LanguageSwitcher />
      </div>

      {/* 2. Countdown */}
      <div data-step="countdown" className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center" aria-hidden="true">
        <p className="font-tech text-xs uppercase tracking-[0.5em] text-neon">{t('intro.countdown')}</p>
        <span ref={countdownNumber} className="mt-4 font-tech text-8xl font-bold text-ink text-glow" dir="ltr" />
      </div>

      {/* 3. YEAR 2046 */}
      <p
        data-step="year"
        className="pointer-events-none absolute z-10 whitespace-nowrap font-tech text-3xl font-bold text-relic sm:text-6xl"
        style={{ textShadow: '0 0 30px rgb(233 185 73 / 0.6)' }}
        dir="ltr"
        aria-hidden="true"
      >
        YEAR 2046
      </p>

      <div data-step="flash" className="pointer-events-none absolute inset-0 z-30 bg-[radial-gradient(circle,#f4f7ff,#7ff0ff_45%,#8b5cf6)]" aria-hidden="true" />

      {/* 4–6. Portal, logo, details */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative flex items-center justify-center">
          <div data-step="portal">
            <PortalRing />
          </div>
          <div data-step="logo" className="absolute flex flex-col items-center">
            <p className="font-tech text-[0.65rem] uppercase tracking-[0.5em] text-relic">YEAR 2046</p>
            <h1 className="mt-3 font-tech text-3xl font-bold tracking-[0.12em] text-glow sm:text-5xl" dir="ltr">
              HUMANITY <span className="text-neon">2046</span>
            </h1>
            <p className="mt-2 font-display text-sm text-ink sm:text-lg">{t('brand.subtitle')}</p>
          </div>
        </div>

        <div data-step="details" className="mt-4 flex flex-col items-center">
          <p className="max-w-md text-sm leading-relaxed text-ink-dim">{t('brand.slogan')}</p>
          {finished && (
            <Button to="/lobby" size="lg" className="mt-8">
              {t('intro.enter')}
              <ArrowRight size={16} aria-hidden="true" className="rtl:rotate-180" />
            </Button>
          )}
          <p className="mt-8 font-tech text-[0.6rem] uppercase tracking-[0.3em] text-ink-dim/70">{t('brand.team')}</p>
        </div>
      </div>

      <div className="absolute bottom-6 z-20">
        {finished ? (
          !reducedMotion && (
            <Button variant="ghost" size="sm" onClick={replay}>
              <RotateCcw size={14} aria-hidden="true" />
              {t('intro.replay')}
            </Button>
          )
        ) : (
          <Button variant="ghost" size="sm" onClick={skip}>
            {t('intro.skip')}
            <SkipForward size={14} aria-hidden="true" className="rtl:rotate-180" />
          </Button>
        )}
      </div>
    </main>
  )
}
