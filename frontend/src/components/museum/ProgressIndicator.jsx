import { useProgress } from '../../app/ProgressContext'
import { HALLS } from '../../data/halls'
import { useI18n } from '../../i18n/I18nContext'

/** "Halls explored 2/6" with one light per hall (EF-02 / EF-04). */
export function ProgressIndicator({ className = '' }) {
  const { visitedHalls, totalHalls } = useProgress()
  const { t } = useI18n()
  return (
    <div className={`glass inline-flex items-center gap-3 rounded-full px-4 py-2 ${className}`}>
      <span className="font-tech text-[0.6rem] uppercase tracking-[0.2em] text-ink-dim">
        {t('lobby.progress', { count: visitedHalls.length, total: totalHalls })}
      </span>
      <span className="flex gap-1.5" aria-hidden="true">
        {HALLS.map((hall) => (
          <span
            key={hall.id}
            className="size-2 rounded-full transition-colors"
            style={{ background: visitedHalls.includes(hall.id) ? hall.accent : 'rgb(244 247 255 / 0.15)' }}
          />
        ))}
      </span>
    </div>
  )
}
