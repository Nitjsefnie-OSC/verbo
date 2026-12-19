import type { CardState, ThemePreference, UiLanguage } from '../types'
import { DEFAULT_NATIVE, DEFAULT_TARGET } from '../data/courses'
import { isLanguageCode } from '../data/languages'

export interface LessonRecord {
  accuracy: number
  bestAccuracy: number
  attempts: number
  completedAt: string
}

/** Activité agrégée d'une journée, conservée pour les statistiques détaillées. */
export interface DayActivity {
  xp: number
  lessons: number
  reviews: number
  correct: number
  total: number
}

export interface ProgressState {
  version: 1
  xp: number
  streak: number
  bestStreak: number
  lastActiveDate: string | null
  dailyGoal: number
  dailyXp: number
  dailyDate: string | null
  lessons: Record<string, LessonRecord>
  cards: Record<string, CardState>
  history: Record<string, DayActivity>
  sound: boolean
  speechRate: number
  theme: ThemePreference
  uiLang: UiLanguage
  nativeLang: string
  targetLang: string
  onboarded: boolean
}

export const STORAGE_KEY = 'verbo.progress.v1'

/** On garde environ six mois d'historique : assez pour les stats, borné pour le stockage. */
export const HISTORY_LIMIT_DAYS = 180

export function createDefaultState(): ProgressState {
  return {
    version: 1,
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    dailyGoal: 20,
    dailyXp: 0,
    dailyDate: null,
    lessons: {},
    cards: {},
    history: {},
    sound: true,
    speechRate: 0.9,
    theme: 'system',
    uiLang: 'fr',
    nativeLang: DEFAULT_NATIVE,
    targetLang: DEFAULT_TARGET,
    onboarded: false,
  }
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDateKey(value: unknown): value is string {
  return typeof value === 'string' && DATE_KEY.test(value)
}

function numberIn(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

function integerIn(value: unknown, fallback: number, min: number, max: number): number {
  return Math.round(numberIn(value, fallback, min, max))
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function sanitizeLessons(value: unknown): Record<string, LessonRecord> {
  if (!isRecord(value)) return {}
  const lessons: Record<string, LessonRecord> = {}

  for (const [id, raw] of Object.entries(value)) {
    if (!id || !isRecord(raw)) continue
    const accuracy = numberIn(raw.accuracy, 0, 0, 1)
    const bestAccuracy = Math.max(accuracy, numberIn(raw.bestAccuracy, accuracy, 0, 1))
    lessons[id] = {
      accuracy,
      bestAccuracy,
      attempts: integerIn(raw.attempts, 1, 1, 100_000),
      completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : '',
    }
  }

  return lessons
}

function sanitizeCards(value: unknown): Record<string, CardState> {
  if (!isRecord(value)) return {}
  const cards: Record<string, CardState> = {}

  for (const [id, raw] of Object.entries(value)) {
    if (!id || !isRecord(raw) || !isDateKey(raw.due)) continue
    cards[id] = {
      ease: numberIn(raw.ease, 2.5, 1.3, 2.8),
      interval: integerIn(raw.interval, 0, 0, 3650),
      reps: integerIn(raw.reps, 0, 0, 100_000),
      lapses: integerIn(raw.lapses, 0, 0, 100_000),
      due: raw.due,
    }
  }

  return cards
}

function sanitizeHistory(value: unknown): Record<string, DayActivity> {
  if (!isRecord(value)) return {}
  const history: Record<string, DayActivity> = {}

  for (const [date, raw] of Object.entries(value)) {
    if (!isDateKey(date) || !isRecord(raw)) continue
    history[date] = {
      xp: integerIn(raw.xp, 0, 0, 1_000_000),
      lessons: integerIn(raw.lessons, 0, 0, 100_000),
      reviews: integerIn(raw.reviews, 0, 0, 100_000),
      correct: integerIn(raw.correct, 0, 0, 1_000_000),
      total: integerIn(raw.total, 0, 0, 1_000_000),
    }
  }

  // Les clés sont des dates ISO : un tri décroissant garde les plus récentes.
  return Object.fromEntries(
    Object.entries(history)
      .sort(([left], [right]) => right.localeCompare(left))
      .slice(0, HISTORY_LIMIT_DAYS)
      .sort(([left], [right]) => left.localeCompare(right)),
  )
}

function sanitizeLanguages(parsed: Record<string, unknown>): { nativeLang: string; targetLang: string } {
  let nativeLang = isLanguageCode(typeof parsed.nativeLang === 'string' ? parsed.nativeLang : '')
    ? (parsed.nativeLang as string)
    : DEFAULT_NATIVE
  let targetLang = isLanguageCode(typeof parsed.targetLang === 'string' ? parsed.targetLang : '')
    ? (parsed.targetLang as string)
    : DEFAULT_TARGET

  // Une paire identique est invalide : on choisit une langue cible différente.
  if (nativeLang === targetLang) {
    targetLang = nativeLang === 'en' ? 'fr' : 'en'
  }

  return { nativeLang, targetLang }
}

/**
 * Lit une progression sauvegardée. Les champs inconnus sont ignorés, les valeurs
 * numériques sont bornées et les anciennes sauvegardes (sans historique, thème ou
 * langue d'interface) sont migrées silencieusement.
 */
export function parseState(raw: string): ProgressState {
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!isRecord(parsed) || parsed.version !== 1) return createDefaultState()

    const lessons = sanitizeLessons(parsed.lessons)
    const { nativeLang, targetLang } = sanitizeLanguages(parsed)
    const streak = integerIn(parsed.streak, 0, 0, 100_000)

    return {
      version: 1,
      xp: integerIn(parsed.xp, 0, 0, 1_000_000_000),
      streak,
      bestStreak: Math.max(streak, integerIn(parsed.bestStreak, streak, 0, 100_000)),
      lastActiveDate: isDateKey(parsed.lastActiveDate) ? parsed.lastActiveDate : null,
      dailyGoal: integerIn(parsed.dailyGoal, 20, 5, 500),
      dailyXp: integerIn(parsed.dailyXp, 0, 0, 1_000_000),
      dailyDate: isDateKey(parsed.dailyDate) ? parsed.dailyDate : null,
      lessons,
      cards: sanitizeCards(parsed.cards),
      history: sanitizeHistory(parsed.history),
      sound: booleanOr(parsed.sound, true),
      speechRate: numberIn(parsed.speechRate, 0.9, 0.5, 1.5),
      theme:
        parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
          ? parsed.theme
          : 'system',
      uiLang: parsed.uiLang === 'en' ? 'en' : 'fr',
      nativeLang,
      targetLang,
      // Les anciennes progressions existent déjà : on ne force pas l'écran de choix.
      onboarded:
        typeof parsed.onboarded === 'boolean'
          ? parsed.onboarded
          : Object.keys(lessons).length > 0,
    }
  } catch {
    return createDefaultState()
  }
}

export function serializeState(state: ProgressState): string {
  return JSON.stringify(state)
}

export type ImportError = 'invalid-json' | 'unsupported-version' | 'invalid-state'

export type ImportResult =
  | { ok: true; state: ProgressState }
  | { ok: false; error: ImportError }

/**
 * Import strict : contrairement à `parseState`, un fichier aléatoire n'écrase pas
 * la progression existante. On exige la version 1 et au moins un champ métier.
 */
export function parseImportedState(raw: string): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'invalid-json' }
  }

  if (!isRecord(parsed)) return { ok: false, error: 'invalid-state' }
  if (parsed.version !== 1) return { ok: false, error: 'unsupported-version' }

  const looksLikeProgress =
    typeof parsed.xp === 'number' ||
    isRecord(parsed.lessons) ||
    isRecord(parsed.cards) ||
    isRecord(parsed.history)

  if (!looksLikeProgress) return { ok: false, error: 'invalid-state' }

  return { ok: true, state: parseState(raw) }
}
