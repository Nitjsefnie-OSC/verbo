import { allLessons, exerciseIndex, isUnlocked, nextLesson } from '../data/course'
import { getCourseForPair } from '../data/courses'
import { pluralKey, type MessageKey } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { dailyXpToday, displayStreak, dueCards } from '../lib/stats'
import { useI18n } from '../lib/useI18n'
import type { Lesson } from '../types'

interface HomeProps {
  onStart: (lesson: Lesson) => void
  onGoReview: () => void
}

function greetingKey(): MessageKey {
  const hour = new Date().getHours()
  if (hour < 12) return 'home.greeting.morning'
  if (hour < 18) return 'home.greeting.afternoon'
  return 'home.greeting.evening'
}

export function Home({ onStart, onGoReview }: HomeProps) {
  const { state } = useProgress()
  const { lang, t } = useI18n()
  const course = getCourseForPair(state.nativeLang, state.targetLang)
  const lessons = allLessons(course)
  const total = lessons.length
  const courseLessonIds = new Set(lessons.map((entry) => entry.lesson.id))
  const done = Object.keys(state.lessons).filter((id) => courseLessonIds.has(id)).length
  const next = nextLesson(course, state.lessons)
  const nextEntry = lessons.find((entry) => entry.lesson.id === next?.id)
  const xp = dailyXpToday(state)
  const goalPercent = state.dailyGoal > 0 ? Math.min(1, xp / state.dailyGoal) : 0
  const index = exerciseIndex(course)
  const due = dueCards(state).filter((item) => index.has(item.id)).length
  const streak = displayStreak(state)

  return (
    <main className="page home" id="main" tabIndex={-1}>
      <section className="hero">
        <span className="hero-bubble hero-bubble-a" aria-hidden="true" />
        <span className="hero-bubble hero-bubble-b" aria-hidden="true" />
        <p className="hero-kicker">
          {t(greetingKey())} 👋 · {course.title}
        </p>
        <h1>{next ? next.title : t('home.done')}</h1>
        <p className="hero-sub">
          {nextEntry
            ? t('home.subtitle', { unit: nextEntry.unit.title, done, total })
            : t('home.lessons', { done, total })}
        </p>
        <div className="hero-progress" aria-hidden="true">
          <div className="hero-progress-fill" style={{ width: `${goalPercent * 100}%` }} />
        </div>
        <div className="hero-meta">
          <span>{t('home.xp', { xp, goal: state.dailyGoal })}</span>
          <span>{t(pluralKey(streak, 'home.streak.one', 'home.streak.many', lang), { count: streak })}</span>
        </div>
        <button
          className="btn btn-light btn-block"
          onClick={() => (next ? onStart(next) : onGoReview())}
        >
          {next ? t('home.continue') : t('home.review')}
        </button>
      </section>

      {due > 0 && (
        <button className="review-banner" onClick={onGoReview}>
          <span className="review-banner-icon" aria-hidden="true">
            🔁
          </span>
          <span className="review-banner-text">
            <strong>{t(pluralKey(due, 'home.due.one', 'home.due.many', lang), { count: due })}</strong>
            <small>{t('home.due.hint')}</small>
          </span>
          <span aria-hidden="true">→</span>
        </button>
      )}

      <section className="path-section" aria-label={t('home.path')}>
        {course.units.map((unit) => {
          const unitDone = unit.lessons.filter((lesson) => state.lessons[lesson.id]).length
          return (
            <div className="unit-block" key={unit.id}>
              <div className="unit-header" style={{ background: unit.color }}>
                <div>
                  <p className="unit-title">{unit.title}</p>
                  <h2>{unit.subtitle}</h2>
                </div>
                <span className="unit-count">
                  {unitDone}/{unit.lessons.length}
                </span>
              </div>

              <div className="path">
                {unit.lessons.map((lesson, index) => {
                  const completed = Boolean(state.lessons[lesson.id])
                  const locked = !isUnlocked(course, lesson.id, state.lessons)
                  const current = !completed && !locked
                  const status = completed ? 'done' : locked ? 'locked' : current ? 'current' : 'open'
                  const labelKey: MessageKey = completed
                    ? 'home.lesson.done'
                    : locked
                      ? 'home.lesson.locked'
                      : 'home.lesson.start'
                  const ariaKey: MessageKey = completed
                    ? 'home.lesson.aria.done'
                    : locked
                      ? 'home.lesson.aria.locked'
                      : 'home.lesson.aria.start'
                  return (
                    <div className={`path-row ${index % 2 === 0 ? 'left' : 'right'}`} key={lesson.id}>
                      <button
                        className={`node node-${status}`}
                        onClick={() => onStart(lesson)}
                        disabled={locked}
                        aria-label={`${lesson.title} — ${t(ariaKey)}`}
                      >
                        <span className="node-icon" aria-hidden="true">
                          {completed ? '✓' : locked ? '🔒' : lesson.icon}
                        </span>
                      </button>
                      <div className="node-meta">
                        <strong>{lesson.title}</strong>
                        <span>{t(labelKey)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </section>
    </main>
  )
}
