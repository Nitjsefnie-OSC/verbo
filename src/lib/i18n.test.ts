import { describe, expect, it } from 'vitest'
import { MESSAGES, pluralKey, translate } from './i18n'

describe('i18n', () => {
  it('a exactement les mêmes clés en français et en anglais, sans chaîne vide', () => {
    const frKeys = Object.keys(MESSAGES.fr).sort()
    const enKeys = Object.keys(MESSAGES.en).sort()
    expect(enKeys).toEqual(frKeys)
    for (const key of frKeys as (keyof typeof MESSAGES.fr)[]) {
      expect(MESSAGES.fr[key].trim().length, `fr:${key}`).toBeGreaterThan(0)
      expect(MESSAGES.en[key].trim().length, `en:${key}`).toBeGreaterThan(0)
    }
  })

  it('remplace les variables et laisse les inconnues intactes', () => {
    expect(translate('fr', 'home.xp', { xp: 12, goal: 20 })).toBe('⚡ 12 / 20 XP aujourd’hui')
    expect(translate('en', 'home.xp', { xp: 12, goal: 20 })).toBe('⚡ 12 / 20 XP today')
    expect(translate('fr', 'complete.detail', { correct: 3 })).toBe(
      '3/{total} réponses justes du premier coup',
    )
  })

  it('retombe sur le français pour une clé absente', () => {
    expect(translate('en', 'cle.inexistante' as never)).toBe('cle.inexistante')
  })

  it('choisit le pluriel selon la langue', () => {
    expect(pluralKey(0, 'review.count.one', 'review.count.many', 'fr')).toBe(
      'review.count.one',
    )
    expect(pluralKey(2, 'review.count.one', 'review.count.many', 'fr')).toBe(
      'review.count.many',
    )
    expect(pluralKey(0, 'review.count.one', 'review.count.many', 'en')).toBe(
      'review.count.many',
    )
    expect(pluralKey(1, 'review.count.one', 'review.count.many', 'en')).toBe(
      'review.count.one',
    )
  })
})
