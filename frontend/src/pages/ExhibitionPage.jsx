import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'
import { EXHIBITS } from '../data/exhibition'
import { useI18n } from '../i18n/I18nContext'
import { itemVariants, listVariants } from '../animations/tokens'
import { ContentBadge } from '../components/common/ContentBadge'
import { ExhibitArt } from '../components/exhibition/ExhibitArt'
import { ExhibitDialog } from '../components/exhibition/ExhibitDialog'

/**
 * Temporary exhibition « Inventions nées du hasard » (§6.1): outside the six
 * halls, lighter in tone, reachable from the lobby sign and the menu.
 * Plain DOM page: works without 3D.
 */
export default function ExhibitionPage() {
  const { t } = useI18n()
  // The open story lives in the URL (?story=id), so NOVA can open one directly.
  const [searchParams, setSearchParams] = useSearchParams()
  const opened = EXHIBITS.find((item) => item.id === searchParams.get('story'))
  const setOpenId = (id) => setSearchParams(id ? { story: id } : {}, { replace: true })

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-relic/50 bg-relic/10 px-4 py-1.5 font-tech text-[0.6rem] uppercase tracking-[0.3em] text-relic">
          <Sparkles size={12} aria-hidden="true" />
          {t('exhibition.eyebrow')}
        </p>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{t('exhibition.title')}</h1>
        <p className="mt-5 text-base leading-relaxed text-ink-dim text-pretty sm:text-lg">{t('exhibition.lead')}</p>
        <p className="mt-3 font-tech text-[0.65rem] uppercase tracking-[0.25em] text-ink-dim">{t('exhibition.count', { count: EXHIBITS.length })}</p>
      </header>

      <motion.ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" variants={listVariants} initial="initial" animate="animate">
        {EXHIBITS.map((exhibit) => (
          <motion.li key={exhibit.id} variants={itemVariants}>
            <button
              type="button"
              onClick={() => setOpenId(exhibit.id)}
              className="glass group relative flex h-full w-full flex-col overflow-hidden rounded-2xl text-start transition-[transform,box-shadow] duration-300 hover:-translate-y-1"
              style={{ '--accent': exhibit.accent }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -end-10 -top-10 size-40 rounded-full opacity-20 blur-3xl transition-opacity duration-500 group-hover:opacity-50"
                style={{ background: exhibit.accent }}
              />
              <div className="holo-grid grid h-40 place-items-center border-b border-ink/10">
                <ExhibitArt art={exhibit.art} accent={exhibit.accent} className="h-32 w-auto" />
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-tech font-bold tracking-[0.1em] ${exhibit.type === 'verifiable' ? 'text-xs' : 'text-lg'}`} style={{ color: exhibit.accent }}>
                    {exhibit.type === 'verifiable' ? t('exhibition.since', { year: exhibit.year }) : exhibit.year}
                  </span>
                  <ContentBadge type={exhibit.type} />
                </div>
                <h2 className="font-display text-lg font-semibold">{t(`exhibition.items.${exhibit.id}.name`)}</h2>
                <p className="line-clamp-3 text-sm text-ink-dim">{t(`exhibition.items.${exhibit.id}.accident`)}</p>
                <span className="mt-auto inline-flex items-center gap-2 pt-1 font-tech text-[0.65rem] uppercase tracking-[0.2em] text-ink-dim transition-colors group-hover:text-[var(--accent)]">
                  {t('exhibition.open')}
                  <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </span>
              </div>
            </button>
          </motion.li>
        ))}
      </motion.ul>

      <AnimatePresence>{opened && <ExhibitDialog key={opened.id} exhibit={opened} onClose={() => setOpenId(null)} />}</AnimatePresence>
    </div>
  )
}
