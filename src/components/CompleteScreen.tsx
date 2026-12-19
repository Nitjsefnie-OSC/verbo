import { useI18n } from '../lib/useI18n'
import type { CompletionSummary, SessionMode } from '../types'

interface CompleteScreenProps {
  summary: CompletionSummary
  title: string
  mode: SessionMode
  onDone: () => void
}

const confettiColors = ['#f59e0b', '#ef4444', '#22c55e', '#3b82f6', '#a855f7']

export function CompleteScreen({ summary, title, mode, onDone }: CompleteScreenProps) {
  const { t } = useI18n()
  return (
    <div className="complete-screen">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, index) => (
          <span
            key={index}
            style={{
              left: `${(index * 17) % 100}%`,
              animationDelay: `${(index % 9) * 0.12}s`,
              background: confettiColors[index % confettiColors.length],
            }}
          />
        ))}
      </div>

      <div className="complete-card">
        <span className="complete-emoji" aria-hidden="true">
          🏆
        </span>
        <p className="complete-kicker">
          {mode === 'review' ? t('complete.reviewDone') : t('complete.lessonDone')}
        </p>
        <h1>{title}</h1>

        <div className="complete-stats">
          <div>
            <span aria-hidden="true">⚡</span>
            <strong>+{summary.xpEarned}</strong>
            <small>{t('complete.xp')}</small>
          </div>
          <div>
            <span aria-hidden="true">🎯</span>
            <strong>{Math.round(summary.accuracy * 100)}%</strong>
            <small>{t('complete.accuracy')}</small>
          </div>
          <div>
            <span aria-hidden="true">🔥</span>
            <strong>{summary.streak}</strong>
            <small>{t('complete.streak')}</small>
          </div>
        </div>

        <p className="complete-detail">
          {t('complete.detail', { correct: summary.correct, total: summary.total })}
        </p>

        {summary.goalReached && <p className="goal-badge">{t('complete.goal')}</p>}

        <button className="btn btn-primary btn-block" onClick={onDone} autoFocus>
          {t('common.continue')}
        </button>
      </div>
    </div>
  )
}
