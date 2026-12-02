import { useI18n } from '../i18n/I18nContext'
import { Button } from '../components/common/Button'
import { PageHeader } from '../components/common/PageHeader'

export default function NotFoundPage() {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-2xl text-center">
      <PageHeader eyebrow="ERROR 404" title={t('pages.notFoundTitle')} lead={t('pages.notFoundLead')} />
      <Button to="/lobby" className="mt-10">
        {t('nav.lobby')}
      </Button>
    </div>
  )
}
