import { useBackendStatus } from '../../hooks/useBackendStatus'
import { useI18n } from '../../i18n/I18nContext'

const DOT = { checking: 'bg-ink-dim animate-pulse', online: 'bg-emerald-400', offline: 'bg-rose-400' }

/** Shows whether the contributions server answers /api/health. */
export function BackendStatus() {
  const status = useBackendStatus()
  const { t } = useI18n()
  return (
    <p className="flex items-center gap-2 text-xs text-ink-dim" aria-live="polite">
      <span aria-hidden="true" className={`size-2 rounded-full ${DOT[status]}`} />
      {t('status.server')} : {t(`status.${status}`)}
    </p>
  )
}
