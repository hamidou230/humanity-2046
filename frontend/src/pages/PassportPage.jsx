import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Award, CheckCircle2, Lock, RotateCcw, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { findArtifact } from '../data/artifacts'
import { HALLS } from '../data/halls'
import { MEMORIES } from '../data/memoryCrisis'
import { useI18n } from '../i18n/I18nContext'
import { usePassport } from '../hooks/usePassport'
import { itemVariants, listVariants } from '../animations/tokens'
import { Button } from '../components/common/Button'
import { GlassPanel } from '../components/common/GlassPanel'

/** Circular progress of the whole visit. */
function ProgressRing({ percent, label }) {
  const r = 52
  const length = 2 * Math.PI * r
  return (
    <div className="relative size-36 shrink-0" role="img" aria-label={label}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(244 247 255 / 0.1)" strokeWidth="8" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="url(#passport-ring)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={length}
          initial={{ strokeDashoffset: length }}
          animate={{ strokeDashoffset: length * (1 - percent / 100) }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
        <defs>
          <linearGradient id="passport-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2ee6ff" />
            <stop offset="100%" stopColor="#b58cff" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute inset-0 grid place-items-center font-tech text-3xl font-bold text-neon text-glow">{percent}%</span>
    </div>
  )
}

/** A hall stamp: ink-coloured and slightly tilted once the hall is visited. */
function HallStamp({ hall, visited, index }) {
  const { t } = useI18n()
  const Icon = hall.icon
  const tilt = [-8, 5, -3, 7, -6, 4][index % 6]
  return (
    <Link
      to={`/hall/${hall.id}`}
      className="group flex flex-col items-center gap-2 rounded-2xl p-2 text-center transition-transform hover:-translate-y-0.5"
      aria-label={`${t(`halls.${hall.id}.name`)} — ${visited ? t('passport.visited') : t('passport.notVisited')}`}
    >
      <motion.span
        className="relative grid size-20 place-items-center rounded-full border-2"
        style={visited ? { borderColor: hall.accent, color: hall.accent, boxShadow: `0 0 18px ${hall.accent}55, inset 0 0 14px ${hall.accent}33`, rotate: tilt } : { borderColor: 'rgb(244 247 255 / 0.18)', borderStyle: 'dashed', color: 'rgb(244 247 255 / 0.25)' }}
        initial={visited ? { scale: 1.6, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3 + index * 0.08, type: 'spring', stiffness: 260, damping: 16 }}
      >
        <span className="absolute inset-1.5 rounded-full border border-current opacity-40" aria-hidden="true" />
        <Icon size={26} aria-hidden="true" />
        <span className="absolute bottom-2 font-tech text-[0.45rem] tracking-[0.2em]">HALL {hall.number}</span>
      </motion.span>
      <span className={`text-xs ${visited ? 'text-ink' : 'text-ink-dim'}`}>{t(`halls.${hall.id}.name`)}</span>
    </Link>
  )
}

function BadgeCard({ badge }) {
  const { t } = useI18n()
  const Icon = badge.icon
  const key = `passport.badges.${badge.id}`
  return (
    <motion.li variants={itemVariants}>
      <article
        className="glass relative flex h-full gap-4 overflow-hidden rounded-2xl p-4"
        style={badge.done ? { borderColor: `${badge.accent}88`, boxShadow: `0 0 24px ${badge.accent}22` } : undefined}
      >
        <span
          className="grid size-14 shrink-0 place-items-center rounded-2xl border"
          style={badge.done ? { borderColor: badge.accent, background: `${badge.accent}1f`, color: badge.accent, boxShadow: `0 0 16px ${badge.accent}66` } : { borderColor: 'rgb(244 247 255 / 0.15)', color: 'rgb(244 247 255 / 0.3)' }}
        >
          {badge.done ? <Icon size={26} aria-hidden="true" /> : <Lock size={20} aria-hidden="true" />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 className="flex items-center gap-1.5 font-display font-semibold">
            {t(`${key}.name`)}
            {badge.done && <CheckCircle2 size={15} aria-hidden="true" style={{ color: badge.accent }} />}
          </h3>
          <p className="text-xs text-ink-dim">{t(`${key}.hint`, { goal: badge.goal })}</p>
          <div className="mt-auto flex items-center gap-2 pt-1">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
              <motion.span
                className="block h-full rounded-full"
                style={{ background: badge.accent }}
                initial={{ width: 0 }}
                animate={{ width: `${(badge.current / badge.goal) * 100}%` }}
                transition={{ duration: 0.9, delay: 0.3, ease: 'easeOut' }}
              />
            </span>
            <span className="font-tech text-[0.6rem] tracking-[0.1em] text-ink-dim">
              {badge.current}/{badge.goal}
            </span>
          </div>
          {!badge.done && badge.to && (
            <Link to={badge.to} className="inline-flex w-fit items-center gap-1 text-xs text-neon hover:underline">
              {t('passport.earn')}
              <ArrowRight size={12} aria-hidden="true" className="rtl:rotate-180" />
            </Link>
          )}
        </div>
      </article>
    </motion.li>
  )
}

/**
 * Museum Passport (EF-13): halls discovered, badges, memories collected,
 * challenges completed and overall progress. Everything stays on the device
 * (localStorage): no personal data.
 */
export default function PassportPage() {
  const { t } = useI18n()
  const { visit, badges, percent, progress, crisis } = usePassport()
  const [confirmReset, setConfirmReset] = useState(false)
  const earned = badges.filter((badge) => badge.done).length

  return (
    <div className="mx-auto max-w-5xl">
      <header className="text-center">
        <p className="font-tech text-[0.65rem] uppercase tracking-[0.35em] text-neon">HUMANITY 2046</p>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">{t('passport.title')}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-ink-dim">{t('passport.lead')}</p>
      </header>

      {/* Identity page of the passport */}
      <GlassPanel className="holo-grid relative mt-10 overflow-hidden p-6 sm:p-8" style={{ '--accent': '#2ee6ff' }}>
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <ProgressRing percent={percent} label={t('passport.progress', { percent })} />
          <div className="grid flex-1 grid-cols-2 gap-3 text-center sm:grid-cols-4 sm:text-start">
            {[
              [t('passport.stats.halls'), `${visit.visitedHalls.length}/${HALLS.length}`],
              [t('passport.stats.badges'), `${earned}/${badges.length}`],
              [t('passport.stats.memories'), `${visit.savedMemories.length}/${MEMORIES.length}`],
              [t('passport.stats.objects'), String(visit.artifacts.length)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-ink/10 bg-void/40 p-3">
                <p className="font-tech text-xl font-bold text-ink">{value}</p>
                <p className="mt-1 font-tech text-[0.55rem] uppercase tracking-[0.2em] text-ink-dim">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-ink-dim sm:text-start">{t('passport.privacy')}</p>
      </GlassPanel>

      <section className="mt-12">
        <h2 className="font-tech text-xs uppercase tracking-[0.3em] text-neon">{t('passport.stamps')}</h2>
        <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {HALLS.map((hall, index) => (
            <HallStamp key={hall.id} hall={hall} index={index} visited={visit.visitedHalls.includes(hall.id)} />
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-tech text-xs uppercase tracking-[0.3em] text-neon">{t('passport.badgesTitle')}</h2>
        <motion.ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" variants={listVariants} initial="initial" animate="animate">
          {badges.map((badge) => (
            <BadgeCard key={badge.id} badge={badge} />
          ))}
        </motion.ul>
      </section>

      <section className="mt-12">
        <h2 className="font-tech text-xs uppercase tracking-[0.3em] text-neon">{t('passport.memories')}</h2>
        {visit.savedMemories.length === 0 ? (
          <p className="mt-4 text-sm text-ink-dim">
            {t('passport.memoriesNone')}{' '}
            <Link to="/mission" className="text-neon hover:underline">
              {t('nav.memory')}
            </Link>
          </p>
        ) : (
          <ul className="mt-4 flex flex-wrap gap-2">
            {MEMORIES.filter((memory) => visit.savedMemories.includes(memory.id)).map((memory) => (
              <li key={memory.id} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-400/10 px-3 py-1.5 text-sm text-emerald-100">
                <ShieldCheck size={14} aria-hidden="true" className="text-emerald-300" />
                {t(`artifacts.${memory.id}.name`)} <span className="font-tech text-[0.6rem] text-ink-dim">{findArtifact(memory.id).artifact.year}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Certificate (EF-14): unlocked with the six halls */}
      <section className="mt-12">
        <Link
          to="/certificat"
          className={`glass flex items-center gap-4 rounded-2xl p-5 transition-transform hover:-translate-y-0.5 ${visit.visitedHalls.length >= HALLS.length ? '!border-relic/60 shadow-[0_0_30px_rgb(233_185_73/0.18)]' : ''}`}
        >
          <span className={`grid size-12 shrink-0 place-items-center rounded-xl border ${visit.visitedHalls.length >= HALLS.length ? 'border-relic text-relic' : 'border-ink/15 text-ink-dim'}`}>
            {visit.visitedHalls.length >= HALLS.length ? <Award size={24} aria-hidden="true" /> : <Lock size={20} aria-hidden="true" />}
          </span>
          <span className="flex-1">
            <span className="block font-display font-semibold">{t('certificate.title')}</span>
            <span className="block text-sm text-ink-dim">
              {visit.visitedHalls.length >= HALLS.length ? t('certificate.unlocked') : t('certificate.lockedProgress', { count: visit.visitedHalls.length, total: HALLS.length })}
            </span>
          </span>
          <ArrowRight size={16} aria-hidden="true" className="text-ink-dim rtl:rotate-180" />
        </Link>
      </section>

      {/* Start the visit again: asks for confirmation first */}
      <div className="mt-14 flex flex-wrap items-center justify-center gap-3 border-t border-ink/10 pt-8">
        {confirmReset ? (
          <>
            <p className="w-full text-center text-sm text-ink-dim">{t('passport.resetConfirm')}</p>
            <Button
              variant="ghost"
              size="sm"
              className="!border-red-400/50 !text-red-200"
              onClick={() => {
                progress.resetPassport()
                crisis.reset()
                setConfirmReset(false)
              }}
            >
              {t('passport.resetYes')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
              {t('passport.resetNo')}
            </Button>
          </>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={14} aria-hidden="true" />
            {t('passport.reset')}
          </Button>
        )}
      </div>
    </div>
  )
}
