import { describe, expect, it } from 'vitest'
import type { ExerciseOutcome } from '../types'
import { summarizeSession, type SessionInput } from './session'

const TODAY = '2026-11-08'

function outcomes(correct: number, total: number): ExerciseOutcome[] {
  return Array.from({ length: total }, (_, index) => ({
    exerciseId: `e${index}`,
    firstTryCorrect: index < correct,
  }))
}

function input(overrides: Partial<SessionInput> = {}): SessionInput {
  return {
    mode: 'lesson',
    outcomes: outcomes(8, 8),
    today: TODAY,
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    dailyGoal: 20,
    dailyXp: 0,
    dailyDate: null,
    ...overrides,
  }
}

describe('summarizeSession', () => {
  it('accorde 15 XP pour une leçon parfaite', () => {
    const result = summarizeSession(input())
    expect(result).toMatchObject({
      xpEarned: 15,
      accuracy: 1,
      correct: 8,
      total: 8,
      streak: 1,
      goalReached: false,
    })
  })

  it('module le bonus selon la précision', () => {
    expect(summarizeSession(input({ outcomes: outcomes(4, 5) })).xpEarned).toBe(13)
    expect(summarizeSession(input({ outcomes: outcomes(3, 5) })).xpEarned).toBe(10)
    expect(summarizeSession(input({ outcomes: outcomes(0, 4) })).xpEarned).toBe(10)
  })

  it('donne une base réduite et sans bonus parfait aux révisions', () => {
    const result = summarizeSession(input({ mode: 'review' }))
    expect(result.xpEarned).toBe(10)
    expect(summarizeSession(input({ mode: 'review', outcomes: outcomes(2, 4) })).xpEarned).toBe(5)
  })

  it('poursuit la série si la dernière activité date d’hier', () => {
    const result = summarizeSession(
      input({ lastActiveDate: '2026-11-07', currentStreak: 4, bestStreak: 6 }),
    )
    expect(result.streak).toBe(5)
    expect(result.bestStreak).toBe(6)
    expect(result.lastActiveDate).toBe(TODAY)
  })

  it('ne double pas la série le même jour et la réinitialise après une coupure', () => {
    expect(
      summarizeSession(input({ lastActiveDate: TODAY, currentStreak: 4 })).streak,
    ).toBe(4)
    const afterGap = summarizeSession(
      input({ lastActiveDate: '2026-11-05', currentStreak: 4, bestStreak: 9 }),
    )
    expect(afterGap.streak).toBe(1)
    expect(afterGap.bestStreak).toBe(9)
  })

  it('met à jour la meilleure série quand elle est dépassée', () => {
    const result = summarizeSession(
      input({ lastActiveDate: '2026-11-07', currentStreak: 6, bestStreak: 6 }),
    )
    expect(result.streak).toBe(7)
    expect(result.bestStreak).toBe(7)
  })

  it('additionne le XP du jour et signale l’objectif atteint', () => {
    const sameDay = summarizeSession(input({ dailyDate: TODAY, dailyXp: 10, dailyGoal: 20 }))
    expect(sameDay.dailyXp).toBe(25)
    expect(sameDay.goalReached).toBe(true)

    const newDay = summarizeSession(input({ dailyDate: '2026-11-07', dailyXp: 50, dailyGoal: 20 }))
    expect(newDay.dailyXp).toBe(15)
    expect(newDay.goalReached).toBe(false)
  })
})
