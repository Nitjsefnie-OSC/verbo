import { languagePairLabel } from '../data/languages'
import { useProgress } from '../lib/progress'
import { dailyXpToday, displayStreak } from '../lib/stats'
import { useI18n } from '../lib/useI18n'

export function TopBar() {
  const { state } = useProgress()
  const { t } = useI18n()
  const xp = dailyXpToday(state)
  const streak = displayStreak(state)
  const percent = state.dailyGoal > 0 ? Math.min(1, xp / state.dailyGoal) : 0
  const radius = 17
  const circumference = 2 * Math.PI * radius
  const pairLabel = languagePairLabel(state.nativeLang, state.targetLang, state.uiLang)

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          V
        </span>
        <span className="brand-name">verbo</span>
      </div>
      <div className="topbar-stats">
        <div className="stat-pill lang-pill" title={pairLabel}>
          <span aria-hidden="true">{state.nativeLang.toUpperCase()}</span>
          <span aria-hidden="true">→</span>
          <span aria-hidden="true">{state.targetLang.toUpperCase()}</span>
          <span className="sr-only">{pairLabel}</span>
        </div>
        <div className="stat-pill" title={t('topbar.streak.title')}>
          <span className="stat-icon" aria-hidden="true">
            🔥
          </span>
          <strong>{streak}</strong>
          <span className="sr-only">{t('topbar.streak.sr')}</span>
        </div>
        <div className="goal" title={t('topbar.goal.title', { xp, goal: state.dailyGoal })}>
          <svg viewBox="0 0 44 44" className="goal-ring" aria-hidden="true">
            <circle cx="22" cy="22" r={radius} className="goal-track" />
            <circle
              cx="22"
              cy="22"
              r={radius}
              className="goal-value"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - percent)}
            />
          </svg>
          <span className="goal-bolt" aria-hidden="true">
            ⚡
          </span>
          <span className="goal-text">
            {xp}/{state.dailyGoal}
          </span>
        </div>
      </div>
    </header>
  )
}
