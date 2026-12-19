import type { UiLanguage } from '../types'
import { todayKey } from './date'
import { cardStats } from './stats'
import type { ProgressState } from './storage'

export interface AchievementCopy {
  fr: string
  en: string
}

export interface Achievement {
  id: string
  icon: string
  title: AchievementCopy
  description: AchievementCopy
  current: number
  target: number
  earned: boolean
}

function make(
  id: string,
  icon: string,
  title: AchievementCopy,
  description: AchievementCopy,
  current: number,
  target: number,
): Achievement {
  const capped = Math.min(target, Math.max(0, current))
  return { id, icon, title, description, current: capped, target, earned: capped >= target }
}

/**
 * Succès calculés à partir de la progression locale, sans stockage supplémentaire.
 * `today` est injectable pour les tests.
 */
export function getAchievements(
  state: ProgressState,
  today = todayKey(),
): Achievement[] {
  const lessons = Object.values(state.lessons)
  const lessonCount = lessons.length
  const hasPerfectLesson = lessons.some((record) => record.bestAccuracy >= 1)
  const stats = cardStats(state.cards)
  const bestStreak = Math.max(state.streak, state.bestStreak)
  const dailyDone = state.dailyDate === today && state.dailyXp >= state.dailyGoal

  return [
    make(
      'first-lesson',
      '🎯',
      { fr: 'Premier pas', en: 'First step' },
      { fr: 'Termine ta première leçon.', en: 'Finish your first lesson.' },
      lessonCount,
      1,
    ),
    make(
      'five-lessons',
      '📚',
      { fr: 'Sur la lancée', en: 'On a roll' },
      { fr: 'Termine 5 leçons.', en: 'Finish 5 lessons.' },
      lessonCount,
      5,
    ),
    make(
      'ten-lessons',
      '🎓',
      { fr: 'Lecteur assidu', en: 'Dedicated learner' },
      { fr: 'Termine 10 leçons.', en: 'Finish 10 lessons.' },
      lessonCount,
      10,
    ),
    make(
      'perfect-lesson',
      '💎',
      { fr: 'Sans faute', en: 'Flawless' },
      {
        fr: 'Réussis une leçon avec 100 % du premier coup.',
        en: 'Complete a lesson with 100% first-try accuracy.',
      },
      hasPerfectLesson ? 1 : 0,
      1,
    ),
    make(
      'streak-3',
      '🔥',
      { fr: 'Série de 3', en: '3-day streak' },
      { fr: 'Apprends 3 jours de suite.', en: 'Learn 3 days in a row.' },
      bestStreak,
      3,
    ),
    make(
      'streak-7',
      '🗓️',
      { fr: 'Semaine parfaite', en: 'Perfect week' },
      { fr: 'Apprends 7 jours de suite.', en: 'Learn 7 days in a row.' },
      bestStreak,
      7,
    ),
    make(
      'xp-100',
      '⚡',
      { fr: '100 XP', en: '100 XP' },
      { fr: 'Cumule 100 XP.', en: 'Earn 100 XP.' },
      state.xp,
      100,
    ),
    make(
      'xp-1000',
      '🚀',
      { fr: '1 000 XP', en: '1,000 XP' },
      { fr: 'Cumule 1 000 XP.', en: 'Earn 1,000 XP.' },
      state.xp,
      1000,
    ),
    make(
      'reviews-25',
      '🔁',
      { fr: 'Mémoire active', en: 'Active memory' },
      {
        fr: 'Réussis 25 révisions d’exercices.',
        en: 'Succeed on 25 exercise reviews.',
      },
      stats.reps,
      25,
    ),
    make(
      'mastered-20',
      '🧠',
      { fr: 'Solide', en: 'Solid' },
      {
        fr: 'Maîtrise 20 exercices (intervalle de 7 jours).',
        en: 'Master 20 exercises (7-day interval).',
      },
      stats.mastered,
      20,
    ),
    make(
      'daily-goal',
      '🏅',
      { fr: 'Objectif du jour', en: 'Daily goal' },
      { fr: 'Atteins ton objectif quotidien.', en: 'Reach your daily goal.' },
      dailyDone ? 1 : 0,
      1,
    ),
  ]
}

export function achievementText(achievement: Achievement, lang: UiLanguage): string {
  return lang === 'en' ? achievement.title.en : achievement.title.fr
}

export function achievementDescription(achievement: Achievement, lang: UiLanguage): string {
  return lang === 'en' ? achievement.description.en : achievement.description.fr
}
