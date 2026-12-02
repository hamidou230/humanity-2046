import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useLocation } from 'react-router-dom'
import { ArrowRight, RotateCcw, SkipForward } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'
import { useSettings } from '../app/SettingsContext'
import { Button } from '../components/common/Button'
import { ErrorBoundary } from '../components/common/ErrorBoundary'
import { LanguageSwitcher } from '../components/navigation/LanguageSwitcher'
import { Starfield } from '../components/intro/Starfield'
import { PortalRing } from '../components/intro/PortalRing'
import { readStorage, writeStorage } from '../utils/storage'
import { isTouchDevice } from '../utils/webgl'

// The 3D scene (Three.js) is loaded on demand; the 2D starfield shows meanwhile.
const PortalScene = lazy(() => import('../scenes/intro/PortalScene'))

const SEEN_KEY = 'h2046.introSeen'
const COUNTDOWN = ['3', '2', '1']
const SCENE_TIMEOUT = 6000 // ms: past this, play the 2D version instead of waiting
const HIDDEN = { visibility: 'hidden' } // until GSAP takes over (no flash of the final layout)

const initialState = () => ({
  speed: 0, // star / tunnel speed
  tunnel: 0, // tunnel opacity
  approach: 0, // 0 = Earth far at the end of the tunnel, 1 = in place
  gate: 0, // time gate opening
  lift: 0, // 0 = Earth centred, 1 = Earth in the room reserved above the logo
  roll: 0, // camera roll during the jump
  frame: { ndcY: 0, fraction: 0.5 },
})

/**
 * The Time Portal (EF-01): a ~7.5 s GSAP sequence in six steps —
 *  1. space environment, 2. countdown and jump through the time tunnel,
 *  3. "YEAR 2046", 4. the time gate opens around the Earth, 5. logo,
 *  6. ENTER THE MUSEUM.
 * 3D (Three.js) when WebGL is available; 2D canvas + CSS otherwise or with
 * reduced motion. Short and optional: a skip button (or Escape) jumps to the
 * end; skipped automatically on later visits, replayable from the menu.
 */
