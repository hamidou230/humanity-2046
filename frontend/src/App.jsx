import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { MuseumLayout } from './layouts/MuseumLayout'
import IntroPage from './pages/IntroPage'

// Every page after the intro is loaded on demand (lazy loading — §7).
const LobbyPage = lazy(() => import('./pages/LobbyPage'))
const HallPage = lazy(() => import('./pages/HallPage'))
const TimeMachinePage = lazy(() => import('./pages/TimeMachinePage'))
const MissionPage = lazy(() => import('./pages/MissionPage'))
const ExhibitionPage = lazy(() => import('./pages/ExhibitionPage'))
const PassportPage = lazy(() => import('./pages/PassportPage'))
const CertificatePage = lazy(() => import('./pages/CertificatePage'))
const FutureLabPage = lazy(() => import('./pages/FutureLabPage'))
const PlannedModulePage = lazy(() => import('./pages/PlannedModulePage'))
const CreditsPage = lazy(() => import('./pages/CreditsPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<IntroPage />} />
      <Route element={<MuseumLayout />}>
        <Route path="/lobby" element={<LobbyPage />} />
        <Route path="/hall/:hallId" element={<HallPage />} />
        <Route path="/time-machine" element={<TimeMachinePage />} />
        <Route path="/mission" element={<MissionPage />} />
        <Route path="/exposition" element={<ExhibitionPage />} />
        <Route path="/lab" element={<FutureLabPage />} />
        <Route path="/legacy" element={<PlannedModulePage titleKey="nav.legacy" leadKey="pages.legacyLead" />} />
        <Route path="/passport" element={<PassportPage />} />
        <Route path="/certificat" element={<CertificatePage />} />
        <Route path="/credits" element={<CreditsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
