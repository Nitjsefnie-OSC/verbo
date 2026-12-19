import { describe, expect, it } from 'vitest'
import { addDays } from './date'
import { activityFor, activitySeries, pruneHistory, recordActivity } from './history'

const TODAY = '2026-11-08'

describe('recordActivity', () => {
  it('cumule les sessions d’une même journée', () => {
    const first = recordActivity({}, TODAY, 'lesson', 7, 8, 15)
    expect(first[TODAY]).toEqual({
      xp: 15,
      lessons: 1,
      reviews: 0,
      correct: 7,
      total: 8,
    })

    const second = recordActivity(first, TODAY, 'review', 3, 4, 8)
    expect(second[TODAY]).toEqual({
      xp: 23,
      lessons: 1,
      reviews: 1,
      correct: 10,
      total: 12,
    })
    // La fonction reste pure : l'entrée n'est pas modifiée.
    expect(first[TODAY].xp).toBe(15)
  })

  it('sépare les jours et ignore les valeurs négatives', () => {
    const history = recordActivity({}, '2026-11-07', 'lesson', 4, 4, 15)
    const next = recordActivity(history, TODAY, 'review', -2, -1, -5)
    expect(next['2026-11-07'].lessons).toBe(1)
    expect(next[TODAY]).toEqual({ xp: 0, lessons: 0, reviews: 1, correct: 0, total: 0 })
  })
})

describe('activitySeries', () => {
  it('produit une série chronologique de jours vides compris', () => {
    const history = recordActivity({}, TODAY, 'lesson', 8, 8, 15)
    const series = activitySeries(history, 14, TODAY)
    expect(series).toHaveLength(14)
    expect(series[0].date).toBe(addDays(TODAY, -13))
    expect(series.at(-1)?.date).toBe(TODAY)
    expect(series.at(-1)?.activity.xp).toBe(15)
    expect(series[0].activity).toEqual(activityFor({}, series[0].date))
  })

  it('accepte un nombre de jours minimal', () => {
    expect(activitySeries({}, 0, TODAY)).toHaveLength(1)
  })
})

describe('pruneHistory', () => {
  it('ne conserve que la fenêtre demandée, aujourd’hui inclus', () => {
    const edge = addDays(TODAY, -179)
    const old = addDays(TODAY, -180)
    const history = {
      [old]: { xp: 1, lessons: 1, reviews: 0, correct: 1, total: 1 },
      [edge]: { xp: 2, lessons: 1, reviews: 0, correct: 2, total: 2 },
      [TODAY]: { xp: 3, lessons: 1, reviews: 0, correct: 3, total: 3 },
    }
    const pruned = pruneHistory(history, TODAY)
    expect(Object.keys(pruned)).toEqual([edge, TODAY])
  })
})
