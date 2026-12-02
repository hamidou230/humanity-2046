import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { itemVariants } from '../../animations/tokens'
import { useI18n } from '../../i18n/I18nContext'

/** One hall in the lobby's direct-access list: light-up, lift, description, "Explore". */
export function HallCard({ hall }) {
  const { t } = useI18n()
  const Icon = hall.icon
  return (
    <motion.li variants={itemVariants}>
      <Link
        to={`/hall/${hall.id}`}
        className="glass group relative flex h-full flex-col gap-4 overflow-hidden rounded-2xl p-6 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1"
        style={{ '--accent': hall.accent }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -end-10 -top-10 size-40 rounded-full opacity-20 blur-3xl transition-opacity duration-500 group-hover:opacity-60"
          style={{ background: hall.accent }}
        />
        <div className="flex items-center justify-between">
          <span className="font-tech text-xs tracking-[0.3em]" style={{ color: hall.accent }}>
            HALL {hall.number}
          </span>
          <Icon aria-hidden="true" size={22} style={{ color: hall.accent }} />
        </div>
        <h2 className="font-display text-xl font-semibold">{t(`halls.${hall.id}.name`)}</h2>
        <p className="text-sm text-ink-dim">{t(`halls.${hall.id}.tagline`)}</p>
        <span className="mt-auto inline-flex items-center gap-2 font-tech text-[0.65rem] uppercase tracking-[0.2em] text-ink-dim transition-colors group-hover:text-[var(--accent)]">
          {t('pages.explore')}
          <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
        </span>
      </Link>
    </motion.li>
  )
}
