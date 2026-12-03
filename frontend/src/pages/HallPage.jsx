import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { ArrowLeft, Box } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { useProgress } from '../app/ProgressContext'
import { useSettings } from '../app/SettingsContext'
import { artifactsOf } from '../data/artifacts'
import { findHall } from '../data/halls'
import { useI18n } from '../i18n/I18nContext'
import { Button } from '../components/common/Button'
import { ErrorBoundary } from '../components/common/ErrorBoundary'
import { GlassPanel } from '../components/common/GlassPanel'
import { Loader } from '../components/common/Loader'
import { PageHeader } from '../components/common/PageHeader'
import { ArtifactCard } from '../components/museum/ArtifactCard'
import { ArtifactList } from '../components/museum/ArtifactList'
import NotFoundPage from './NotFoundPage'

// Three.js is only downloaded when a hall is actually visited in 3D.
const HallExperience = lazy(() => import('../components/museum/HallExperience'))

/** 2D hall: header + list of objects with their cards (no WebGL, by choice, or 3D failure). */
function Hall2D({ hall, notice }) {
  const { t } = useI18n()
  const { webglAvailable, setView3D } = useSettings()
  const [openId, setOpenId] = useState(null)
  const artifacts = artifactsOf(hall.id)
  const openArtifact = artifacts.find((a) => a.id === openId)

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow={t('pages.hallLead', { number: hall.number })}
        title={t(`halls.${hall.id}.name`)}
        lead={notice ?? t(`halls.${hall.id}.tagline`)}
        accent={hall.accent}
      />
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button to="/lobby" variant="ghost" size="sm">
          <ArrowLeft size={14} aria-hidden="true" className="rtl:rotate-180" />
          {t('nav.lobby')}
        </Button>
        {webglAvailable && !notice && hall.walkable && (
          <Button variant="ghost" size="sm" onClick={() => setView3D(true)}>
            <Box size={14} aria-hidden="true" />
            {t('lobby.view3d')}
          </Button>
        )}
      </div>

      {artifacts.length > 0 ? (
        <>
          <h2 className="mt-12 font-tech text-xs uppercase tracking-[0.3em] text-ink-dim">{t('artifact.exhibits')}</h2>
          <ArtifactList className="mt-4" artifacts={artifacts} accent={hall.accent} onOpen={setOpenId} />
        </>
      ) : (
        <GlassPanel className="mt-12 p-8 text-center">
          <p className="text-ink-dim">{t('pages.underConstruction')}</p>
        </GlassPanel>
      )}

      {hall.hotspots && (
        <section className="mt-12">
          <h2 className="font-tech text-xs uppercase tracking-[0.3em] text-ink-dim">
            {t('hall.interactive')} — {t(`centerpiece.${hall.id}.title`)}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {hall.hotspots.map((id) => (
              <li key={id}>
                <GlassPanel className="h-full p-4">
                  <h3 className="font-display font-semibold" style={{ color: hall.accent }}>
                    {t(`hotspots.${hall.id}.${id}.title`)}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-dim">{t(`hotspots.${hall.id}.${id}.text`)}</p>
                </GlassPanel>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AnimatePresence>
        {openArtifact && <ArtifactCard key={openArtifact.id} artifact={openArtifact} accent={hall.accent} onClose={() => setOpenId(null)} />}
      </AnimatePresence>
    </div>
  )
}

/** One exhibition hall (EF-05): walkable in 3D when ready, with a complete 2D fallback. */
export default function HallPage() {
  const { hallId } = useParams()
  const { t } = useI18n()
  const { view3D } = useSettings()
  const hall = findHall(hallId)
  const { markHallVisited } = useProgress()

  useEffect(() => {
    if (hall) markHallVisited(hall.id)
  }, [hall, markHallVisited])

  if (!hall) return <NotFoundPage />
  if (!view3D || !hall.walkable) return <Hall2D hall={hall} />

  return (
    <ErrorBoundary fallback={<Hall2D hall={hall} notice={t('hall.fallback3d')} />}>
      <Suspense fallback={<Loader label={t('hall.loading')} />}>
        <HallExperience key={hall.id} hall={hall} />
      </Suspense>
    </ErrorBoundary>
  )
}
