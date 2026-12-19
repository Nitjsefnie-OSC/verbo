import type { ExerciseOutcome, SessionMode } from '../types'
import { addDays } from './date'

export interface SessionInput {
  mode: SessionMode
  outcomes: ExerciseOutcome[]
  today: string
  currentStreak: number
  bestStreak: number
  lastActiveDate: string | null
  dailyGoal: number
  dailyXp: number
  dailyDate: string | null
}

export interface SessionResult {
  xpEarned: number
  accuracy: number
  correct: number
  total: number
  streak: number
  bestStreak: number
  lastActiveDate: string
  dailyXp: number
  goalReached: boolean
}

/**
 * Calcule XP, précision, série et objectif quotidien d'une session.
 * Fonction pure pour pouvoir tester les règles sans React.
 */
export function summarizeSession(input: SessionInput): SessionResult {
  const total = input.outcomes.length
  const correct = input.outcomes.filter((outcome) => outcome.firstTryCorrect).length
  const accuracy = total > 0 ? correct / total : 1

  const baseXp = input.mode === 'lesson' ? 10 : 5
  const bonusXp = accuracy === 1 ? 5 : accuracy >= 0.8 ? 3 : 0
  const xpEarned = baseXp + bonusXp

  const xpToday = input.dailyDate === input.today ? input.dailyXp : 0
  const dailyXp = xpToday + xpEarned

  let streak = input.currentStreak
  if (input.lastActiveDate !== input.today) {
    streak = input.lastActiveDate === addDays(input.today, -1) ? input.currentStreak + 1 : 1
  }

  return {
    xpEarned,
    accuracy,
    correct,
    total,
    streak,
    bestStreak: Math.max(input.bestStreak, streak),
    lastActiveDate: input.today,
    dailyXp,
    goalReached: dailyXp >= input.dailyGoal,
  }
}
