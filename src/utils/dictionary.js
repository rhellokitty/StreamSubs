export const STORAGE_KEYS = {
  DICTIONARY: 'streamsubs:dictionary',
  BACKGROUND_MODE: 'streamsubs:backgroundMode',
}

export const BACKGROUND_MODES = {
  TRANSPARENT: 'transparent',
  CHROMA: 'chroma',
}

export const DEFAULT_DICTIONARY = [
  { id: 'preset-larapel', from: 'larapel', to: 'Laravel' },
]

export const MAX_DISPLAY_WORDS = 20
export const MAX_COMMITTED_WORDS = 40

/**
 * Escapes special regular expression characters in a literal string.
 * @param {string} value
 * @returns {string}
 */
export function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Applies word/phrase replacement rules case-insensitively on Unicode word boundaries.
 * Longer source phrases are matched first so multi-word rules take precedence.
 *
 * @param {string} text
 * @param {Array<{ from: string, to: string }>} dictionaryEntries
 * @returns {string}
 */
export function applyDictionary(text, dictionaryEntries = []) {
  if (!text || !Array.isArray(dictionaryEntries) || dictionaryEntries.length === 0) {
    return text || ''
  }

  const normalizedRules = dictionaryEntries
    .filter((entry) => entry && typeof entry.from === 'string' && entry.from.trim().length > 0 && typeof entry.to === 'string')
    .map((entry) => ({
      from: entry.from.trim(),
      to: entry.to.trim(),
    }))
    .sort((a, b) => b.from.length - a.from.length)

  if (normalizedRules.length === 0) {
    return text
  }

  let output = text
  for (const rule of normalizedRules) {
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}_])${escapeRegExp(rule.from)}(?![\\p{L}\\p{N}_])`,
      'giu',
    )
    output = output.replace(pattern, () => rule.to)
  }

  return output
}

/**
 * Splits a transcript into words and trims to at most `maxWords` most recent words
 * so DOM nodes remain bounded during long live streams.
 *
 * @param {string} text
 * @param {number} maxWords
 * @returns {string[]}
 */
export function splitAndLimitWords(text, maxWords = MAX_DISPLAY_WORDS) {
  if (!text || typeof text !== 'string' || maxWords <= 0) {
    return []
  }

  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length <= maxWords) {
    return words
  }

  return words.slice(-maxWords)
}

/**
 * Splits a transcript into words and chunks by page (`maxWords` per page)
 * so once a page of `maxWords` is filled, the next word starts fresh from 1/maxWords.
 *
 * @param {string} text
 * @param {number} maxWords
 * @returns {string[]}
 */
export function chunkWordsFromZero(text, maxWords = MAX_DISPLAY_WORDS) {
  if (!text || typeof text !== 'string' || maxWords <= 0) {
    return []
  }

  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return []
  }

  const pageStart = Math.floor((words.length - 1) / maxWords) * maxWords
  return words.slice(pageStart, pageStart + maxWords)
}

/**
 * Normalizes a persisted dictionary array loaded from localStorage.
 * @param {unknown} raw
 * @returns {Array<{ id: string, from: string, to: string }>}
 */
export function normalizeDictionaryList(raw) {
  if (!Array.isArray(raw)) {
    return []
  }

  return raw
    .filter((item) => item && typeof item.from === 'string' && typeof item.to === 'string')
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `dict-${idx}-${Date.now()}`,
      from: item.from.trim(),
      to: item.to.trim(),
    }))
    .filter((item) => item.from.length > 0)
}