export default function IntroPage() {
  const { t } = useI18n()
  const { reducedMotion, webglAvailable } = useSettings()
  // Opened from the menu's "Time Portal" link: play it even if already seen.
  const replayRequested = Boolean(useLocation().state?.replay)
  const root = useRef(null)
  const gateSpot = useRef(null)
  const countdownNumber = useRef(null)
  const timeline = useRef(null)
  // Mutable state shared with GSAP and the 3D scene (read every frame, never rendered).
  const [scene] = useState(initialState)
  const [run, setRun] = useState(0)
  const [finished, setFinished] = useState(false)
  const [fallback2D, setFallback2D] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const device = useMemo(() => ({ lowPower: (navigator.hardwareConcurrency ?? 8) <= 2, mobile: isTouchDevice() }), [])

  const is3D = webglAvailable && !reducedMotion && !fallback2D
  const waitingForScene = is3D && !sceneReady

  const finish = useCallback(() => {
    setFinished(true)
    writeStorage(SEEN_KEY, '1')
  }, [])

  const skip = useCallback(() => {
    timeline.current?.progress(1)
    finish()
  }, [finish])

  const onSceneReady = useCallback(() => setSceneReady(true), [])
  const onSceneError = useCallback(() => setFallback2D(true), [])

  // Slow network / weak device: do not keep the visitor waiting for the 3D scene.
  useEffect(() => {
    if (!waitingForScene) return undefined
    const timer = setTimeout(() => setFallback2D(true), SCENE_TIMEOUT)
    return () => clearTimeout(timer)
  }, [waitingForScene])

  // 3D: where the Earth must land = the empty square reserved above the logo.
  useLayoutEffect(() => {
    if (!is3D) return undefined
    const measure = () => {
      const rect = gateSpot.current?.getBoundingClientRect()
      if (!rect?.height) return
      const h = window.innerHeight
      // Intentional: `scene` is a mutable channel read by the 3D scene each frame, not React state.
      // eslint-disable-next-line react/immutability
      scene.frame = { ndcY: 1 - (2 * (rect.top + rect.height / 2)) / h, fraction: rect.height / h }
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [is3D, scene])

  useLayoutEffect(() => {
    if (waitingForScene) return undefined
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

      Object.assign(scene, initialState(), { frame: scene.frame })
      gsap.set([countdown, year, logo, details], { autoAlpha: 0 })
      if (portal.length) gsap.set(portal, { autoAlpha: 0 })
      gsap.set(stars, { opacity: 0 })
      gsap.set(flash, { opacity: 0 })

      const tl = gsap.timeline({ onComplete: finish })

      // 1. Space environment
      tl.to(stars, { opacity: 1, duration: 1.2, ease: 'power1.out' }, 0)
      tl.to(scene, { speed: 0.4, duration: 1.2 }, 0)

      // 2. Countdown while we accelerate into the jump
      tl.set(countdown, { autoAlpha: 1 }, 1)
      COUNTDOWN.forEach((digit, i) => {
        const at = 1 + i * 0.8
        tl.call(() => (number.textContent = digit), null, at)
        tl.fromTo(number, { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' }, at)
        tl.to(number, { opacity: 0, scale: 0.8, duration: 0.3, ease: 'power1.in' }, at + 0.5)
      })
      tl.set(countdown, { autoAlpha: 0 }, 3.4)
      tl.to(scene, { speed: is3D ? 14 : 9, duration: 2.4, ease: 'power2.in' }, 1)
      if (is3D) {
        tl.to(scene, { tunnel: 1, duration: 0.9, ease: 'power1.out' }, 1)
        tl.to(scene, { roll: 0.7, duration: 2.4, ease: 'power2.in' }, 1)
        tl.to(scene, { approach: 0.25, duration: 2.4, ease: 'power1.in' }, 1)
      }

      // 3. Arrival flash and "YEAR 2046"
      tl.to(flash, { opacity: 0.7, duration: 0.1 }, 3.4)
      tl.to(flash, { opacity: 0, duration: 0.5, ease: 'power2.out' }, 3.5)
      tl.to(scene, { speed: 0.3, duration: 1.3, ease: 'power3.out' }, 3.45)
      if (is3D) {
        tl.to(scene, { tunnel: 0, duration: 0.7, ease: 'power1.out' }, 3.4)
        tl.to(scene, { roll: 0, duration: 1.2, ease: 'power3.out' }, 3.4)
        tl.to(scene, { approach: 0.42, duration: 1.4, ease: 'power3.out' }, 3.4)
      }
      tl.fromTo(
        year,
        { autoAlpha: 0, scale: 1.2, letterSpacing: '0.9em' },
        { autoAlpha: 1, scale: 1, letterSpacing: '0.3em', duration: 1, ease: 'power3.out' },
        3.5,
      )
      tl.to(year, { autoAlpha: 0, y: -24, duration: 0.5, ease: 'power1.in' }, 4.9)

      // 4. The time gate opens (3D: around the Earth, which comes to us)
      if (is3D) {
        tl.to(scene, { approach: 1, duration: 1.8, ease: 'power3.inOut' }, 4.9)
        tl.to(scene, { gate: 1, duration: 1.6, ease: 'expo.out' }, 5.3)
        tl.to(scene, { lift: 1, duration: 1.4, ease: 'power2.inOut' }, 5.4)
      } else {
        tl.fromTo(portal, { autoAlpha: 0, scale: 0.15, rotate: -90 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 1.4, ease: 'expo.out' }, 5.1)
      }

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
  }, [run, reducedMotion, replayRequested, waitingForScene, is3D, scene, finish])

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
      <div data-step="stars" className="absolute inset-0" style={{ opacity: 0 }}>
        {(!is3D || !sceneReady) && <Starfield state={scene} reducedMotion={reducedMotion} />}
        {is3D && (
          <ErrorBoundary fallback={null} onError={onSceneError}>
            <Suspense fallback={null}>
              <div className="absolute inset-0">
                <PortalScene
                  state={scene}
                  reducedMotion={reducedMotion}
                  lowPower={device.lowPower}
                  mobile={device.mobile}
                  onReady={onSceneReady}
                />
              </div>
            </Suspense>
          </ErrorBoundary>
        )}
        {!is3D && (
          <div
            className="absolute inset-0"
            style={{ background: 'radial-gradient(ellipse 70% 55% at 50% 50%, rgb(139 92 246 / 0.16), transparent 70%)' }}
          />
        )}
      </div>

      <div className="absolute end-4 top-4 z-20">
        <LanguageSwitcher />
      </div>

      {/* 2. Countdown */}
      <div
        data-step="countdown"
        className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center"
        style={HIDDEN}
        aria-hidden="true"
      >
        <p className="rounded-full bg-void/60 px-4 py-1.5 font-tech text-xs uppercase tracking-[0.5em] text-neon">{t('intro.countdown')}</p>
        <span ref={countdownNumber} className="mt-4 font-tech text-8xl font-bold text-ink [text-shadow:0_0_24px_#04060d,0_0_18px_rgb(46_230_255/0.6)]" dir="ltr" />
      </div>

      {/* 3. YEAR 2046 */}
      <p
        data-step="year"
        className="pointer-events-none absolute z-10 whitespace-nowrap font-tech text-3xl font-bold text-relic sm:text-6xl"
        style={{ ...HIDDEN, textShadow: '0 0 30px rgb(233 185 73 / 0.6)' }}
        dir="ltr"
        aria-hidden="true"
      >
        YEAR 2046
      </p>

      <div
        data-step="flash"
        className="pointer-events-none absolute inset-0 z-30 bg-[radial-gradient(circle,#f4f7ff,#7ff0ff_45%,#8b5cf6)]"
        style={{ opacity: 0 }}
        aria-hidden="true"
      />

      {/* 4–6. Gate, logo, details */}
      <div className="relative z-10 flex flex-col items-center">
        <div className={is3D ? 'flex flex-col items-center' : 'relative flex items-center justify-center'}>
          {is3D ? (
            // Empty on purpose: the 3D Earth and its gate land exactly here.
            <div ref={gateSpot} className="aspect-square w-[min(80vw,44dvh)]" />
          ) : (
            <div data-step="portal" style={HIDDEN}>
              <PortalRing />
            </div>
          )}
          <div data-step="logo" className={is3D ? 'mt-5 flex flex-col items-center' : 'absolute flex flex-col items-center'} style={HIDDEN}>
            <p className="font-tech text-[0.65rem] uppercase tracking-[0.5em] text-relic">YEAR 2046</p>
            <h1 className="mt-3 font-tech text-3xl font-bold tracking-[0.12em] text-glow sm:text-5xl" dir="ltr">
              HUMANITY <span className="text-neon">2046</span>
            </h1>
            <p className="mt-2 font-display text-sm text-ink sm:text-lg">{t('brand.subtitle')}</p>
          </div>
        </div>

        <div data-step="details" className="mt-4 flex flex-col items-center" style={HIDDEN}>
          <p className="max-w-md text-sm leading-relaxed text-ink-dim">{t('brand.slogan')}</p>
          {/* Fixed-height slot: the layout (and the 3D Earth placement) does not move when the button appears. */}
          <div className="mt-6 flex h-14 items-center">
            {finished && (
              <Button to="/lobby" size="lg">
                {t('intro.enter')}
                <ArrowRight size={16} aria-hidden="true" className="rtl:rotate-180" />
              </Button>
            )}
          </div>
          <p className="mt-6 font-tech text-[0.6rem] uppercase tracking-[0.3em] text-ink-dim/70">{t('brand.team')}</p>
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
