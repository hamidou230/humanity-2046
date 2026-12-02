import { ArrowLeft } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'
import { Button } from '../components/common/Button'
import { PageHeader } from '../components/common/PageHeader'

/**
 * Honest placeholder for a module scheduled in a later phase
 * (Time Machine, Future Lab, Hall of Legacy, Passport). Says when it arrives
 * and offers a working way back — no fake functionality.
 */
export default function PlannedModulePage({ titleKey, leadKey }) {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-3xl text-center">
      <PageHeader eyebrow="HUMANITY 2046" title={t(titleKey)} lead={t(leadKey)} />
      <Button to="/lobby" variant="ghost" className="mt-10">
        <ArrowLeft size={14} aria-hidden="true" className="rtl:rotate-180" />
        {t('nav.lobby')}
      </Button>
    </div>
  )
}
