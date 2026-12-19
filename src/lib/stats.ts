import type { CardState, Lesson } from '../types'
import { addDays, todayKey } from './date'
import type { LessonRecord, ProgressState } from './storage'

export function displayStreak(state: ProgressState): number {
  if (!state.lastActiveDate) return 0
  const today = todayKey()
  return state.lastActiveDate === today || state.lastActiveDate === addDays(today, -1)
    ? state.streak
    : 0
}

export function dailyXpToday(state: ProgressState): number {
  return state.dailyDate === todayKey() ? state.dailyXp : 0
}

export function completedLessonCount(state: ProgressState): number {
  return Object.keys(state.lessons).length
}

export function dueCards(
  state: ProgressState,
): { id: string; card: ProgressState['cards'][string] }[] {
  const today = todayKey()
  return Object.entries(state.cards)
    .filter(([, card]) => card.due <= today)
    .map(([id, card]) => ({ id, card }))
}

export interface CardStats {
  tracked: number
  mastered: number
  lapses: number
  reps: number
}

/** Une carte est considérée maîtrisée à partir d'un intervalle de 7 jours. */
export const MASTERED_INTERVAL_DAYS = 7

export function cardStats(cards: Record<string, CardState>): CardStats {
  const values = Object.values(cards)
  return {
    tracked: values.length,
    mastered: values.filter((card) => card.interval >= MASTERED_INTERVAL_DAYS).length,
    lapses: values.reduce((sum, card) => sum + card.lapses, 0),
    reps: values.reduce((sum, card) => sum + card.reps, 0),
  }
}

export interface ForecastDay {
  date: string
  count: number
}

/**
 * Nombre de cartes à réviser chaque jour sur `days` jours à partir d'aujourd'hui.
 * Les cartes en retard sont regroupées sur le premier jour.
 */
export function reviewForecast(
  cards: Record<string, CardState>,
  days: number,
  today = todayKey(),
): ForecastDay[] {
  const count = Math.max(1, Math.floor(days))
  const forecast: ForecastDay[] = Array.from({ length: count }, (_, index) => ({
    date: addDays(today, index),
    count: 0,
  }))
  const buckets = new Map(forecast.map((day, index) => [day.date, index]))

  for (const card of Object.values(cards)) {
    if (card.due <= today) {
      forecast[0].count += 1
      continue
    }
    const index = buckets.get(card.due)
    if (index !== undefined) forecast[index].count += 1
  }

  return forecast
}

export interface LessonEntry {
  unit: { title: string }
  lesson: Lesson
}

export interface WeakLesson<T extends { lesson: Lesson } = LessonEntry> {
  entry: T
  record: LessonRecord
}

/** Les leçons déjà terminées les moins sûres, triées par meilleure précision. */
export function weakestLessons<T extends { lesson: Lesson }>(
  entries: T[],
  records: Record<string, LessonRecord>,
  limit = 3,
): WeakLesson<T>[] {
  return entries
    .flatMap((entry) => {
      const record = records[entry.lesson.id]
      return record && record.bestAccuracy < 1 ? [{ entry, record }] : []
    })
    .sort(
      (left, right) =>
        left.record.bestAccuracy - right.record.bestAccuracy ||
        right.record.attempts - left.record.attempts,
    )
    .slice(0, Math.max(0, limit))
}
