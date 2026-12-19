import type { SessionMode } from '../types'
import { addDays } from './date'
import { HISTORY_LIMIT_DAYS, type DayActivity } from './storage'

export const EMPTY_ACTIVITY: DayActivity = {
  xp: 0,
  lessons: 0,
  reviews: 0,
  correct: 0,
  total: 0,
}

export function activityFor(
  history: Record<string, DayActivity>,
  date: string,
): DayActivity {
  return history[date] ?? EMPTY_ACTIVITY
}

/** Ajoute le résultat d'une session à l'activité du jour. */
export function recordActivity(
  history: Record<string, DayActivity>,
  date: string,
  mode: SessionMode,
  correct: number,
  total: number,
  xp: number,
): Record<string, DayActivity> {
  const previous = activityFor(history, date)
  return pruneHistory(
    {
      ...history,
      [date]: {
        xp: previous.xp + Math.max(0, Math.round(xp)),
        lessons: previous.lessons + (mode === 'lesson' ? 1 : 0),
        reviews: previous.reviews + (mode === 'review' ? 1 : 0),
        correct: previous.correct + Math.max(0, Math.round(correct)),
        total: previous.total + Math.max(0, Math.round(total)),
      },
    },
    date,
  )
}

/** Ne conserve que les `days` derniers jours (aujourd'hui inclus). */
export function pruneHistory(
  history: Record<string, DayActivity>,
  today: string,
  days = HISTORY_LIMIT_DAYS,
): Record<string, DayActivity> {
  const cutoff = addDays(today, -(days - 1))
  return Object.fromEntries(
    Object.entries(history)
      .filter(([date]) => date >= cutoff)
      .sort(([left], [right]) => left.localeCompare(right)),
  )
}

export interface ActivityPoint {
  date: string
  activity: DayActivity
}

/** Série chronologique des `days` derniers jours, jours vides compris. */
export function activitySeries(
  history: Record<string, DayActivity>,
  days: number,
  today: string,
): ActivityPoint[] {
  const count = Math.max(1, Math.floor(days))
  return Array.from({ length: count }, (_, index) => {
    const date = addDays(today, index - (count - 1))
    return { date, activity: activityFor(history, date) }
  })
}
