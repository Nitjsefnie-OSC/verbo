import { useRef, useState, type ChangeEvent } from 'react'
import { allLessons, exerciseIndex } from '../data/course'
import { getCourseForPair } from '../data/courses'
import { languagePairLabel } from '../data/languages'
import { achievementDescription, achievementText, getAchievements } from '../lib/achievements'
import { formatDate, todayKey, weekdayShort } from '../lib/date'
import { activitySeries } from '../lib/history'
import { pluralKey, type MessageKey } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { cardStats, displayStreak, dueCards, reviewForecast, weakestLessons } from '../lib/stats'
import { parseImportedState } from '../lib/storage'
import { useI18n } from '../lib/useI18n'
import type { Lesson, ThemePreference, UiLanguage } from '../types'
import { LanguageSetup } from './LanguageSetup'

interface ProfileProps {
  onStart: (lesson: Lesson) => void
}

const GOALS = [10, 20, 30, 50]

const SPEECH_RATES: { value: number; key: MessageKey }[] = [
  { value: 0.7, key: 'profile.speech.slow' },
  { value: 0.9, key: 'profile.speech.normal' },
  { value: 1.1, key: 'profile.speech.fast' },
]

const THEMES: { value: ThemePreference; key: MessageKey }[] = [
  { value: 'system', key: 'profile.theme.system' },
  { value: 'light', key: 'profile.theme.light' },
  { value: 'dark', key: 'profile.theme.dark' },
]

const UI_LANGS: { value: UiLanguage; label: string }[] = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
]

const MAX_IMPORT_BYTES = 5 * 1024 * 1024

