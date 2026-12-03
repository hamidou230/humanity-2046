import { BadgeCheck, FlaskConical, Lightbulb, Sparkles } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext'

/**
 * Content type label (cahier des charges §9). A fictional item must ALWAYS
 * show this badge so it is never mistaken for a real historical event.
 */
const TYPES = {
  historical: { icon: BadgeCheck, className: 'text-relic border-relic/50 bg-relic/10' },
  verifiable: { icon: FlaskConical, className: 'text-neon border-neon/50 bg-neon/10' },
  fiction: { icon: Sparkles, className: 'text-plasma border-plasma/60 bg-plasma/15' },
  // Contributions of visitors (Future Lab, Hall of Legacy): imagined by them, never by the museum.
  visitor: { icon: Lightbulb, className: 'text-pink-300 border-pink-300/50 bg-pink-300/10' },
}

export function ContentBadge({ type, className = '' }) {
  const { t } = useI18n()
  const config = TYPES[type]
  if (!config) return null
  const Icon = config.icon
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 font-tech text-[0.6rem] uppercase tracking-[0.16em] ${config.className} ${className}`}
    >
      <Icon aria-hidden="true" size={12} />
      {t(`content.${type}`)}
    </span>
  )
}
