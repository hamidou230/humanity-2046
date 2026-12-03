import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, ArrowRight, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react'
import { useMemoryCrisis } from '../app/MemoryCrisisContext'
import { findArtifact } from '../data/artifacts'
import { findHall } from '../data/halls'
import { MEMORIES } from '../data/memoryCrisis'
import { useI18n } from '../i18n/I18nContext'
import { Button } from '../components/common/Button'
import { ContentBadge } from '../components/common/ContentBadge'
import { GlassPanel } from '../components/common/GlassPanel'
import { ChallengeDialog } from '../components/memory/ChallengeDialog'
import { IntegrityBar } from '../components/memory/IntegrityBar'

/**
 * Memory mission (EF-10): the six memories, their integrity, and a way to
 * restore each one — usable without 3D.
 */
export default function MissionPage() {
  const { t } = useI18n()
  const crisis = useMemoryCrisis()
  const [openId, setOpenId] = useState(null)
  const opened = MEMORIES.find((m) => m.id === openId)

  return (
    <div className="mx-auto max-w-5xl">
      <header className="text-center">
        <p className="font-tech text-[0.65rem] uppercase tracking-[0.3em] text-amber-300">{t('memory.slogan')}</p>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">{t('memory.title')}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-ink-dim">{t('memory.lead')}</p>
      </header>

      {!crisis.started ? (
        <GlassPanel className="mx-auto mt-10 max-w-xl p-6 text-center">
          <ShieldAlert size={32} aria-hidden="true" className="mx-auto text-amber-300" />
          <p className="mt-3 text-sm text-ink-dim">{t('memory.notStarted')}</p>
          <Button className="mt-5" onClick={crisis.start}>
            {t('memory.startNow')}
          </Button>
        </GlassPanel>
      ) : (
        <>
          <div className="mx-auto mt-8 max-w-md">
            <p className="text-center font-tech text-xs uppercase tracking-[0.25em] text-neon">{t('memory.progress', { saved: crisis.saved.length, total: crisis.total })}</p>
            <div className="mt-2 flex gap-1.5">
              {MEMORIES.map((m) => (
                <span key={m.id} className={`h-1.5 flex-1 rounded-full ${crisis.isSaved(m.id) ? 'bg-emerald-400 shadow-[0_0_8px_rgb(93_242_176/0.7)]' : 'bg-amber-400/30'}`} />
              ))}
            </div>
          </div>

          <AnimatePresence>
            {crisis.allSaved && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto mt-8 max-w-xl rounded-2xl border border-emerald-400/50 bg-emerald-400/10 p-5 text-center">
                <CheckCircle2 size={30} aria-hidden="true" className="mx-auto text-emerald-300" />
                <p className="mt-2 font-display text-2xl font-semibold">{t('memory.successTitle')}</p>
                <p className="mt-1 text-sm text-ink-dim">{t('memory.successText')}</p>
                <Button variant="ghost" size="sm" className="mt-4" onClick={crisis.reset}>
                  <RotateCcw size={14} aria-hidden="true" />
                  {t('memory.replay')}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MEMORIES.map((memory) => {
              const { artifact } = findArtifact(memory.id)
              const hall = findHall(memory.hallId)
              const saved = crisis.isSaved(memory.id)
              const integrity = crisis.integrity(memory.id)
              return (
                <li key={memory.id}>
                  <article
                    className={`glass flex h-full flex-col gap-3 rounded-2xl p-5 ${saved ? '' : 'memory-glitch'}`}
                    style={saved ? { borderColor: '#5df2b066' } : { '--glitch': (100 - integrity) / 75, borderColor: '#f5b26b55' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-tech text-[0.6rem] uppercase tracking-[0.2em]" style={{ color: hall.accent }}>
                        {t(`halls.${hall.id}.name`)}
                      </span>
                      <ContentBadge type={artifact.type} />
                    </div>
                    <h2 className={`font-display text-lg font-semibold ${saved ? '' : 'memory-glitch-title'}`}>
                      {t(`artifacts.${memory.id}.name`)} <span className="font-tech text-xs text-ink-dim">{artifact.year}</span>
                    </h2>
                    <p className="flex items-center gap-1.5 text-xs" style={{ color: saved ? '#5df2b0' : '#f5b26b' }}>
                      {saved ? <CheckCircle2 size={14} aria-hidden="true" /> : <AlertTriangle size={14} aria-hidden="true" />}
                      {saved ? t('memory.savedLabel') : t('memory.corrupted')} · {t(`memory.challengeTypes.${memory.challenge}`)}
                    </p>
                    <IntegrityBar value={integrity} saved={saved} label={t('memory.integrity', { value: integrity })} />
                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      {!saved && (
                        <button type="button" onClick={() => setOpenId(memory.id)} className="relative z-30 rounded-full bg-amber-300/20 px-4 py-1.5 text-sm text-amber-100 transition hover:bg-amber-300/30">
                          {t('memory.restore')}
                        </button>
                      )}
                      <Button to={`/hall/${hall.id}`} variant="ghost" size="sm" className="relative z-30">
                        {t('memory.goHall')}
                        <ArrowRight size={13} aria-hidden="true" className="rtl:rotate-180" />
                      </Button>
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <AnimatePresence>{opened && <ChallengeDialog key={opened.id} memory={opened} onClose={() => setOpenId(null)} />}</AnimatePresence>
    </div>
  )
}