export function Profile({ onStart }: ProfileProps) {
  const {
    state,
    storageError,
    importProgress,
    setDailyGoal,
    setSound,
    setSpeechRate,
    setTheme,
    setUiLang,
    reset,
  } = useProgress()
  const { lang, t } = useI18n()
  const locale = lang === 'en' ? 'en-US' : 'fr-FR'
  const fileInput = useRef<HTMLInputElement>(null)
  const [importMessage, setImportMessage] = useState<{
    kind: 'ok' | 'error'
    text: string
  } | null>(null)

  const course = getCourseForPair(state.nativeLang, state.targetLang)
  const lessons = allLessons(course)
  const total = lessons.length
  const done = lessons.filter(({ lesson }) => Boolean(state.lessons[lesson.id])).length
  const records = lessons.flatMap(({ lesson }) => {
    const record = state.lessons[lesson.id]
    return record ? [record] : []
  })
  const average =
    records.length > 0
      ? records.reduce((sum, record) => sum + record.bestAccuracy, 0) / records.length
      : 0
  const index = exerciseIndex(course)
  const due = dueCards(state).filter((item) => index.has(item.id)).length

  const today = todayKey()
  const series = activitySeries(state.history, 14, today)
  const maxXp = Math.max(1, ...series.map(({ activity }) => activity.xp))
  const forecast = reviewForecast(state.cards, 7, today)
  const forecastTotal = forecast.reduce((sum, day) => sum + day.count, 0)
  const cards = cardStats(state.cards)
  const weak = weakestLessons(lessons, state.lessons, 3)
  const achievements = getAchievements(state, today)
  const earnedCount = achievements.filter((achievement) => achievement.earned).length
  const bestStreak = Math.max(state.streak, state.bestStreak)
  const dueText =
    due > 0
      ? t(pluralKey(due, 'profile.data.due.one', 'profile.data.due.many', lang), { count: due })
      : t('profile.data.none')

  function exportProgress() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `verbo-progression-${today}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (file.size > MAX_IMPORT_BYTES) {
      setImportMessage({ kind: 'error', text: t('profile.data.import.too-large') })
      return
    }

    try {
      const raw = await file.text()
      const result = parseImportedState(raw)
      if (!result.ok) {
        const key = `profile.data.import.${result.error}` as MessageKey
        setImportMessage({ kind: 'error', text: t(key) })
        return
      }
      if (!window.confirm(t('profile.data.importConfirm'))) {
        setImportMessage(null)
        return
      }
      importProgress(raw)
      setImportMessage({ kind: 'ok', text: t('profile.data.import.ok') })
    } catch {
      setImportMessage({ kind: 'error', text: t('profile.data.import.read-error') })
    }
  }

  function handleReset() {
    if (window.confirm(t('profile.data.resetConfirm'))) {
      reset()
    }
  }

  return (
    <main className="page profile-page" id="main" tabIndex={-1}>
      <div className="profile-head">
        <span className="avatar" aria-hidden="true">
          🦜
        </span>
        <div>
          <h1>{t('profile.title')}</h1>
          <p>
            {t(state.xp > 0 ? 'profile.learner.passionate' : 'profile.learner.beginner')} ·{' '}
            {languagePairLabel(state.nativeLang, state.targetLang, lang)}
          </p>
        </div>
      </div>

      {storageError && (
        <p className="storage-warning" role="alert">
          🔐 {storageError}
        </p>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <span>{t('profile.stats.xp')}</span>
          <strong>{state.xp}</strong>
        </div>
        <div className="stat-card">
          <span>{t('profile.stats.streak')}</span>
          <strong>🔥 {displayStreak(state)}</strong>
        </div>
        <div className="stat-card">
          <span>{t('profile.stats.lessons')}</span>
          <strong>
            {done}/{total}
          </strong>
        </div>
        <div className="stat-card">
          <span>{t('profile.stats.accuracy')}</span>
          <strong>{Math.round(average * 100)}%</strong>
        </div>
      </div>

      <section className="settings-card" aria-labelledby="achievements-title">
        <div className="section-head">
          <h2 id="achievements-title">{t('profile.achievements.title')}</h2>
          <span className="section-meta">
            {t('profile.achievements.progress', {
              earned: earnedCount,
              total: achievements.length,
            })}
          </span>
        </div>
        <ul className="achievement-grid">
          {achievements.map((achievement) => {
            const percent =
              achievement.target > 0
                ? Math.min(100, (achievement.current / achievement.target) * 100)
                : 0
            return (
              <li
                key={achievement.id}
                className={`achievement ${achievement.earned ? 'earned' : ''}`}
              >
                <span className="achievement-icon" aria-hidden="true">
                  {achievement.icon}
                </span>
                <div className="achievement-body">
                  <strong>
                    {achievementText(achievement, lang)}
                    {achievement.earned && (
                      <span className="achievement-check" aria-hidden="true">
                        {' '}
                        ✓
                      </span>
                    )}
                  </strong>
                  <p>{achievementDescription(achievement, lang)}</p>
                  <div className="achievement-progress" aria-hidden="true">
                    <span style={{ width: `${percent}%` }} />
                  </div>
                  <span className="sr-only">
                    {achievement.current}/{achievement.target}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="settings-card stats-detail" aria-labelledby="stats-title">
        <h2 id="stats-title">{t('profile.stats.title')}</h2>

        <div className="mini-stats">
          <div>
            <span>{t('profile.stats.tracked')}</span>
            <strong>{cards.tracked}</strong>
          </div>
          <div>
            <span>{t('profile.stats.mastered')}</span>
            <strong>{cards.mastered}</strong>
          </div>
          <div>
            <span>{t('profile.stats.lapses')}</span>
            <strong>{cards.lapses}</strong>
          </div>
          <div>
            <span>{t('profile.stats.bestStreak')}</span>
            <strong>{bestStreak}</strong>
          </div>
        </div>

        <h3>{t('profile.chart.title')}</h3>
        <ol className="activity-chart" aria-label={t('profile.chart.aria')}>
          {series.map(({ date, activity }) => {
            const height = activity.xp > 0 ? Math.max(8, (activity.xp / maxXp) * 100) : 3
            const dayLabel = t('profile.chart.day', {
              date: formatDate(date, locale),
              xp: activity.xp,
            })
            return (
              <li
                key={date}
                className={`activity-day ${activity.xp > 0 ? 'active' : ''}`}
                title={dayLabel}
              >
                <span className="activity-xp" aria-hidden="true">
                  {activity.xp > 0 ? activity.xp : ''}
                </span>
                <span className="activity-bar-wrap" aria-hidden="true">
                  <span className="activity-bar" style={{ height: `${height}%` }} />
                </span>
                <span className="activity-label" aria-hidden="true">
                  {weekdayShort(date, locale)}
                </span>
                <span className="sr-only">{dayLabel}</span>
              </li>
            )
          })}
        </ol>

        <h3>{t('profile.forecast.title')}</h3>
        {forecastTotal > 0 ? (
          <div className="forecast-row">
            {forecast.map(({ date, count }, position) => (
              <div
                className="forecast-day"
                key={date}
                title={t('profile.forecast.day', {
                  date: formatDate(date, locale),
                  count,
                })}
              >
                <strong>{count}</strong>
                <span>{position === 0 ? t('profile.forecast.today') : weekdayShort(date, locale)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="hint stats-hint">{t('profile.forecast.none')}</p>
        )}

        <h3>{t('profile.weak.title')}</h3>
        {weak.length > 0 ? (
          <ul className="weak-list">
            {weak.map(({ entry, record }) => (
              <li key={entry.lesson.id}>
                <div>
                  <strong>{entry.lesson.title}</strong>
                  <span>
                    {t('profile.weak.accuracy', {
                      accuracy: Math.round(record.bestAccuracy * 100),
                    })}
                  </span>
                </div>
                <button className="chip" onClick={() => onStart(entry.lesson)}>
                  {t('profile.weak.replay')}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="hint stats-hint">{t('profile.weak.none')}</p>
        )}
      </section>

      <section className="settings-card">
        <h2>{t('profile.goal.title')}</h2>
        <div className="goal-chips">
          {GOALS.map((goal) => (
            <button
              key={goal}
              className={`chip ${state.dailyGoal === goal ? 'active' : ''}`}
              onClick={() => setDailyGoal(goal)}
              aria-pressed={state.dailyGoal === goal}
            >
              {goal} XP
            </button>
          ))}
        </div>
      </section>

      <section className="settings-card">
        <div className="switch-row">
          <div>
            <h2>{t('profile.sound.title')}</h2>
            <p>{t('profile.sound.desc')}</p>
          </div>
          <button
            className={`switch ${state.sound ? 'on' : ''}`}
            role="switch"
            aria-checked={state.sound}
            aria-label={t('profile.sound.title')}
            onClick={() => setSound(!state.sound)}
          />
        </div>
        <div className="subsection">
          <h3>{t('profile.speech.title')}</h3>
          <div className="goal-chips">
            {SPEECH_RATES.map((option) => {
              const active = Math.abs(state.speechRate - option.value) < 0.01
              return (
                <button
                  key={option.value}
                  className={`chip ${active ? 'active' : ''}`}
                  onClick={() => setSpeechRate(option.value)}
                  aria-pressed={active}
                >
                  {t(option.key)}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <section className="settings-card">
        <h2>{t('profile.theme.title')}</h2>
        <div className="goal-chips">
          {THEMES.map((option) => (
            <button
              key={option.value}
              className={`chip ${state.theme === option.value ? 'active' : ''}`}
              onClick={() => setTheme(option.value)}
              aria-pressed={state.theme === option.value}
            >
              {t(option.key)}
            </button>
          ))}
        </div>
      </section>

      <section className="settings-card">
        <h2>{t('profile.ui.title')}</h2>
        <div className="goal-chips">
          {UI_LANGS.map((option) => (
            <button
              key={option.value}
              className={`chip ${state.uiLang === option.value ? 'active' : ''}`}
              onClick={() => setUiLang(option.value)}
              aria-pressed={state.uiLang === option.value}
              lang={option.value}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <section className="settings-card">
        <h2>{t('profile.languages.title')}</h2>
        <LanguageSetup compact />
      </section>

      <section className="settings-card">
        <h2>{t('profile.data.title')}</h2>
        <div className="data-actions">
          <button className="ghost-btn" onClick={exportProgress}>
            {t('profile.data.export')}
          </button>
          <button className="ghost-btn" onClick={() => fileInput.current?.click()}>
            {t('profile.data.import')}
          </button>
          <button className="danger-btn" onClick={handleReset}>
            {t('profile.data.reset')}
          </button>
          <input
            ref={fileInput}
            className="sr-only"
            type="file"
            accept="application/json,.json"
            onChange={handleImport}
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>
        {importMessage && (
          <p
            className={`import-message ${importMessage.kind}`}
            role={importMessage.kind === 'error' ? 'alert' : 'status'}
          >
            {importMessage.text}
          </p>
        )}
        <p className="about" style={{ marginTop: 12 }}>
          {dueText} {t('profile.data.local')}
        </p>
      </section>

      <section className="settings-card">
        <h2>{t('profile.about.title')}</h2>
        <div className="about">
          <p>
            <strong>{t('profile.about.version', { version: __APP_VERSION__ })}</strong>
          </p>
          <p>{t('profile.about.origin')}</p>
          <p>{t('profile.about.stack')}</p>
        </div>
      </section>
    </main>
  )
}
