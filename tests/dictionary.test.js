import { describe, expect, it } from 'vitest'
import {
  ALL_DICTIONARY_PACKS,
  applyDictionary,
  chunkWordsFromZero,
  ERP_AGENCY_PACK,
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

  it('handles mixed Indonesian-English tech and ERP sentences safely without colliding with normal Indonesian words', () => {
    expect(ALL_DICTIONARY_PACKS.length).toBeGreaterThan(180)
    expect(ERP_AGENCY_PACK.length).toBeGreaterThan(40)

    const mixed =
      'kita bikin kompani profil dan lending pej pakai larapel konek pimen getwei mitrens di kantor pos api kompor'
    expect(applyDictionary(mixed, ALL_DICTIONARY_PACKS)).toBe(
      'kita bikin Company Profile dan Landing Page pakai Laravel connect Payment Gateway Midtrans di kantor pos api kompor',
    )
  })
})
