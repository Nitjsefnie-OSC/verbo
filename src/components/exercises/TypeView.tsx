import { useI18n } from '../../lib/useI18n'
import type { TypeExercise } from '../../types'

interface TypeViewProps {
  exercise: TypeExercise
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  targetName: string
}

export function TypeView({ exercise, value, onChange, onSubmit, targetName }: TypeViewProps) {
  const { t } = useI18n()
  const placeholder = t('exercise.typePlaceholder', { language: targetName })
  return (
    <div className="exercise">
      <p className="instruction">{exercise.instruction}</p>
      <h2 className="question">{exercise.question}</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <input
          type="text"
          className="text-input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          aria-label={placeholder}
        />
        <button type="submit" className="sr-only" tabIndex={-1} aria-hidden="true">
          {t('common.check')}
        </button>
      </form>
      <p className="typing-hint">{t('exercise.typingHint')}</p>
    </div>
  )
}
