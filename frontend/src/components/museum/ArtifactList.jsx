import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react'
import { useMemoryCrisis } from '../../app/MemoryCrisisContext'
import { findMemory } from '../../data/memoryCrisis'
import { useI18n } from '../../i18n/I18nContext'
import { ContentBadge } from '../common/ContentBadge'

/**
 * The hall's objects as a list of buttons (no need to walk): used in the 3D
 * hall's "List of objects" and as the whole hall in 2D mode.
 */
export function ArtifactList({ artifacts, accent, onOpen, className = '' }) {
  const { t } = useI18n()
  const crisis = useMemoryCrisis()
  return (
    <ul className={`grid gap-3 sm:grid-cols-2 ${className}`}>
      {artifacts.map((artifact) => (
        <li key={artifact.id}>
          <button
            type="button"
            onClick={() => onOpen(artifact.id)}
            className="glass group flex h-full w-full flex-col items-start gap-2 rounded-2xl p-5 text-start transition-[border-color,box-shadow] duration-200 hover:shadow-[0_0_30px_rgb(139_92_246/0.25)]"
            style={{ borderColor: `${accent}44` }}
          >
            <div className="flex w-full items-center justify-between gap-3">
              <ContentBadge type={artifact.type} />
              <span className="font-tech text-xs tracking-[0.2em]" style={{ color: accent }}>
                {artifact.year}
              </span>
            </div>
            <span className="font-display text-lg font-semibold">{t(`artifacts.${artifact.id}.name`)}</span>
            {crisis.isCorrupted(artifact.id) && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-400/10 px-2.5 py-0.5 text-xs text-amber-200">
                <AlertTriangle size={12} aria-hidden="true" />
                {t('memory.corrupted')} · {t('memory.integrity', { value: crisis.integrity(artifact.id) })}
              </span>
            )}
            {findMemory(artifact.id) && crisis.isSaved(artifact.id) && (
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
                <CheckCircle2 size={12} aria-hidden="true" />
                {t('memory.savedLabel')}
              </span>
            )}
            <span className="line-clamp-2 text-sm text-ink-dim">{t(`artifacts.${artifact.id}.description`)}</span>
            <span className="mt-auto inline-flex items-center gap-1.5 pt-1 font-tech text-[0.65rem] uppercase tracking-[0.18em] text-neon">
              {t('artifact.open')}
              <ArrowRight size={12} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
