import { describe, expect, it } from 'vitest'
import { reviewCard } from './srs'

const TODAY = '2026-11-08'

describe('reviewCard', () => {
  it('crée une carte neuve avec la première réussite', () => {
    const card = reviewCard(undefined, true, TODAY)
    expect(card).toMatchObject({ reps: 1, lapses: 0, due: '2026-11-09' })
    expect(card.interval).toBe(1)
    expect(card.ease).toBeCloseTo(2.55)
    expect(card.ease).toBeLessThanOrEqual(2.8)
  })

  it('applique un intervalle de 3 jours après la deuxième réussite', () => {
    const first = reviewCard(undefined, true, TODAY)
    const second = reviewCard(first, true, '2026-11-09')
    expect(second.reps).toBe(2)
    expect(second.interval).toBe(3)
    expect(second.due).toBe('2026-11-12')
  })

  it('fait croître l’intervalle avec la facilité', () => {
    const card = { ease: 2.5, interval: 3, reps: 2, lapses: 0, due: '2026-11-12' }
    const next = reviewCard(card, true, '2026-11-12')
    expect(next.interval).toBe(8) // round(max(1, 3) * 2.5) = 8
    expect(next.due).toBe('2026-11-20')
  })

  it('plafonne la facilité à 2.8', () => {
    const card = { ease: 2.79, interval: 10, reps: 12, lapses: 0, due: TODAY }
    expect(reviewCard(card, true, TODAY).ease).toBe(2.8)
  })

  it('réinitialise les répétitions après une erreur et la rend due demain', () => {
    const card = { ease: 2.5, interval: 10, reps: 5, lapses: 1, due: TODAY }
    const next = reviewCard(card, false, TODAY)
    expect(next.reps).toBe(0)
    expect(next.lapses).toBe(2)
    expect(next.interval).toBe(1)
    expect(next.due).toBe('2026-11-09')
  })

  it('plancher la facilité à 1.3 et protège une carte mal formée', () => {
    const card = { ease: 1.35, interval: 0, reps: 0, lapses: 3, due: TODAY }
    expect(reviewCard(card, false, TODAY).ease).toBe(1.3)
    // Une carte créée par une erreur garde un intervalle valide et des répétitions à 0.
    expect(reviewCard(undefined, false, TODAY)).toMatchObject({ reps: 0, lapses: 1, interval: 1 })
  })
})
