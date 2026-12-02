import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { useProgress } from '../app/ProgressContext'
import { findHall } from '../data/halls'
import { useI18n } from '../i18n/I18nContext'
import { Button } from '../components/common/Button'
import { GlassPanel } from '../components/common/GlassPanel'
import { PageHeader } from '../components/common/PageHeader'
import NotFoundPage from './NotFoundPage'

/** One exhibition hall (EF-05). Phase 3 replaces the panel with the walkable 3D scene. */
export default function HallPage() {
  const { hallId } = useParams()
  const { t } = useI18n()
  const hall = findHall(hallId)
  const { markHallVisited } = useProgress()

  useEffect(() => {
    if (hall) markHallVisited(hall.id)
  }, [hall, markHallVisited])

  if (!hall) return <NotFoundPage />

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow={t('pages.hallLead', { number: hall.number })}
        title={t(`halls.${hall.id}.name`)}
        lead={t(`halls.${hall.id}.tagline`)}
        accent={hall.accent}
      />
      <GlassPanel className="mt-12 p-8 text-center">
        <p className="text-ink-dim">{t('pages.underConstruction')}</p>
        <Button to="/lobby" variant="ghost" className="mt-6">
          <ArrowLeft size={14} aria-hidden="true" className="rtl:rotate-180" />
          {t('nav.lobby')}
        </Button>
      </GlassPanel>
    </div>
  )
}
