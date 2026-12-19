import { useEffect, useRef, useState } from 'react'
import { languageName } from '../data/languages'
import { stopSpeaking } from '../lib/audio'
import type { MessageKey } from '../lib/i18n'
import { answerText, isTypedAnswerCorrect, normalize } from '../lib/normalize'
import { useProgress } from '../lib/progress'
import { useI18n } from '../lib/useI18n'
import type {
  CompletionSummary,
  Exercise,
  Lesson,
  SelectedToken,
  SessionMode,
} from '../types'
import { CompleteScreen } from './CompleteScreen'
import { ChoiceView } from './exercises/ChoiceView'
import { ListenView } from './exercises/ListenView'
import { MatchView } from './exercises/MatchView'
import { TypeView } from './exercises/TypeView'
import { WordBankView } from './exercises/WordBankView'

type Phase = 'answering' | 'feedback' | 'done'

type Draft =
  | { kind: 'option'; value: string | null }
  | { kind: 'text'; value: string }
  | { kind: 'tokens'; value: SelectedToken[] }
  | { kind: 'match'; value: null }

interface QueueItem {
  exercise: Exercise
  retry: boolean
}

interface LessonPlayerProps {
  lesson: Lesson
  mode: SessionMode
  onExit: () => void
}

const PRAISE_KEYS: MessageKey[] = [
  'lesson.praise.0',
  'lesson.praise.1',
  'lesson.praise.2',
  'lesson.praise.3',
  'lesson.praise.4',
]

function initialDraft(exercise: Exercise): Draft {
  switch (exercise.type) {
    case 'choice':
    case 'listen':
      return { kind: 'option', value: null }
    case 'type':
      return { kind: 'text', value: '' }
    case 'wordbank':
      return { kind: 'tokens', value: [] }
    case 'match':
      return { kind: 'match', value: null }
  }
}

