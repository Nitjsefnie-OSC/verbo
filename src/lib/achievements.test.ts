import { describe, expect, it } from 'vitest'
import { achievementDescription, achievementText, getAchievements } from './achievements'
import { createDefaultState, type ProgressState } from './storage'

const TODAY = '2026-11-08'

function stateWith(overrides: Partial<ProgressState>): ProgressState {
  return { ...createDefaultState(), ...overrides }
}

describe('getAchievements', () => {
  it('ne débloque rien sur un profil vierge', () => {
    const achievements = getAchievements(createDefaultState(), TODAY)
    expect(achievements.length).toBeGreaterThanOrEqual(8)
    expect(achievements.every((achievement) => !achievement.earned)).toBe(true)
    expect(achievements.every((achievement) => achievement.current === 0)).toBe(true)
  })

  it('débloque les succès de leçons, de XP et de série', () => {
    const achievements = getAchievements(
      stateWith({
        lessons: {
          l1: { accuracy: 1, bestAccuracy: 1, attempts: 1, completedAt: '' },
          l2: { accuracy: 0.6, bestAccuracy: 0.6, attempts: 1, completedAt: '' },
        },
        xp: 100,
        streak: 2,
        bestStreak: 3,
      }),
      TODAY,
    )
    const byId = Object.fromEntries(achievements.map((item) => [item.id, item]))
    expect(byId['first-lesson'].earned).toBe(true)
    expect(byId['five-lessons'].earned).toBe(false)
    expect(byId['five-lessons'].current).toBe(2)
    expect(byId['five-lessons'].target).toBe(5)
    expect(byId['perfect-lesson'].earned).toBe(true)
    expect(byId['streak-3'].earned).toBe(true)
    expect(byId['streak-7'].earned).toBe(false)
    expect(byId['xp-100'].earned).toBe(true)
    expect(byId['xp-1000'].earned).toBe(false)
  })

  it('débloque les succès de révision et l’objectif du jour', () => {
    const cards = {
      a: { ease: 2.5, interval: 7, reps: 10, lapses: 1, due: '2026-11-15' },
      b: { ease: 2.5, interval: 14, reps: 15, lapses: 0, due: '2026-11-22' },
    }
    const achievements = getAchievements(
      stateWith({
        cards,
        dailyDate: TODAY,
        dailyXp: 25,
        dailyGoal: 20,
      }),
      TODAY,
    )
    const byId = Object.fromEntries(achievements.map((item) => [item.id, item]))
    expect(byId['reviews-25'].earned).toBe(true)
    expect(byId['mastered-20'].earned).toBe(false)
    expect(byId['mastered-20'].current).toBe(2)
    expect(byId['daily-goal'].earned).toBe(true)

    const otherDay = getAchievements(
      stateWith({ dailyDate: '2026-11-07', dailyXp: 25, dailyGoal: 20 }),
      TODAY,
    )
    expect(otherDay.find((item) => item.id === 'daily-goal')?.earned).toBe(false)
  })

  it('fournit les libellés dans les deux langues', () => {
    const [first] = getAchievements(createDefaultState(), TODAY)
    expect(achievementText(first, 'fr')).toBe('Premier pas')
    expect(achievementText(first, 'en')).toBe('First step')
    expect(achievementDescription(first, 'fr')).toContain('première leçon')
    expect(achievementDescription(first, 'en')).toContain('first lesson')
  })
})
