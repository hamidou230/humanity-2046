import { Pause, Play } from 'lucide-react'
import { useSettings } from '../../app/SettingsContext'
import { useI18n } from '../../i18n/I18nContext'
import { Button } from '../common/Button'

export function MotionToggle() {
  const { reducedMotion, toggleMotion } = useSettings()
  const { t } = useI18n()
  const label = reducedMotion ? t('nav.fullMotion') : t('nav.reduceMotion')
  return (
    <Button variant="icon" onClick={toggleMotion} aria-label={label} title={label} aria-pressed={reducedMotion}>
      {reducedMotion ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
    </Button>
  )
}
