import { speak } from '../../lib/audio'
import { useI18n } from '../../lib/useI18n'

interface SpeakerButtonProps {
  text: string
  enabled?: boolean
  big?: boolean
  lang?: string
  rate?: number
}

export function SpeakerButton({
  text,
  enabled = true,
  big = false,
  lang,
  rate = 0.9,
}: SpeakerButtonProps) {
  const { t } = useI18n()
  return (
    <button
      type="button"
      className={`speaker ${big ? 'speaker-big' : ''}`}
      onClick={() => speak(text, enabled, lang, rate)}
      aria-label={t('exercise.speakerAria')}
      title={t('exercise.speakerTitle')}
    >
      <span aria-hidden="true">🔊</span>
    </button>
  )
}
