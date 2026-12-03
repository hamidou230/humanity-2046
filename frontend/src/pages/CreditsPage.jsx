import { ExternalLink } from 'lucide-react'
import { CREDITS } from '../data/credits'
import { useI18n } from '../i18n/I18nContext'
import { GlassPanel } from '../components/common/GlassPanel'
import { PageHeader } from '../components/common/PageHeader'

function CreditList({ title, items }) {
  return (
    <GlassPanel as="section" className="p-6">
      <h2 className="font-tech text-xs uppercase tracking-[0.3em] text-neon">{title}</h2>
      <ul className="mt-4 divide-y divide-ink/10">
        {items.map((item) => (
          <li key={item.name} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <a href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-display hover:text-neon">
              {item.name}
              <ExternalLink size={12} aria-hidden="true" />
            </a>
            <span className="text-ink-dim" dir="ltr">
              {item.author ? `${item.author} · ` : ''}
              {item.license}
            </span>
          </li>
        ))}
      </ul>
    </GlassPanel>
  )
}

export default function CreditsPage() {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow={t('brand.team')} title={t('pages.creditsTitle')} lead={t('pages.creditsLead')} />
      <div className="mt-12 grid gap-6">
        <CreditList title={t('pages.creditsSources')} items={CREDITS.sources} />
        <CreditList title={t('pages.creditsExhibition')} items={CREDITS.exhibition} />
        <CreditList title={t('pages.creditsFonts')} items={CREDITS.fonts} />
        <CreditList title={t('pages.creditsData')} items={CREDITS.data} />
        <CreditList title={t('pages.creditsLibraries')} items={CREDITS.libraries} />
      </div>
    </div>
  )
}
