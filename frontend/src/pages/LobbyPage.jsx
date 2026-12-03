import { lazy, Suspense } from 'react'
import { Box, Sparkles } from 'lucide-react'
import { useSettings } from '../app/SettingsContext'
import { useI18n } from '../i18n/I18nContext'
import { Button } from '../components/common/Button'
import { ErrorBoundary } from '../components/common/ErrorBoundary'
import { Loader } from '../components/common/Loader'
import { PageHeader } from '../components/common/PageHeader'
import { HallDirectory } from '../components/museum/HallDirectory'
import { ProgressIndicator } from '../components/museum/ProgressIndicator'

const LobbyExperience = lazy(() => import('../components/museum/LobbyExperience'))

/** 2D lobby: used without WebGL, by choice, or if the 3D scene fails. */
function Lobby2D({ notice }) {
  const { t } = useI18n()
  const { webglAvailable, setView3D } = useSettings()
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="2006 — 2046" title={t('pages.lobbyTitle')} lead={notice ?? t('pages.lobbyLead')} />
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <ProgressIndicator />
        {webglAvailable && !notice && (
          <Button variant="ghost" size="sm" onClick={() => setView3D(true)}>
            <Box size={14} aria-hidden="true" />
            {t('lobby.view3d')}
          </Button>
        )}
      </div>
      <HallDirectory className="mt-12" />
      {/* The temporary exhibition, announced in the lobby (§6.1). */}
      <Button to="/exposition" variant="ghost" className="mx-auto mt-8 flex w-fit !border-relic/50 !text-relic">
        <Sparkles size={14} aria-hidden="true" />
        {t('exhibition.sign')} · {t('exhibition.signTitle')}
      </Button>
    </div>
  )
}

/** Museum Lobby (EF-02): walkable 3D hall, with a complete 2D fallback. */
export default function LobbyPage() {
  const { t } = useI18n()
  const { view3D } = useSettings()

  if (!view3D) return <Lobby2D />

  return (
    <ErrorBoundary fallback={<Lobby2D notice={t('lobby.fallback3d')} />}>
      <Suspense fallback={<Loader label={t('lobby.loading')} />}>
        <LobbyExperience />
      </Suspense>
    </ErrorBoundary>
  )
}
