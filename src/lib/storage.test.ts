import { describe, expect, it } from 'vitest'
import { createDefaultState, parseImportedState, parseState, serializeState } from './storage'

describe('parseState', () => {
  it('retourne les valeurs par défaut pour un JSON invalide ou une version inconnue', () => {
    expect(parseState('not json')).toEqual(createDefaultState())
    expect(parseState('{"version":2,"xp":50}')).toEqual(createDefaultState())
    expect(parseState('[]')).toEqual(createDefaultState())
    expect(parseState('null')).toEqual(createDefaultState())
  })

  it('migre une ancienne sauvegarde sans historique, thème ni langue d’interface', () => {
    const legacy = {
      version: 1,
      xp: 40,
      streak: 2,
      lastActiveDate: '2026-11-08',
      dailyGoal: 30,
      dailyXp: 10,
      dailyDate: '2026-11-08',
      lessons: {
        u1l1: { accuracy: 1, bestAccuracy: 1, attempts: 1, completedAt: '2026-11-08T10:00:00Z' },
      },
      cards: {},
      sound: false,
      nativeLang: 'fr',
      targetLang: 'es',
      onboarded: true,
    }
    const state = parseState(JSON.stringify(legacy))
    expect(state).toMatchObject({
      xp: 40,
      streak: 2,
      bestStreak: 2,
      theme: 'system',
      uiLang: 'fr',
      speechRate: 0.9,
      history: {},
      sound: false,
      nativeLang: 'fr',
      targetLang: 'es',
      onboarded: true,
    })
    expect(state.lessons.u1l1.bestAccuracy).toBe(1)
  })

  it('déduit l’onboarding des anciennes progressions qui ont déjà des leçons', () => {
    const withLesson = parseState(
      JSON.stringify({
        version: 1,
        lessons: { u1l1: { accuracy: 0.5, bestAccuracy: 0.5, attempts: 1, completedAt: '' } },
      }),
    )
    expect(withLesson.onboarded).toBe(true)
    expect(parseState(JSON.stringify({ version: 1, xp: 10 })).onboarded).toBe(false)
  })

  it('borne les valeurs et écarte les cartes mal formées', () => {
    const raw = JSON.stringify({
      version: 1,
      xp: -10,
      streak: 3,
      bestStreak: 1,
      dailyGoal: 9999,
      dailyXp: -3,
      dailyDate: 'hier',
      lastActiveDate: '2026-11-08',
      cards: {
        good: { ease: 9, interval: -5, reps: 2.6, lapses: -1, due: '2026-11-10' },
        bad: { ease: 2.5, due: 'demain' },
        missing: null,
      },
      sound: 'oui',
      speechRate: 5,
      theme: 'blue',
      uiLang: 'de',
      nativeLang: 'fr',
      targetLang: 'fr',
      history: {
        '2026-11-08': { xp: 12, lessons: 1, reviews: 0, correct: 4, total: 5 },
        bad: { xp: 99 },
      },
    })
    const state = parseState(raw)
    expect(state.xp).toBe(0)
    expect(state.bestStreak).toBe(3)
    expect(state.dailyGoal).toBe(500)
    expect(state.dailyXp).toBe(0)
    expect(state.dailyDate).toBeNull()
    expect(state.cards).toEqual({
      good: { ease: 2.8, interval: 0, reps: 3, lapses: 0, due: '2026-11-10' },
    })
    expect(state.sound).toBe(true)
    expect(state.speechRate).toBe(1.5)
    expect(state.theme).toBe('system')
    expect(state.uiLang).toBe('fr')
    expect(state.targetLang).toBe('en')
    expect(Object.keys(state.history)).toEqual(['2026-11-08'])
  })
})

describe('parseImportedState', () => {
  it('accepte un export valide', () => {
    const state = {
      ...createDefaultState(),
      xp: 120,
      onboarded: true,
      theme: 'dark' as const,
      lessons: {
        l1: { accuracy: 0.8, bestAccuracy: 0.9, attempts: 2, completedAt: '2026-11-08' },
      },
    }
    const result = parseImportedState(serializeState(state))
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.state.xp).toBe(120)
      expect(result.state.theme).toBe('dark')
      expect(result.state.lessons.l1.bestAccuracy).toBe(0.9)
    }
  })

  it('refuse les fichiers douteux sans toucher à la progression', () => {
    expect(parseImportedState('{oops')).toEqual({ ok: false, error: 'invalid-json' })
    expect(parseImportedState(JSON.stringify({ version: 2, xp: 5 }))).toEqual({
      ok: false,
      error: 'unsupported-version',
    })
    expect(parseImportedState(JSON.stringify({ version: 1, hello: 'world' }))).toEqual({
      ok: false,
      error: 'invalid-state',
    })
    expect(parseImportedState('[]')).toEqual({ ok: false, error: 'invalid-state' })
  })
})
