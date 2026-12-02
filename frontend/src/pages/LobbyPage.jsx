import { motion } from 'framer-motion'
import { HALLS } from '../data/halls'
import { listVariants } from '../animations/tokens'
import { useI18n } from '../i18n/I18nContext'
import { PageHeader } from '../components/common/PageHeader'
import { HallCard } from '../components/museum/HallCard'

/** Museum Lobby (EF-02). Phase 2: direct-access list; phase 3 adds the walkable 3D hall above it. */
export default function LobbyPage() {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="2006 — 2046" title={t('pages.lobbyTitle')} lead={t('pages.lobbyLead')} />
      <motion.ul
        className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        variants={listVariants}
        initial="initial"
        animate="animate"
      >
        {HALLS.map((hall) => (
          <HallCard key={hall.id} hall={hall} />
        ))}
      </motion.ul>
    </div>
  )
}
