import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { CalendarDays, ExternalLink, Lightbulb, Sparkles, TrendingUp, Users, X, Dices } from 'lucide-react'
import { useProgress } from '../../app/ProgressContext'
import { useI18n } from '../../i18n/I18nContext'
import { DURATION, EASE } from '../../animations/tokens'
import { Button } from '../common/Button'
import { ContentBadge } from '../common/ContentBadge'
import { ExhibitArt } from './ExhibitArt'

const contentMotion = { animate: { transition: { staggerChildren: 0.07, delayChildren: 0.2 } } }
const itemMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: DURATION.ui, ease: EASE.portal } },
}

function Field({ icon: Icon, label, accent, highlight = false, children }) {
  return (
    <motion.div
      variants={itemMotion}
      className={`flex gap-3 ${highlight ? 'rounded-xl border p-3' : ''}`}
      style={highlight ? { borderColor: `${accent}55`, background: `${accent}12` } : undefined}
    >
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border" style={{ borderColor: `${accent}40`, background: `${accent}14`, color: accent }}>
        <Icon size={15} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h3 className={`font-tech text-[0.6rem] uppercase tracking-[0.25em] ${highlight ? '' : 'text-ink-dim'}`} style={highlight ? { color: accent } : undefined}>
          {label}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-ink">{children}</p>
      </div>
    </motion.div>
  )
}

/**
 * One story of the temporary exhibition, on the same model as the artifact
 * card (EF-08), with two extra parts: the happy accident and the human
 * adventure behind it (§6.1). Imagined stories carry the "Projection
 * imaginée" badge and a notice, and have no source.
 */
export function ExhibitDialog({ exhibit, onClose }) {
  const { t } = useI18n()
  const key = `exhibition.items.${exhibit.id}`
  const { accent } = exhibit
  // Museum Passport: stories read count for the « Esprit du hasard » badge.
  const { trackExhibit } = useProgress()
  useEffect(() => {
    trackExhibit(exhibit.id)
  }, [exhibit.id, trackExhibit])

  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[60] overflow-y-auto bg-void/80 px-3 py-6 backdrop-blur-md sm:px-6 sm:py-12"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exhibit-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: DURATION.ui }}
      onClick={onClose}
    >
      <motion.article
        className="card-frame mx-auto max-w-4xl rounded-3xl"
        style={{ '--accent': accent, boxShadow: `0 0 80px ${accent}26, 0 30px 80px rgb(0 0 0 / 0.5)` }}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE.portal } }}
        exit={{ opacity: 0, y: 16, transition: { duration: DURATION.ui } }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="card-frame-inner relative grid overflow-hidden md:grid-cols-[0.9fr_1.1fr]">
          <Button variant="icon" onClick={onClose} aria-label={t('exhibition.close')} className="absolute end-3 top-3 z-30 bg-void/60" autoFocus>
            <X size={20} aria-hidden="true" />
          </Button>

          <div className="holo-grid relative grid min-h-56 place-items-center p-6 md:min-h-full" style={{ '--accent': accent }}>
            <ExhibitArt art={exhibit.art} accent={accent} className="w-full max-w-xs" />
            <p className="absolute start-5 top-4 font-tech text-[0.55rem] uppercase tracking-[0.3em]" style={{ color: accent }}>
              {t('exhibition.eyebrow')}
            </p>
          </div>

          <motion.div className="flex flex-col gap-5 p-6 sm:p-8" variants={contentMotion} initial="initial" animate="animate">
            <motion.div variants={itemMotion}>
              <ContentBadge type={exhibit.type} />
              <p className="mt-4 font-tech text-4xl font-bold leading-none tracking-[0.12em]" style={{ color: accent, textShadow: `0 0 24px ${accent}88` }}>
                {exhibit.type === 'verifiable' ? t('exhibition.since', { year: exhibit.year }) : exhibit.year}
              </p>
              <h2 id="exhibit-title" className="mt-3 font-display text-2xl font-semibold sm:text-3xl">
                {t(`${key}.name`)}
              </h2>
            </motion.div>

            {exhibit.type === 'fiction' && (
              <motion.p variants={itemMotion} className="flex gap-2 rounded-xl border border-plasma/50 bg-plasma/10 p-3 text-sm text-ink">
                <Sparkles size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-plasma" />
                {t('exhibition.fictionNotice')}
              </motion.p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field icon={CalendarDays} label={t('exhibition.fields.date')} accent={accent}>
                {t(`${key}.date`)}
              </Field>
              <Field icon={Users} label={t('exhibition.fields.team')} accent={accent}>
                {t(`${key}.team`)}
              </Field>
            </div>
            <Field icon={Dices} label={t('exhibition.fields.accident')} accent={accent} highlight>
              {t(`${key}.accident`)}
            </Field>
            <Field icon={Lightbulb} label={t('exhibition.fields.story')} accent={accent}>
              {t(`${key}.story`)}
            </Field>
            <Field icon={TrendingUp} label={t('exhibition.fields.impact')} accent={accent}>
              {t(`${key}.impact`)}
            </Field>

            {exhibit.source && (
              <motion.p variants={itemMotion} className="border-t border-ink/10 pt-4 text-xs text-ink-dim">
                {t('exhibition.fields.source')} :{' '}
                <a href={exhibit.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-neon underline-offset-2 hover:underline">
                  {exhibit.source.label}
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              </motion.p>
            )}
          </motion.div>
        </div>
      </motion.article>
    </motion.div>,
    document.body,
  )
}
