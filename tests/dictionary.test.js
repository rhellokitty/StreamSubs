import { describe, expect, it } from 'vitest'
import {
  applyDictionary,
  chunkWordsFromZero,
  MAX_DISPLAY_WORDS,
  normalizeDictionaryList,
  splitAndLimitWords,
} from '../src/utils/dictionary.js'

describe('dictionary utilities', () => {
  it('replaces misheard words case-insensitively while preserving punctuation', () => {
    const dict = [
      { id: '1', from: 'larapel', to: 'Laravel' },
      { id: '2', from: 'view js', to: 'Vue.js' },
    ]

    expect(applyDictionary('Kita pakai larapel dan Larapel, keren!', dict)).toBe(
      'Kita pakai Laravel dan Laravel, keren!',
    )
    expect(applyDictionary('belajar view js bareng', dict)).toBe('belajar Vue.js bareng')
  })

  it('does not replace substrings inside unrelated words and handles special regex characters', () => {
    const dict = [
      { id: '1', from: 'larapel', to: 'Laravel' },
      { id: '2', from: 'c++', to: '$100 C++' },
    ]

    expect(applyDictionary('larapelnya mantap c++ juga', dict)).toBe(
      'larapelnya mantap $100 C++ juga',
    )
  })

  it('matches longer multi-word rules before shorter rules', () => {
    const dict = [
      { id: '1', from: 'next', to: 'Next' },
      { id: '2', from: 'next js', to: 'Next.js' },
    ]

    expect(applyDictionary('deploy next js sekarang', dict)).toBe('deploy Next.js sekarang')
  })

  it('splits transcript into words and trims to at most 20 latest words', () => {
    const words = Array.from({ length: 28 }, (_, idx) => `kata${idx + 1}`).join(' ')
    const result = splitAndLimitWords(words)

    expect(result).toHaveLength(MAX_DISPLAY_WORDS)
    expect(result[0]).toBe('kata9')
    expect(result[result.length - 1]).toBe('kata28')
  })

  it('chunks words by page so exceeding maxWords starts fresh from 1/maxWords', () => {
    const sevenWords = Array.from({ length: 7 }, (_, i) => `kata${i + 1}`).join(' ')
    expect(chunkWordsFromZero(sevenWords, 7)).toHaveLength(7)

    const eightWords = `${sevenWords} kata8`
    expect(chunkWordsFromZero(eightWords, 7)).toEqual(['kata8'])
  })

  it('normalizes dictionary arrays safely', () => {
    const normalized = normalizeDictionaryList([
      { id: 'a', from: ' larapel ', to: ' Laravel ' },
      { from: '', to: 'Empty' },
      null,
    ])

    expect(normalized).toHaveLength(1)
    expect(normalized[0]).toEqual({ id: 'a', from: 'larapel', to: 'Laravel' })
  })
})
