import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  CompletionSummary,
  ExerciseOutcome,
  SessionMode,
  ThemePreference,
  UiLanguage,
} from '../types'
import { isLanguageCode } from '../data/languages'
import { todayKey } from './date'
import { recordActivity } from './history'
import { translate } from './i18n'
import { summarizeSession } from './session'
import { reviewCard } from './srs'
import {
  STORAGE_KEY,
  createDefaultState,
  parseImportedState,
  parseState,
  type DayActivity,
  type ImportResult,
  type LessonRecord,
  type ProgressState,
} from './storage'

export type { DayActivity, ImportResult, LessonRecord, ProgressState }

function loadLocalState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? parseState(raw) : createDefaultState()
  } catch {
    return createDefaultState()
  }
}

// Présent uniquement dans l'application Electron : coffre chiffré par Windows
// (DPAPI via safeStorage). Dans le navigateur, on garde localStorage.
const secureStorage = typeof window !== 'undefined' ? window.verbo?.storage : undefined

interface ProgressContextValue {
  state: ProgressState
  storageError: string | null
  finishSession: (
    mode: SessionMode,
    lessonId: string,
    outcomes: ExerciseOutcome[],
  ) => CompletionSummary
  importProgress: (raw: string) => ImportResult
  setDailyGoal: (goal: number) => void
  setSound: (sound: boolean) => void
  setSpeechRate: (rate: number) => void
  setTheme: (theme: ThemePreference) => void
  setUiLang: (lang: UiLanguage) => void
  setLanguages: (native: string, target: string) => void
  reset: () => void
}

const ProgressContext = createContext<ProgressContextValue | null>(null)

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(loadLocalState)
  const [storageReady, setStorageReady] = useState(!secureStorage)
  const [storageError, setStorageError] = useState<string | null>(null)

  useEffect(() => {
    if (!secureStorage) return

    let cancelled = false
    void (async () => {
      try {
        const raw = await secureStorage.load()
        if (cancelled) return

        if (raw) {
          setState(parseState(raw))
          return
        }

        // Première ouverture du coffre : reprendre l'ancienne progression
        // localStorage et la chiffrer immédiatement.
        const legacy = loadLocalState()
        setState(legacy)
        try {
          await secureStorage.save(JSON.stringify(legacy))
          localStorage.removeItem(STORAGE_KEY)
        } catch {
          if (!cancelled) {
            setStorageError(
              'Impossible de chiffrer la progression. Elle reste en mémoire pour cette session.',
            )
          }
        }
      } catch {
        if (!cancelled) {
          setStorageError(
            'Impossible de lire le coffre chiffré. La progression reste en mémoire pour cette session.',
          )
        }
      } finally {
        if (!cancelled) setStorageReady(true)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!storageReady) return
    const json = JSON.stringify(state)

    if (secureStorage) {
      secureStorage.save(json).catch(() => {
        setStorageError('Impossible d’enregistrer la progression chiffrée.')
      })
      return
    }

    try {
      localStorage.setItem(STORAGE_KEY, json)
    } catch {
      // Le stockage peut être indisponible (navigation privée) : on continue en mémoire.
    }
  }, [state, storageReady])

  const finishSession = useCallback(
    (mode: SessionMode, lessonId: string, outcomes: ExerciseOutcome[]): CompletionSummary => {
      const today = todayKey()
      const summary = summarizeSession({
        mode,
        outcomes,
        today,
        currentStreak: state.streak,
        bestStreak: state.bestStreak,
        lastActiveDate: state.lastActiveDate,
        dailyGoal: state.dailyGoal,
        dailyXp: state.dailyXp,
        dailyDate: state.dailyDate,
      })

      const cards = { ...state.cards }
      for (const outcome of outcomes) {
        cards[outcome.exerciseId] = reviewCard(
          cards[outcome.exerciseId],
          outcome.firstTryCorrect,
          today,
        )
      }

      const lessons = { ...state.lessons }
      if (mode === 'lesson') {
        const previous = lessons[lessonId]
        lessons[lessonId] = {
          accuracy: summary.accuracy,
          bestAccuracy: Math.max(previous?.bestAccuracy ?? 0, summary.accuracy),
          attempts: (previous?.attempts ?? 0) + 1,
          completedAt: new Date().toISOString(),
        }
      }

      const history = recordActivity(
        state.history,
        today,
        mode,
        summary.correct,
        summary.total,
        summary.xpEarned,
      )

      setState({
        ...state,
        xp: state.xp + summary.xpEarned,
        cards,
        lessons,
        history,
        streak: summary.streak,
        bestStreak: summary.bestStreak,
        lastActiveDate: summary.lastActiveDate,
        dailyXp: summary.dailyXp,
        dailyDate: today,
      })

      return {
        xpEarned: summary.xpEarned,
        accuracy: summary.accuracy,
        correct: summary.correct,
        total: summary.total,
        streak: summary.streak,
        goalReached: summary.goalReached,
      }
    },
    [state],
  )

  const importProgress = useCallback((raw: string): ImportResult => {
    const result = parseImportedState(raw)
    if (result.ok) {
      setState(result.state)
      setStorageError(null)
    }
    return result
  }, [])

  const setDailyGoal = useCallback((goal: number) => {
    const safeGoal = Math.min(500, Math.max(5, Math.round(goal)))
    setState((current) => ({ ...current, dailyGoal: safeGoal }))
  }, [])

  const setSound = useCallback((sound: boolean) => {
    setState((current) => ({ ...current, sound }))
  }, [])

  const setSpeechRate = useCallback((rate: number) => {
    const safeRate = Math.min(1.5, Math.max(0.5, Math.round(rate * 100) / 100))
    setState((current) => ({ ...current, speechRate: safeRate }))
  }, [])

  const setTheme = useCallback((theme: ThemePreference) => {
    setState((current) => ({ ...current, theme }))
  }, [])

  const setUiLang = useCallback((uiLang: UiLanguage) => {
    setState((current) => ({ ...current, uiLang }))
  }, [])

  const setLanguages = useCallback((native: string, target: string) => {
    if (!isLanguageCode(native) || !isLanguageCode(target) || native === target) return
    setState((current) => ({
      ...current,
      nativeLang: native,
      targetLang: target,
      onboarded: true,
    }))
  }, [])

  const reset = useCallback(() => {
    setState(createDefaultState())
  }, [])

  const value = useMemo(
    () => ({
      state,
      storageError,
      finishSession,
      importProgress,
      setDailyGoal,
      setSound,
      setSpeechRate,
      setTheme,
      setUiLang,
      setLanguages,
      reset,
    }),
    [
      state,
      storageError,
      finishSession,
      importProgress,
      setDailyGoal,
      setSound,
      setSpeechRate,
      setTheme,
      setUiLang,
      setLanguages,
      reset,
    ],
  )

  if (!storageReady) {
    return (
      <div className="boot-screen" role="status" aria-live="polite">
        <div className="boot-mark" aria-hidden="true">
          V
        </div>
        <p>{translate(state.uiLang, 'common.loading')}</p>
      </div>
    )
  }

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

// oxlint-disable-next-line react/only-export-components -- hook colocated with its provider
export function useProgress(): ProgressContextValue {
  const context = useContext(ProgressContext)
  if (!context) throw new Error('useProgress doit être utilisé dans ProgressProvider')
  return context
}
