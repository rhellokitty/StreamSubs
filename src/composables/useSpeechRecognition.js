import { computed, onUnmounted, ref, unref, watch } from 'vue'
import { MAX_COMMITTED_WORDS, splitAndLimitWords } from '../utils/dictionary.js'

const MAX_FATAL_RETRIES = 5
const DEFAULT_PAUSE_RESET_MS = 950

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

function splitWords(text) {
  if (!text || typeof text !== 'string') return []
  return text.trim().split(/\s+/).filter(Boolean)
}

/**
 * Composable encapsulating Web Speech API (`SpeechRecognition || webkitSpeechRecognition`)
 * with silence/network auto-restart, anti-flicker interim stabilization, and automatic
 * phrase reset from zero after silence/pauses.
 *
 * @param {object} [options]
 * @param {string | import('vue').Ref<string>} [options.lang='id-ID']
 * @param {number} [options.interimDebounceMs=75]
 * @param {number} [options.maxCommittedWords=40]
 * @param {number} [options.pauseResetMs=950]
 */
export function useSpeechRecognition(options = {}) {
  const {
    lang = 'id-ID',
    interimDebounceMs = 75,
    maxCommittedWords = MAX_COMMITTED_WORDS,
    pauseResetMs = DEFAULT_PAUSE_RESET_MS,
  } = options

  const isSupported = ref(Boolean(getSpeechRecognitionCtor()))
  const isListening = ref(false)
  const isEngineActive = ref(false)
  const status = ref(isSupported.value ? 'idle' : 'unsupported')
  const errorMessage = ref(
    isSupported.value
      ? ''
      : 'Browser tidak mendukung Web Speech API. Gunakan Chrome, Edge, atau OBS Browser terbaru.',
  )
  const lastErrorCode = ref('')
  const committedText = ref('')
  const interimText = ref('')
  const restartCount = ref(0)

  const transcript = computed(() => {
    const parts = [committedText.value.trim(), interimText.value.trim()].filter(Boolean)
    return parts.join(' ')
  })

  let recognition = null
  let userWantsListening = false
  let restartTimer = null
  let interimDebounceTimer = null
  let consecutiveErrors = 0
  let pendingRestartReason = 'normal'

  // Per-session result tracking to strip history after silence/clear
  let committedResultIndices = new Set()
  let consumedWordCountByIndex = new Map()
  let latestResultWordCounts = []
  let shouldResetOnNextSpeech = false
  let lastWordActivityAt = 0
  let lastActiveTranscriptSnapshot = ''

  function clearTimers() {
    if (restartTimer !== null) {
      clearTimeout(restartTimer)
      restartTimer = null
    }
    if (interimDebounceTimer !== null) {
      clearTimeout(interimDebounceTimer)
      interimDebounceTimer = null
    }
  }

  function markCurrentResultsConsumed() {
    for (let i = 0; i < latestResultWordCounts.length; i += 1) {
      const count = latestResultWordCounts[i] || 0
      if (count > 0) {
        consumedWordCountByIndex.set(i, count)
      }
    }
  }

  function appendCommittedSegment(segment) {
    const trimmed = segment?.trim()
    if (!trimmed) return

    const combined = [committedText.value.trim(), trimmed].filter(Boolean).join(' ')
    committedText.value = splitAndLimitWords(combined, maxCommittedWords).join(' ')
  }

  function promoteInterimToCommitted() {
    if (interimDebounceTimer !== null) {
      clearTimeout(interimDebounceTimer)
      interimDebounceTimer = null
    }
    if (interimText.value.trim()) {
      appendCommittedSegment(interimText.value)
      interimText.value = ''
    }
  }

  function updateInterimSmoothly(rawInterim) {
    const next = rawInterim.trim()
    const current = interimText.value.trim()

    if (interimDebounceTimer !== null) {
      clearTimeout(interimDebounceTimer)
      interimDebounceTimer = null
    }

    if (!next) {
      if (!current) return
      interimDebounceTimer = setTimeout(() => {
        interimText.value = ''
        interimDebounceTimer = null
      }, interimDebounceMs)
      return
    }

    const isCleanExtension =
      !current || next.toLowerCase().startsWith(current.toLowerCase())

    if (isCleanExtension) {
      interimText.value = next
      return
    }

    interimDebounceTimer = setTimeout(() => {
      interimText.value = next
      interimDebounceTimer = null
    }, interimDebounceMs)
  }

  function detachRecognition(instance) {
    if (!instance) return
    instance.onstart = null
    instance.onresult = null
    instance.onerror = null
    instance.onend = null
  }

  function scheduleRestart() {
    if (!userWantsListening || restartTimer !== null) return

    const isErrorBackoff =
      pendingRestartReason === 'network' ||
      pendingRestartReason === 'audio-capture' ||
      pendingRestartReason === 'error'

    const delayMs = isErrorBackoff
      ? Math.min(500 * Math.pow(2, Math.max(0, consecutiveErrors - 1)), 4000)
      : 150

    restartTimer = setTimeout(() => {
      restartTimer = null
      if (!userWantsListening) return
      restartCount.value += 1
      pendingRestartReason = 'normal'
      launchRecognitionInstance()
    }, delayMs)
  }

  function launchRecognitionInstance() {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      isSupported.value = false
      status.value = 'unsupported'
      errorMessage.value = 'Web Speech API tidak tersedia di browser ini.'
      userWantsListening = false
      isListening.value = false
      return false
    }

    isSupported.value = true

    if (recognition) {
      detachRecognition(recognition)
      try {
        recognition.abort()
      } catch {
        // Ignore cleanup errors on stale instances
      }
      recognition = null
    }

    committedResultIndices = new Set()
    consumedWordCountByIndex = new Map()
    latestResultWordCounts = []

    const instance = new Ctor()
    instance.lang = unref(lang) || 'id-ID'
    instance.continuous = true
    instance.interimResults = true
    instance.maxAlternatives = 1

    instance.onstart = () => {
      isEngineActive.value = true
      consecutiveErrors = 0
      pendingRestartReason = 'normal'
      status.value = 'listening'
      errorMessage.value = ''
    }

    instance.onresult = (event) => {
      const now = Date.now()
      consecutiveErrors = 0
      if (status.value !== 'listening') {
        status.value = 'listening'
        errorMessage.value = ''
      }

      // First inspect incoming raw word counts to see if new speech arrived after a pause
      const currentCounts = []
      let totalIncomingWords = 0
      let totalConsumedWords = 0

      for (let i = 0; i < event.results.length; i += 1) {
        const rawSeg = event.results[i]?.[0]?.transcript?.trim() ?? ''
        const words = splitWords(rawSeg)
        currentCounts[i] = words.length
        totalIncomingWords += words.length
        totalConsumedWords += Math.min(words.length, consumedWordCountByIndex.get(i) || 0)
      }

      const hasUnconsumedWords = totalIncomingWords > totalConsumedWords
      const silenceElapsed =
        lastWordActivityAt > 0 && now - lastWordActivityAt >= pauseResetMs

      // If previous utterance finished (or user paused speaking) and brand-new words arrive,
      // consume old history so the new utterance starts cleanly from zero (1/maxWords).
      if (hasUnconsumedWords && (shouldResetOnNextSpeech || silenceElapsed)) {
        // Check if this event actually adds new words compared to the last snapshot
        const previewRemaining = []
        for (let i = 0; i < event.results.length; i += 1) {
          const rawSeg = event.results[i]?.[0]?.transcript?.trim() ?? ''
          const words = splitWords(rawSeg)
          const skip = consumedWordCountByIndex.get(i) || 0
          if (words.length > skip) {
            previewRemaining.push(words.slice(skip).join(' '))
          }
        }
        const currentRemainingStr = previewRemaining.join(' ').trim()

        if (
          currentRemainingStr &&
          currentRemainingStr.toLowerCase() !== lastActiveTranscriptSnapshot.toLowerCase()
        ) {
          markCurrentResultsConsumed()
          if (interimDebounceTimer !== null) {
            clearTimeout(interimDebounceTimer)
            interimDebounceTimer = null
          }
          committedText.value = ''
          interimText.value = ''
          shouldResetOnNextSpeech = false
        }
      }

      latestResultWordCounts = currentCounts

      const newlyCommitted = []
      const interimParts = []

      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i]
        const rawSegment = result?.[0]?.transcript?.trim() ?? ''
        if (!rawSegment) continue

        const words = splitWords(rawSegment)
        const skipCount = consumedWordCountByIndex.get(i) || 0
        const activeWords = skipCount > 0 ? words.slice(skipCount) : words
        const segment = activeWords.join(' ').trim()

        if (!segment) {
          if (result.isFinal) {
            committedResultIndices.add(i)
          }
          continue
        }

        if (result.isFinal) {
          if (!committedResultIndices.has(i)) {
            committedResultIndices.add(i)
            newlyCommitted.push(segment)
          }
        } else {
          interimParts.push(segment)
        }
      }

      if (newlyCommitted.length > 0) {
        if (interimDebounceTimer !== null) {
          clearTimeout(interimDebounceTimer)
          interimDebounceTimer = null
        }
        appendCommittedSegment(newlyCommitted.join(' '))
        if (interimParts.length === 0) {
          interimText.value = ''
          // Utterance was finalized by speech engine (end of phrase pause)
          shouldResetOnNextSpeech = true
        }
      }

      if (interimParts.length > 0) {
        updateInterimSmoothly(interimParts.join(' '))
      } else if (newlyCommitted.length === 0) {
        updateInterimSmoothly('')
      }

      const activeCombined = [committedText.value.trim(), interimParts.join(' ').trim()]
        .filter(Boolean)
        .join(' ')
        .trim()

      if (activeCombined && activeCombined !== lastActiveTranscriptSnapshot) {
        lastWordActivityAt = now
        lastActiveTranscriptSnapshot = activeCombined
      }
    }

    instance.onerror = (event) => {
      const code = event?.error || 'unknown'
      lastErrorCode.value = code

      if (code === 'not-allowed' || code === 'service-not-allowed') {
        userWantsListening = false
        isListening.value = false
        status.value = 'error'
        errorMessage.value = 'Akses mikrofon ditolak. Izinkan penggunaan mikrofon di browser atau OBS.'
        return
      }

      if (code === 'no-speech') {
        pendingRestartReason = 'no-speech'
        shouldResetOnNextSpeech = true
        if (userWantsListening) {
          status.value = 'listening'
        }
        return
      }

      if (code === 'aborted') {
        pendingRestartReason = 'normal'
        return
      }

      consecutiveErrors += 1

      if (code === 'network') {
        pendingRestartReason = 'network'
        status.value = 'reconnecting'
        errorMessage.value = 'Gangguan jaringan Speech API, menyambung ulang...'
        return
      }

      if (code === 'audio-capture') {
        pendingRestartReason = 'audio-capture'
        if (consecutiveErrors >= MAX_FATAL_RETRIES) {
          userWantsListening = false
          isListening.value = false
          status.value = 'error'
          errorMessage.value = 'Mikrofon tidak ditemukan atau sedang dipakai aplikasi lain.'
        } else {
          status.value = 'reconnecting'
          errorMessage.value = 'Menghubungkan ulang mikrofon...'
        }
        return
      }

      pendingRestartReason = 'error'
      if (consecutiveErrors >= MAX_FATAL_RETRIES) {
        userWantsListening = false
        isListening.value = false
        status.value = 'error'
        errorMessage.value = `Speech recognition berhenti (${code}).`
      } else if (userWantsListening) {
        status.value = 'reconnecting'
        errorMessage.value = `Menyambung ulang (${code})...`
      }
    }

    instance.onend = () => {
      isEngineActive.value = false
      detachRecognition(instance)
      if (recognition === instance) {
        recognition = null
      }

      promoteInterimToCommitted()
      if (committedText.value.trim()) {
        shouldResetOnNextSpeech = true
      }

      if (userWantsListening) {
        scheduleRestart()
      } else if (status.value !== 'error' && status.value !== 'unsupported') {
        status.value = 'idle'
      }
    }

    recognition = instance

    try {
      instance.start()
      return true
    } catch (err) {
      isEngineActive.value = false
      if (err?.name === 'NotAllowedError') {
        userWantsListening = false
        isListening.value = false
        status.value = 'error'
        errorMessage.value = 'Akses mikrofon ditolak.'
        return false
      }
      consecutiveErrors += 1
      pendingRestartReason = 'error'
      if (userWantsListening && consecutiveErrors < MAX_FATAL_RETRIES) {
        status.value = 'reconnecting'
        scheduleRestart()
      } else {
        userWantsListening = false
        isListening.value = false
        status.value = 'error'
        errorMessage.value = 'Gagal memulai Speech Recognition.'
      }
      return false
    }
  }

  function start() {
    const Ctor = getSpeechRecognitionCtor()
    isSupported.value = Boolean(Ctor)
    if (!Ctor) {
      status.value = 'unsupported'
      errorMessage.value = 'Browser tidak mendukung Web Speech API. Gunakan Chrome/Edge/OBS.'
      return false
    }

    if (userWantsListening && isEngineActive.value) {
      return true
    }

    clearTimers()
    userWantsListening = true
    isListening.value = true
    consecutiveErrors = 0
    pendingRestartReason = 'normal'
    errorMessage.value = ''
    lastErrorCode.value = ''

    return launchRecognitionInstance()
  }

  function stop() {
    userWantsListening = false
    isListening.value = false
    clearTimers()
    promoteInterimToCommitted()

    if (recognition) {
      const currentInstance = recognition
      detachRecognition(currentInstance)
      recognition = null
      try {
        currentInstance.stop()
      } catch {
        try {
          currentInstance.abort()
        } catch {
          // Ignore stop/abort errors when already stopped
        }
      }
    }

    isEngineActive.value = false
    if (status.value !== 'unsupported') {
      status.value = 'idle'
    }
  }

  function toggle() {
    if (isListening.value) {
      stop()
      return false
    }
    return start()
  }

  function clearTranscript() {
    if (interimDebounceTimer !== null) {
      clearTimeout(interimDebounceTimer)
      interimDebounceTimer = null
    }
    // Consume all words currently in the active SpeechRecognition session so they never resurrect
    markCurrentResultsConsumed()
    committedText.value = ''
    interimText.value = ''
    lastActiveTranscriptSnapshot = ''
    shouldResetOnNextSpeech = false
  }

  watch(
    () => unref(lang),
    (nextLang, prevLang) => {
      if (nextLang && nextLang !== prevLang && userWantsListening) {
        clearTimers()
        launchRecognitionInstance()
      }
    },
  )

  onUnmounted(() => {
    stop()
  })

  return {
    isSupported,
    isListening,
    isEngineActive,
    status,
    errorMessage,
    lastErrorCode,
    committedText,
    interimText,
    transcript,
    restartCount,
    start,
    stop,
    toggle,
    clearTranscript,
  }
}
