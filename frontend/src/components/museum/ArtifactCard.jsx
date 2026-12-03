import { lazy, Suspense, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { ExternalLink, RotateCcw, Sparkles, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useSettings } from '../../app/SettingsContext'
import { useI18n } from '../../i18n/I18nContext'
import { DURATION, EASE } from '../../animations/tokens'
import { isTouchDevice } from '../../utils/webgl'
import { Button } from '../common/Button'
import { ContentBadge } from '../common/ContentBadge'
import { ErrorBoundary } from '../common/ErrorBoundary'
import { Loader } from '../common/Loader'

const ArtifactViewer = lazy(() => import('./ArtifactViewer'))

function Field({ label, children }) {
  return (
    <div>
      <h3 className="font-tech text-[0.6rem] uppercase tracking-[0.25em] text-ink-dim">{label}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink">{children}</p>
    </div>
  )
}

/**
 * Artifact card (EF-08): name, date, inventor or team, description,
 * problem solved, impact, before / after comparison, source, and the object
 * in 3D (rotate, zoom). Imagined objects carry the "Projection imaginée"
 * badge and an explicit notice, and have no source.
 */
export function ArtifactCard({ artifact, accent, onClose }) {
  const { t } = useI18n()
  const { reducedMotion, webglAvailable } = useSettings()
  const commandsRef = useRef(null)
  const fiction = artifact.type === 'fiction'
  const key = `artifacts.${artifact.id}`

  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Portal: above every layer of the page (top bar, 3D hall, language switcher).
  return createPortal(
    <motion.div
      className="fixed inset-0 z-[60] overflow-y-auto bg-void/75 px-3 py-6 backdrop-blur-md sm:px-6 sm:py-12"
      role="dialog"
      aria-modal="true"
      aria-labelledby="artifact-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: DURATION.ui }}
      onClick={onClose}
    >
      <motion.article
        className="glass relative mx-auto grid max-w-5xl overflow-hidden rounded-3xl md:grid-cols-[1.1fr_1fr]"
        style={{ borderColor: `${accent}66`, boxShadow: `0 0 60px ${accent}22` }}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: DURATION.page, ease: EASE.portal }}
        onClick={(event) => event.stopPropagation()}
      >
        <Button variant="icon" onClick={onClose} aria-label={t('artifact.close')} className="absolute end-3 top-3 z-10 bg-void/60" autoFocus>
          <X size={20} aria-hidden="true" />
        </Button>

        {/* 3D viewer */}
        <div className="relative h-72 bg-[#070a18] sm:h-96 md:h-auto md:min-h-[34rem]">
          {webglAvailable ? (
            <ErrorBoundary fallback={<p className="p-8 text-center text-sm text-ink-dim">{t('artifact.noViewer')}</p>}>
              <Suspense fallback={<Loader />}>
                <ArtifactViewer model={artifact.model} reducedMotion={reducedMotion} mobile={isTouchDevice()} commandsRef={commandsRef} />
              </Suspense>
            </ErrorBoundary>
          ) : (
            <p className="p-8 text-center text-sm text-ink-dim">{t('artifact.noViewer')}</p>
          )}
          {webglAvailable && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 bg-gradient-to-t from-void/80 to-transparent p-3">
              <div className="pointer-events-auto flex gap-1.5">
                <Button variant="icon" className="glass" onClick={() => commandsRef.current?.zoom(1.25)} aria-label={t('artifact.zoomOut')} title={t('artifact.zoomOut')}>
                  <ZoomOut size={16} aria-hidden="true" />
                </Button>
                <Button variant="icon" className="glass" onClick={() => commandsRef.current?.reset()} aria-label={t('artifact.reset')} title={t('artifact.reset')}>
                  <RotateCcw size={16} aria-hidden="true" />
                </Button>
                <Button variant="icon" className="glass" onClick={() => commandsRef.current?.zoom(0.8)} aria-label={t('artifact.zoomIn')} title={t('artifact.zoomIn')}>
                  <ZoomIn size={16} aria-hidden="true" />
                </Button>
              </div>
              <p className="text-[0.7rem] text-ink-dim">{t('artifact.viewerHint')}</p>
            </div>
          )}
        </div>

        {/* Card */}
        <div className="flex flex-col gap-5 p-6 sm:p-8">
          <div>
            <ContentBadge type={artifact.type} />
            <p className="mt-4 font-tech text-xs tracking-[0.3em]" style={{ color: accent }}>
              {artifact.year}
            </p>
            <h2 id="artifact-title" className="mt-1 font-display text-2xl font-semibold sm:text-3xl">
              {t(`${key}.name`)}
            </h2>
          </div>

          {fiction && (
            <p className="flex gap-2 rounded-xl border border-plasma/50 bg-plasma/10 p-3 text-sm text-ink">
              <Sparkles size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-plasma" />
              {t('artifact.fictionNotice')}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('artifact.date')}>{t(`${key}.date`)}</Field>
            <Field label={t('artifact.team')}>{t(`${key}.team`)}</Field>
          </div>
          <Field label={t('artifact.description')}>{t(`${key}.description`)}</Field>
          <Field label={t('artifact.problem')}>{t(`${key}.problem`)}</Field>
          <Field label={t('artifact.impact')}>{t(`${key}.impact`)}</Field>

          <section>
            <h3 className="font-tech text-[0.6rem] uppercase tracking-[0.25em] text-ink-dim">{t('artifact.compare')}</h3>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-ink/10 bg-ink/5 p-3">
                <p className="font-tech text-[0.6rem] uppercase tracking-[0.2em] text-ink-dim">{t('artifact.before')}</p>
                <p className="mt-1 text-sm leading-relaxed">{t(`${key}.before`)}</p>
              </div>
              <div className="rounded-xl border p-3" style={{ borderColor: `${accent}55`, background: `${accent}14` }}>
                <p className="font-tech text-[0.6rem] uppercase tracking-[0.2em]" style={{ color: accent }}>
                  {t('artifact.after')}
                </p>
                <p className="mt-1 text-sm leading-relaxed">{t(`${key}.after`)}</p>
              </div>
            </div>
          </section>

          {artifact.source && (
            <p className="text-xs text-ink-dim">
              {t('artifact.source')} :{' '}
              {[artifact.source, artifact.extraSource].filter(Boolean).map((source, i) => (
                <span key={source.url}>
                  {i > 0 && ' · '}
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-neon underline-offset-2 hover:underline">
                    {source.label}
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </span>
              ))}
            </p>
          )}
        </div>
      </motion.article>
    </motion.div>,
    document.body,
  )
}
