import { describe, expect, it } from 'vitest'
import type { CardState, Lesson } from '../types'
import { addDays } from './date'
import { cardStats, reviewForecast, weakestLessons } from './stats'
import { createDefaultState } from './storage'

const TODAY = '2026-11-08'

function card(overrides: Partial<CardState> = {}): CardState {
  return { ease: 2.5, interval: 1, reps: 1, lapses: 0, due: TODAY, ...overrides }
}

function lesson(id: string): Lesson {
  return { id, title: id, icon: '📘', exercises: [] }
}

describe('cardStats', () => {
  it('compte les cartes suivies, maîtrisées, les oublis et les répétitions', () => {
    const stats = cardStats({
      a: card({ interval: 1, lapses: 0, reps: 1 }),
      b: card({ interval: 7, lapses: 1, reps: 2 }),
      c: card({ interval: 14, lapses: 2, reps: 3 }),
      d: card({ interval: 3, lapses: 0, reps: 4 }),
    })
    expect(stats).toEqual({ tracked: 4, mastered: 2, lapses: 3, reps: 10 })
  })
})

describe('reviewForecast', () => {
  it('regroupe les retards sur aujourd’hui et projette les jours suivants', () => {
    const cards = {
      overdue: card({ due: addDays(TODAY, -3) }),
      today: card({ due: TODAY }),
      tomorrow: card({ due: addDays(TODAY, 1) }),
      inThreeDays: card({ due: addDays(TODAY, 3) }),
      farAway: card({ due: addDays(TODAY, 10) }),
    }
    const forecast = reviewForecast(cards, 7, TODAY)
    expect(forecast).toHaveLength(7)
    expect(forecast.map((day) => day.count)).toEqual([2, 1, 0, 1, 0, 0, 0])
    expect(forecast[0].date).toBe(TODAY)
    expect(forecast[6].date).toBe(addDays(TODAY, 6))
  })

  it('retourne une semaine vide sans cartes', () => {
    expect(reviewForecast({}, 7, TODAY).every((day) => day.count === 0)).toBe(true)
  })
})

describe('weakestLessons', () => {
  it('trie par précision puis par nombre de tentatives et exclut les leçons parfaites', () => {
    const entries = [
      { unit: { title: 'U1' }, lesson: lesson('a') },
      { unit: { title: 'U1' }, lesson: lesson('b') },
      { unit: { title: 'U1' }, lesson: lesson('c') },
      { unit: { title: 'U1' }, lesson: lesson('d') },
    ]
    const records = {
      a: { accuracy: 0.5, bestAccuracy: 0.5, attempts: 1, completedAt: '' },
      b: { accuracy: 0.5, bestAccuracy: 0.5, attempts: 3, completedAt: '' },
      c: { accuracy: 1, bestAccuracy: 1, attempts: 1, completedAt: '' },
      d: { accuracy: 0.8, bestAccuracy: 0.8, attempts: 2, completedAt: '' },
    }
    const weak = weakestLessons(entries, records, 2)
    expect(weak.map((item) => item.entry.lesson.id)).toEqual(['b', 'a'])
    expect(weakestLessons(entries, records, 5).map((item) => item.entry.lesson.id)).toEqual([
      'b',
      'a',
      'd',
    ])
  })
})

describe('état par défaut', () => {
  it('n’a ni carte suivie ni historique', () => {
    const state = createDefaultState()
    expect(cardStats(state.cards).tracked).toBe(0)
    expect(state.history).toEqual({})
  })
})
