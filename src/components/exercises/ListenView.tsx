import { useI18n } from '../../lib/useI18n'
import type { ListenExercise } from '../../types'
import { Options } from './Options'
import { SpeakerButton } from './SpeakerButton'

interface ListenViewProps {
  exercise: ListenExercise
  value: string | null
  onChange: (value: string) => void
  soundEnabled: boolean
  speechRate?: number
  lang?: string
}

export function ListenView({
  exercise,
  value,
  onChange,
  soundEnabled,
  speechRate = 0.9,
  lang,
}: ListenViewProps) {
  const { t } = useI18n()
  return (
    <div className="exercise">
      <p className="instruction">{exercise.instruction}</p>
      <div className="listen-box">
        <SpeakerButton
          text={exercise.text}
          enabled={soundEnabled}
          big
          lang={lang}
          rate={speechRate}
        />
        <span className="listen-hint">{t('exercise.listenHint')}</span>
      </div>
      <Options options={exercise.options} value={value} onChange={onChange} />
    </div>
  )
}