export function LessonPlayer({ lesson, mode, onExit }: LessonPlayerProps) {
  const { state, finishSession } = useProgress()
  const { lang: uiLang, t } = useI18n()
  const [queue, setQueue] = useState<QueueItem[]>(() =>
    lesson.exercises.map((exercise) => ({ exercise, retry: false })),
  )
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('answering')
  const [draft, setDraft] = useState<Draft>(() => initialDraft(lesson.exercises[0]))
  const [feedbackCorrect, setFeedbackCorrect] = useState(true)
  const [feedbackAnswer, setFeedbackAnswer] = useState('')
  const [summary, setSummary] = useState<CompletionSummary | null>(null)
  const firstTry = useRef(new Map<string, boolean>())

  const current = queue[index]
  const exercise = current.exercise

  function submit(recordCorrect: boolean, displayCorrect = recordCorrect, allowRetry = true) {
    if (phase !== 'answering') return
    if (!current.retry) firstTry.current.set(exercise.id, recordCorrect)

    if (!recordCorrect && allowRetry && !current.retry) {
      setQueue((items) => [...items, { exercise, retry: true }])
    }

    setFeedbackCorrect(displayCorrect)
    setFeedbackAnswer(displayCorrect ? '' : answerText(exercise))
    setPhase('feedback')
  }

  function check() {
    if (phase !== 'answering') return

    if (exercise.type === 'choice' || exercise.type === 'listen') {
      if (draft.kind !== 'option' || draft.value === null) return
      submit(draft.value === exercise.answer)
      return
    }

    if (exercise.type === 'type') {
      if (draft.kind !== 'text' || draft.value.trim() === '') return
      submit(isTypedAnswerCorrect(draft.value, exercise))
      return
    }

    if (exercise.type === 'wordbank') {
      if (draft.kind !== 'tokens' || draft.value.length === 0) return
      const given = draft.value.map((token) => token.text).join(' ')
      submit(normalize(given) === normalize(exercise.answer.join(' ')))
    }
  }

  function advance() {
    if (phase !== 'feedback') return
    stopSpeaking()

    const nextIndex = index + 1
    if (nextIndex >= queue.length) {
      const outcomes = lesson.exercises.map((item) => ({
        exerciseId: item.id,
        firstTryCorrect: firstTry.current.get(item.id) ?? false,
      }))
      setSummary(finishSession(mode, lesson.id, outcomes))
      setPhase('done')
      return
    }

    setIndex(nextIndex)
    setDraft(initialDraft(queue[nextIndex].exercise))
    setPhase('answering')
  }

  function handleExit() {
    const inProgress = phase !== 'done' && (index > 0 || phase === 'feedback')
    if (inProgress && !window.confirm(t('lesson.exitConfirm'))) {
      return
    }
    stopSpeaking()
    onExit()
  }

  const canCheck =
    phase === 'answering' &&
    (exercise.type === 'choice' || exercise.type === 'listen'
      ? draft.kind === 'option' && draft.value !== null
      : exercise.type === 'type'
        ? draft.kind === 'text' && draft.value.trim().length > 0
        : exercise.type === 'wordbank'
          ? draft.kind === 'tokens' && draft.value.length > 0
          : false)

  // Raccourcis clavier (QCM et écoute) : touches 1–4 pour choisir, Entrée pour
  // vérifier. On ignore les événements quand le focus est déjà sur un contrôle
  // interactif pour ne pas doubler l'activation native (Entrée sur un bouton).
  // L'écouteur est réabonné après chaque rendu pour lire l'état le plus récent.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (
        target &&
        (target.isContentEditable ||
          target.closest('input, textarea, select, button, a, [role="button"]'))
      ) {
        return
      }

      if (phase === 'feedback') {
        if (event.key === 'Enter') {
          event.preventDefault()
          advance()
        }
        return
      }

      if (phase !== 'answering' || draft.kind !== 'option') return
      if (exercise.type !== 'choice' && exercise.type !== 'listen') return

      if (/^[1-9]$/.test(event.key)) {
        const option = exercise.options[Number(event.key) - 1]
        if (option !== undefined) {
          event.preventDefault()
          setDraft({ kind: 'option', value: option })
        }
        return
      }

      if (event.key === 'Enter' && canCheck) {
        event.preventDefault()
        check()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (phase === 'done' && summary) {
    return (
      <CompleteScreen
        summary={summary}
        title={mode === 'review' ? t('review.title') : lesson.title}
        mode={mode}
        onDone={onExit}
      />
    )
  }

  let body
  switch (exercise.type) {
    case 'choice':
      body = (
        <ChoiceView
          exercise={exercise}
          value={draft.kind === 'option' ? draft.value : null}
          onChange={(value) => setDraft({ kind: 'option', value })}
          soundEnabled={state.sound}
          speechRate={state.speechRate}
          lang={lesson.lang}
        />
      )
      break
    case 'listen':
      body = (
        <ListenView
          exercise={exercise}
          value={draft.kind === 'option' ? draft.value : null}
          onChange={(value) => setDraft({ kind: 'option', value })}
          soundEnabled={state.sound}
          speechRate={state.speechRate}
          lang={lesson.lang}
        />
      )
      break
    case 'type':
      body = (
        <TypeView
          exercise={exercise}
          value={draft.kind === 'text' ? draft.value : ''}
          onChange={(value) => setDraft({ kind: 'text', value })}
          onSubmit={check}
          targetName={languageName(state.targetLang, uiLang)}
        />
      )
      break
    case 'wordbank':
      body = (
        <WordBankView
          exercise={exercise}
          value={draft.kind === 'tokens' ? draft.value : []}
          onChange={(tokens) => setDraft({ kind: 'tokens', value: tokens })}
        />
      )
      break
    case 'match':
      body = (
        <MatchView
          exercise={exercise}
          onComplete={(firstTryCorrect) => submit(firstTryCorrect, true, false)}
        />
      )
      break
  }

  const progress = ((index + (phase === 'feedback' ? 1 : 0)) / queue.length) * 100

  return (
    <div className="player">
      <header className="player-header">
        <button className="icon-btn" onClick={handleExit} aria-label={t('lesson.exit')}>
          ✕
        </button>
        <div
          className="lesson-progress"
          role="progressbar"
          aria-label={t('lesson.progress')}
          aria-valuemin={0}
          aria-valuemax={queue.length}
          aria-valuenow={index + 1}
        >
          <div className="lesson-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <span className="lesson-counter">
          {Math.min(index + 1, queue.length)}/{queue.length}
        </span>
      </header>

      <main className="player-main" id="main" tabIndex={-1}>
        <div className="exercise-card" key={`${index}-${exercise.id}`}>
          {body}
        </div>
      </main>

      {phase === 'feedback' ? (
        <div
          className={`feedback ${feedbackCorrect ? 'good' : 'bad'}`}
          role="status"
          aria-live="polite"
        >
          <div className="feedback-inner">
            <div className="feedback-icon" aria-hidden="true">
              {feedbackCorrect ? '✓' : '✕'}
            </div>
            <div className="feedback-copy">
              <strong>
                {feedbackCorrect
                  ? t(PRAISE_KEYS[index % PRAISE_KEYS.length])
                  : t('lesson.almost')}
              </strong>
              {!feedbackCorrect && (
                <span>
                  {t('lesson.correctAnswer')} <b>{feedbackAnswer}</b>
                </span>
              )}
            </div>
            <button className="btn btn-feedback" onClick={advance} autoFocus>
              {t('common.continue')}
            </button>
          </div>
        </div>
      ) : (
        <footer className="player-footer">
          {exercise.type === 'match' ? (
            <p className="hint">{t('lesson.matchHint')}</p>
          ) : (
            <>
              <button className="btn btn-primary btn-block" disabled={!canCheck} onClick={check}>
                {t('common.check')}
              </button>
              {(exercise.type === 'choice' || exercise.type === 'listen') && (
                <p className="hint keyboard-hint">{t('lesson.keyboardHint')}</p>
              )}
            </>
          )}
        </footer>
      )}
    </div>
  )
}
