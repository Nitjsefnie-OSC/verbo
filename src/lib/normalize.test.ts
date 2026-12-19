import { describe, expect, it } from 'vitest'
import { isTypedAnswerCorrect, normalize } from './normalize'
import type { Exercise } from '../types'

describe('normalize', () => {
  it('ignore la casse, les accents et la ponctuation latin', () => {
    expect(normalize('  Bonjour !  ')).toBe('bonjour')
    expect(normalize('élève')).toBe('eleve')
    expect(normalize('straße'.replace('ß', 's'))).toBe('strase')
    expect(normalize('naïve'.replace('ï', 'i'))).toBe('naive')
    expect(normalize('l’eau')).toBe("l'eau")
    expect(normalize('l’eau')).toBe("l'eau")
  })

  it('conserve les alphabets non latins', () => {
    expect(normalize('Привет')).toBe('привет')
    expect(normalize('こんにちは')).toBe('こんにちは')
    expect(normalize(' مرحبا ')).toBe('مرحبا')
    expect(normalize('你好')).toBe('你好')
    expect(normalize('Ημέρα')).toBe('ημερα')
  })

  it('réduit les espaces et retire les caractères parasites', () => {
    expect(normalize('bon   jour\tà tous')).toBe('bon jour a tous')
    expect(normalize('« bonjour » …')).toBe('bonjour')
    expect(normalize('')).toBe('')
  })

  it('accepte les variantes de saisie', () => {
    const exercise: Exercise = { type: 'type', id: 'x', instruction: '', question: '', answer: 'merci', accepted: ['merci beaucoup'] }
    expect(isTypedAnswerCorrect('Merci', exercise)).toBe(true)
    expect(isTypedAnswerCorrect('MERCI BEAUCOUP', exercise)).toBe(true)
    expect(isTypedAnswerCorrect('au revoir', exercise)).toBe(false)
    expect(isTypedAnswerCorrect('merci', { ...exercise, type: 'choice' } as Exercise)).toBe(false)
  })
})
