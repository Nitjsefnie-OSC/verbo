import { useMemo } from 'react'
import { exerciseIndex } from '../data/course'
import { getCourseForPair } from '../data/courses'
import { getLanguage } from '../data/languages'
import { formatDate } from '../lib/date'
import { pluralKey } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { dueCards } from '../lib/stats'
import { useI18n } from '../lib/useI18n'
import type { Exercise, Lesson } from '../types'

interface ReviewProps {
  onStart: (lesson: Lesson) => void
}

export function Review({ onStart }: ReviewProps) {
  const { state } = useProgress()
  const { lang, t } = useI18n()
  const locale = lang === 'en' ? 'en-US' : 'fr-FR'
  const course = getCourseForPair(state.nativeLang, state.targetLang)
  const index = useMemo(() => exerciseIndex(course), [course])
  const due = dueCards(state)
    .filter((item) => index.has(item.id))
    .sort((a, b) => a.card.due.localeCompare(b.card.due))
  const exercises = due
    .map((item) => index.get(item.id)?.exercise)
    .filter((exercise): exercise is Exercise => exercise !== undefined)
    .slice(0, 12)
  const tracked = Object.keys(state.cards).filter((id) => index.has(id)).length
  const earliest = Object.entries(state.cards)
    .filter(([id]) => index.has(id))
    .map(([, card]) => card.due)
    .sort()[0]
  const extra = due.length - exercises.length

  const reviewLesson: Lesson = {
    id: `review-${course.id}`,
    title: t('review.title'),
    icon: '🔁',
    lang: getLanguage(course.toCode).tts,
    exercises,
  }

  return (
    <main className="page review-page" id="main" tabIndex={-1}>
      <h1>{t('review.title')}</h1>
      <p className="page-lede">{t('review.lede')}</p>

      {exercises.length > 0 ? (
        <section className="review-card">
          <span className="review-emoji" aria-hidden="true">
            🧠
          </span>
          <h2 className="review-count">
            {t(pluralKey(exercises.length, 'review.count.one', 'review.count.many', lang), {
              count: exercises.length,
            })}
          </h2>
          <p>{t('review.mix')}</p>
          <button className="btn btn-primary btn-block" onClick={() => onStart(reviewLesson)}>
            {t('review.start')}
          </button>
          {extra > 0 && (
            <p className="hint">
              {t(pluralKey(extra, 'review.more.one', 'review.more.many', lang), { count: extra })}
            </p>
          )}
        </section>
      ) : (
        <section className="review-card">
          <span className="review-emoji" aria-hidden="true">
            🌱
          </span>
          <h2 className="review-count">{t('review.empty.title')}</h2>
          <p>
            {tracked === 0
              ? t('review.empty.first')
              : earliest
                ? t('review.empty.next', { date: formatDate(earliest, locale) })
                : t('review.empty.continue')}
          </p>
          <button className="btn btn-primary btn-block" onClick={() => onStart(reviewLesson)} disabled>
            {t('review.start')}
          </button>
        </section>
      )}

      <div className="info-grid">
        <article className="info-card">
          <strong>{t('review.info.interval.title')}</strong>
          <p>{t('review.info.interval.desc')}</p>
        </article>
        <article className="info-card">
          <strong>{t('review.info.priority.title')}</strong>
          <p>{t('review.info.priority.desc')}</p>
        </article>
        <article className="info-card">
          <strong>{t('review.info.local.title')}</strong>
          <p>{t('review.info.local.desc')}</p>
        </article>
      </div>
    </main>
  )
}
