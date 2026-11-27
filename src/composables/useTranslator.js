import { ref, unref, watch } from 'vue'

/**
 * Optional low-overhead client-side translator.
 * Uses Chrome's built-in Translator API when available, with a debounced public MyMemory fallback.
 */
export function useTranslator({ sourceText, enabled, sourceLang, targetLang }) {
  const translatedText = ref('')
  const isTranslating = ref(false)
  const translatorEngine = ref('none')
  let debounceTimer = null
  let activeRequestId = 0
  let chromeTranslator = null
  let chromeTranslatorPair = ''

  async function translateWithChromeApi(text, from, to) {
    const TranslatorCtor =
      typeof window !== 'undefined' ? window.Translator || window.ai?.translator : null
    if (!TranslatorCtor) return null

    const pairKey = `${from}->${to}`
    if (!chromeTranslator || chromeTranslatorPair !== pairKey) {
      if (typeof TranslatorCtor.create === 'function') {
        chromeTranslator = await TranslatorCtor.create({
          sourceLanguage: from,
          targetLanguage: to,
        })
        chromeTranslatorPair = pairKey
      }
    }

    if (chromeTranslator && typeof chromeTranslator.translate === 'function') {
      translatorEngine.value = 'chrome-builtin'
      return await chromeTranslator.translate(text)
    }
    return null
  }

  async function translateWithMyMemory(text, from, to) {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${from}|${to}`)}`
    const response = await fetch(url)
    if (!response.ok) return null
    const data = await response.json()
    const result = data?.responseData?.translatedText
    if (result && typeof result === 'string') {
      translatorEngine.value = 'mymemory'
      return result
    }
    return null
  }

  async function runTranslation(text, requestId) {
    const fromCode = (unref(sourceLang) || 'id-ID').split('-')[0].toLowerCase()
    const toCode = (unref(targetLang) || 'en').toLowerCase()

    if (!text || fromCode === toCode) {
      if (requestId === activeRequestId) {
        translatedText.value = text
        isTranslating.value = false
      }
      return
    }

    isTranslating.value = true
    try {
      let output = null
      try {
        output = await translateWithChromeApi(text, fromCode, toCode)
      } catch {
        output = null
      }

      if (!output) {
        output = await translateWithMyMemory(text, fromCode, toCode)
      }

      if (requestId === activeRequestId) {
        translatedText.value = output || text
      }
    } catch {
      if (requestId === activeRequestId) {
        translatedText.value = text
      }
    } finally {
      if (requestId === activeRequestId) {
        isTranslating.value = false
      }
    }
  }

  watch(
    [() => unref(sourceText), () => unref(enabled), () => unref(sourceLang), () => unref(targetLang)],
    ([text, isOn]) => {
      if (debounceTimer !== null) {
        clearTimeout(debounceTimer)
        debounceTimer = null
      }

      if (!isOn || !text?.trim()) {
        activeRequestId += 1
        translatedText.value = ''
        isTranslating.value = false
        return
      }

      const nextId = ++activeRequestId
      debounceTimer = setTimeout(() => {
        runTranslation(text.trim(), nextId)
      }, 220)
    },
    { immediate: true },
  )

  return {
    translatedText,
    isTranslating,
    translatorEngine,
  }
}
