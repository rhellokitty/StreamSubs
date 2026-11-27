<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import DictionaryDrawer from './components/DictionaryDrawer.vue'
import MicEnginePanel from './components/MicEnginePanel.vue'
import OutputPanel from './components/OutputPanel.vue'
import StudioPreview from './components/StudioPreview.vue'
import StylePanel from './components/StylePanel.vue'
import SubtitleDisplay from './components/SubtitleDisplay.vue'
import TypographyPanel from './components/TypographyPanel.vue'
import { generateRoomId, useRoomSync } from './composables/useRoomSync.js'
import { useSessionRecorder } from './composables/useSessionRecorder.js'
import { useSpeechRecognition } from './composables/useSpeechRecognition.js'
import { useTranslator } from './composables/useTranslator.js'
import { useWakeLock } from './composables/useWakeLock.js'
import {
  applyDictionary,
  BACKGROUND_MODES,
  chunkWordsFromZero,
  DEFAULT_DICTIONARY,
  normalizeDictionaryList,
  STORAGE_KEYS,
} from './utils/dictionary.js'
import {
  createDefaultStudioSettings,
  decodeOverlayPayload,
  encodeOverlayPayload,
  normalizeStudioSettings,
  QUICK_PRESETS,
  ROOM_ID_STORAGE_KEY,
  STUDIO_STORAGE_KEY,
} from './utils/studioConfig.js'

const HOVER_IDLE_MS = 2800
const DEMO_SCRIPT = [
  'Chrome',
  'karena',
  'lebih',
  'efektif',
  'dan',
  'lebih',
  'responsif',
  'pakai',
  'larapel',
  'di',
  'live',
  'stream',
]

function detectOverlayMode() {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  return (
    window.location.pathname.endsWith('/overlay') ||
    params.get('overlay') === '1' ||
    params.get('mode') === 'overlay'
  )
}

function getInitialRoomId() {
  if (typeof window === 'undefined') return generateRoomId()
  const params = new URLSearchParams(window.location.search)
  const urlRoom = params.get('room')?.trim()
  if (urlRoom) return urlRoom
  const stored = localStorage.getItem(ROOM_ID_STORAGE_KEY)?.trim()
  return stored || generateRoomId()
}

const isOverlayMode = ref(detectOverlayMode())
const roomId = ref(getInitialRoomId())
const studioSettings = ref(createDefaultStudioSettings())
const dictionary = ref([])
const backgroundMode = ref(BACKGROUND_MODES.TRANSPARENT)
const isStorageLoaded = ref(false)

const alphaGrid = ref(true)
const isDictionaryOpen = ref(false)
const isDemoRunning = ref(false)
const demoText = ref('')
const manualPreviewText = ref('')
const outputNotice = ref('')
const isExiting = ref(false)

// Overlay hover & remote sync mirror state
const isCursorActive = ref(true)
const remoteWords = ref([])
const remoteListening = ref(false)

let inactivityTimer = null
let demoTimer = null
let autoClearTimer = null
let exitPhaseTimer = null
let demoWordIndex = 0

const {
  isSupported,
  isListening,
  status,
  errorMessage,
  committedText,
  transcript,
  start,
  stop,
  clearTranscript,
} = useSpeechRecognition({
  lang: computed(() => studioSettings.value.lang),
})

const { isActive: isWakeLockActive } = useWakeLock(
  computed(() => studioSettings.value.antiSleep),
)

const recorder = useSessionRecorder()

const rawSourceText = computed(() => {
  if (isDemoRunning.value) return demoText.value
  if (transcript.value) return transcript.value
  return manualPreviewText.value
})

const correctedSourceText = computed(() =>
  applyDictionary(rawSourceText.value, dictionary.value),
)

const { translatedText } = useTranslator({
  sourceText: correctedSourceText,
  enabled: computed(() => studioSettings.value.autoTranslate),
  sourceLang: computed(() => studioSettings.value.lang),
  targetLang: computed(() => studioSettings.value.translateTarget),
})

const finalDisplayText = computed(() => {
  if (studioSettings.value.autoTranslate && translatedText.value) {
    return translatedText.value
  }
  return correctedSourceText.value
})

const localWordsArray = computed(() =>
  chunkWordsFromZero(finalDisplayText.value, studioSettings.value.maxWords),
)

const wordsArray = computed(() => {
  if (isOverlayMode.value && localWordsArray.value.length === 0) {
    return remoteWords.value.slice(-studioSettings.value.maxWords)
  }
  return localWordsArray.value
})

const isLiveOnAir = computed(
  () => isListening.value || isDemoRunning.value || remoteListening.value,
)

function buildOverlayLink(targetBackgroundMode = backgroundMode.value, forceHttps = false) {
  if (typeof window === 'undefined') return '?overlay=1'
  const cfg = encodeOverlayPayload(
    studioSettings.value,
    targetBackgroundMode,
    dictionary.value,
  )
  const url = new URL(window.location.href)
  url.search = ''
  url.searchParams.set('overlay', '1')
  url.searchParams.set('room', roomId.value)
  url.searchParams.set('cfg', cfg)

  if (forceHttps && url.protocol === 'http:' && url.hostname !== 'localhost') {
    url.protocol = 'https:'
  }
  return url.toString()
}

const overlayUrl = computed(() => buildOverlayLink(backgroundMode.value))

const overlayPositionClass = computed(() => {
  if (studioSettings.value.position === 'top') return 'justify-start pt-10'
  if (studioSettings.value.position === 'center') return 'justify-center'
  return 'justify-end pb-12 sm:pb-16'
})

const overlayBackgroundStyle = computed(() => ({
  backgroundColor:
    backgroundMode.value === BACKGROUND_MODES.CHROMA ? '#00FF00' : 'transparent',
}))

const showOverlayDock = computed(
  () => isOverlayMode.value && (isCursorActive.value || isDictionaryOpen.value),
)

const { syncStatus, remoteOverlayConnected, publishState } = useRoomSync({
  roomId,
  isOverlayMode,
  onOverlayHello: () => {
    broadcastState()
  },
  onRemoteState: (data) => {
    if (Array.isArray(data.words)) remoteWords.value = data.words
    if (data.settings) studioSettings.value = normalizeStudioSettings(data.settings)
    if (data.backgroundMode) backgroundMode.value = data.backgroundMode
    remoteListening.value = Boolean(data.isListening)
    isExiting.value = Boolean(data.isExiting)
  },
})

function broadcastState() {
  if (isOverlayMode.value) return
  publishState({
    words: localWordsArray.value,
    settings: JSON.parse(JSON.stringify(studioSettings.value)),
    backgroundMode: backgroundMode.value,
    isListening: isListening.value || isDemoRunning.value,
    isExiting: isExiting.value,
  })
}

function clearAutoClearTimers() {
  if (autoClearTimer !== null) {
    clearTimeout(autoClearTimer)
    autoClearTimer = null
  }
  if (exitPhaseTimer !== null) {
    clearTimeout(exitPhaseTimer)
    exitPhaseTimer = null
  }
  isExiting.value = false
}

function resetAutoClearTimer() {
  clearAutoClearTimers()
  const seconds = Number(studioSettings.value.autoClearSeconds)
  if (!seconds || seconds <= 0 || isDemoRunning.value) return
  if (!rawSourceText.value.trim()) return

  const totalMs = Math.round(seconds * 1000)
  const exitLeadMs = Math.min(250, Math.floor(totalMs * 0.45))

  exitPhaseTimer = setTimeout(() => {
    isExiting.value = true
    exitPhaseTimer = null
  }, Math.max(20, totalMs - exitLeadMs))

  autoClearTimer = setTimeout(() => {
    isExiting.value = false
    clearTranscript()
    manualPreviewText.value = ''
    autoClearTimer = null
  }, totalMs)
}

function resetInactivityTimer() {
  if (inactivityTimer !== null) {
    clearTimeout(inactivityTimer)
  }
  inactivityTimer = setTimeout(() => {
    isCursorActive.value = false
    inactivityTimer = null
  }, HOVER_IDLE_MS)
}

function handleUserActivity() {
  if (!isOverlayMode.value) return
  isCursorActive.value = true
  resetInactivityTimer()
}

function handleViewportLeave() {
  if (!isOverlayMode.value) return
  if (inactivityTimer !== null) {
    clearTimeout(inactivityTimer)
    inactivityTimer = null
  }
  if (!isDictionaryOpen.value) {
    isCursorActive.value = false
  }
}

function handleKeyDown(event) {
  if (event.key === 'Escape' && isDictionaryOpen.value) {
    isDictionaryOpen.value = false
  }
  handleUserActivity()
}

function stopDemo() {
  if (demoTimer !== null) {
    clearInterval(demoTimer)
    demoTimer = null
  }
  isDemoRunning.value = false
  isExiting.value = false
  demoWordIndex = 0
}

function startDemo() {
  if (isListening.value) {
    stop()
  }
  stopDemo()
  clearAutoClearTimers()
  manualPreviewText.value = ''
  demoText.value = ''
  demoWordIndex = 0
  isDemoRunning.value = true

  let holdTicks = 0

  const stepDemo = () => {
    if (holdTicks > 0) {
      holdTicks -= 1
      if (holdTicks === 1) {
        isExiting.value = true
      } else if (holdTicks === 0) {
        isExiting.value = false
        demoText.value = ''
        if (demoWordIndex >= DEMO_SCRIPT.length) {
          demoWordIndex = 0
        }
      }
      return
    }

    const nextWord = DEMO_SCRIPT[demoWordIndex]
    demoText.value = demoText.value ? `${demoText.value} ${nextWord}` : nextWord
    demoWordIndex += 1

    const currentChunkLen = demoText.value.trim().split(/\s+/).filter(Boolean).length
    if (
      currentChunkLen >= studioSettings.value.maxWords ||
      demoWordIndex >= DEMO_SCRIPT.length
    ) {
      holdTicks = 2
    }
  }

  stepDemo()
  demoTimer = setInterval(stepDemo, 420)
}

function handleToggleDemo() {
  if (isDemoRunning.value) {
    stopDemo()
  } else {
    startDemo()
  }
}

function handleToggleMic() {
  if (isListening.value) {
    stop()
    return
  }
  if (isDemoRunning.value) {
    stopDemo()
    demoText.value = ''
  }
  manualPreviewText.value = ''
  start()
}

function handleClearSubtitle() {
  if (isDemoRunning.value) {
    stopDemo()
  }
  clearAutoClearTimers()
  demoText.value = ''
  manualPreviewText.value = ''
  remoteWords.value = []
  clearTranscript()
}

function handleSendTestText(text) {
  if (isDemoRunning.value) {
    stopDemo()
    demoText.value = ''
  }
  manualPreviewText.value = text
  if (recorder.isRecording.value) {
    recorder.recordPhrase(applyDictionary(text, dictionary.value))
  }
}

function handleUpdateSettings(patch) {
  studioSettings.value = normalizeStudioSettings({
    ...studioSettings.value,
    ...patch,
  })
}

function handleApplyPreset(presetId) {
  const preset = QUICK_PRESETS.find((item) => item.id === presetId)
  if (!preset) return
  studioSettings.value = normalizeStudioSettings({
    ...studioSettings.value,
    quickPreset: preset.id,
    ...preset.patch,
  })
}

function handleResetSettings() {
  studioSettings.value = createDefaultStudioSettings()
}

function handleSetBackground(mode) {
  if (mode === BACKGROUND_MODES.TRANSPARENT || mode === BACKGROUND_MODES.CHROMA) {
    backgroundMode.value = mode
  }
}

function handleRegenerateRoom() {
  roomId.value = generateRoomId()
  outputNotice.value = `Room ID diperbarui menjadi ${roomId.value}. Salin ulang URL overlay.`
  setTimeout(() => {
    outputNotice.value = ''
  }, 3500)
}

function handleAddDictionaryRule({ from, to }) {
  const cleanFrom = from.trim()
  const cleanTo = to.trim()
  if (!cleanFrom || !cleanTo) return

  const existingIdx = dictionary.value.findIndex(
    (entry) => entry.from.toLowerCase() === cleanFrom.toLowerCase(),
  )

  if (existingIdx !== -1) {
    dictionary.value = dictionary.value.map((entry, idx) =>
      idx === existingIdx ? { ...entry, from: cleanFrom, to: cleanTo } : entry,
    )
    return
  }

  dictionary.value = [
    ...dictionary.value,
    {
      id: `dict-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      from: cleanFrom,
      to: cleanTo,
    },
  ]
}

function handleRemoveDictionaryRule(id) {
  dictionary.value = dictionary.value.filter((entry) => entry.id !== id)
}

function handleMergeDictionaryPack(packEntries) {
  if (!Array.isArray(packEntries) || packEntries.length === 0) return
  const existingKeys = new Set(
    dictionary.value.map((entry) => entry.from.trim().toLowerCase()),
  )
  const additions = packEntries
    .filter((item) => item?.from && !existingKeys.has(item.from.trim().toLowerCase()))
    .map((item) => ({
      id: item.id || `dict-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      from: item.from.trim(),
      to: item.to.trim(),
    }))

  if (additions.length > 0) {
    dictionary.value = [...dictionary.value, ...additions]
  }
}

function handleClearDictionary() {
  dictionary.value = []
}

async function handleCopyOutputUrl(target) {
  const targetBg =
    target === 'tiktok-chroma'
      ? BACKGROUND_MODES.CHROMA
      : BACKGROUND_MODES.TRANSPARENT

  const finalUrl = buildOverlayLink(targetBg, target === 'tiktok-https')
  try {
    await navigator.clipboard?.writeText(finalUrl)
  } catch {
    // Clipboard might be restricted in non-HTTPS or headless environments
  }

  if (target === 'tiktok-https' && window.location.protocol === 'http:') {
    outputNotice.value = `URL Live Room (${roomId.value}) disalin. Deploy ke HTTPS agar diterima Tautan TikTok.`
  } else if (target === 'tiktok-chroma') {
    outputNotice.value = `URL TikTok Chroma (${roomId.value}) disalin ke clipboard.`
  } else {
    outputNotice.value = `URL Overlay ${target.toUpperCase()} (Room ${roomId.value}) disalin — siap sinkron dari Chrome!`
  }

  setTimeout(() => {
    outputNotice.value = ''
  }, 3800)
}

onMounted(() => {
  if (!isOverlayMode.value) {
    try {
      localStorage.setItem(ROOM_ID_STORAGE_KEY, roomId.value)
    } catch {
      // Ignore storage quota errors
    }
  }

  const savedBg = localStorage.getItem(STORAGE_KEYS.BACKGROUND_MODE)
  if (savedBg === BACKGROUND_MODES.TRANSPARENT || savedBg === BACKGROUND_MODES.CHROMA) {
    backgroundMode.value = savedBg
  }

  const savedDict = localStorage.getItem(STORAGE_KEYS.DICTIONARY)
  if (savedDict !== null) {
    try {
      dictionary.value = normalizeDictionaryList(JSON.parse(savedDict))
    } catch {
      dictionary.value = [...DEFAULT_DICTIONARY]
    }
  } else {
    dictionary.value = [...DEFAULT_DICTIONARY]
  }

  const savedStudio = localStorage.getItem(STUDIO_STORAGE_KEY)
  if (savedStudio !== null) {
    try {
      studioSettings.value = normalizeStudioSettings(JSON.parse(savedStudio))
    } catch {
      studioSettings.value = createDefaultStudioSettings()
    }
  }

  // Apply parameterized URL config if launched via OBS / Streamlabs / TikTok URL
  const params = new URLSearchParams(window.location.search)
  const urlRoom = params.get('room')?.trim()
  if (urlRoom) {
    roomId.value = urlRoom
  }
  const encodedCfg = params.get('cfg')
  if (encodedCfg) {
    const decoded = decodeOverlayPayload(encodedCfg)
    if (decoded?.settings) studioSettings.value = decoded.settings
    if (decoded?.backgroundMode) backgroundMode.value = decoded.backgroundMode
    if (decoded?.dictionary) dictionary.value = normalizeDictionaryList(decoded.dictionary)
  }

  isStorageLoaded.value = true

  if (isOverlayMode.value) {
    resetInactivityTimer()
  }

  window.addEventListener('mousemove', handleUserActivity, { passive: true })
  window.addEventListener('mousedown', handleUserActivity, { passive: true })
  window.addEventListener('touchstart', handleUserActivity, { passive: true })
  window.addEventListener('keydown', handleKeyDown)
  document.addEventListener('mouseleave', handleViewportLeave)
})

onUnmounted(() => {
  if (inactivityTimer !== null) clearTimeout(inactivityTimer)
  clearAutoClearTimers()
  stopDemo()
  window.removeEventListener('mousemove', handleUserActivity)
  window.removeEventListener('mousedown', handleUserActivity)
  window.removeEventListener('touchstart', handleUserActivity)
  window.removeEventListener('keydown', handleKeyDown)
  document.removeEventListener('mouseleave', handleViewportLeave)
})

watch(
  roomId,
  (nextRoom) => {
    if (!isStorageLoaded.value || isOverlayMode.value || !nextRoom) return
    try {
      localStorage.setItem(ROOM_ID_STORAGE_KEY, nextRoom)
    } catch {
      // Ignore storage quota errors
    }
  },
)

watch(
  dictionary,
  (nextDictionary) => {
    if (!isStorageLoaded.value) return
    try {
      localStorage.setItem(STORAGE_KEYS.DICTIONARY, JSON.stringify(nextDictionary))
    } catch {
      // Ignore storage quota errors
    }
  },
  { deep: true },
)

watch(backgroundMode, (nextMode) => {
  if (!isStorageLoaded.value) return
  try {
    localStorage.setItem(STORAGE_KEYS.BACKGROUND_MODE, nextMode)
  } catch {
    // Ignore storage quota errors
  }
  broadcastState()
})

watch(
  studioSettings,
  (nextSettings) => {
    if (!isStorageLoaded.value) return
    try {
      localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(nextSettings))
    } catch {
      // Ignore storage quota errors
    }
    broadcastState()
  },
  { deep: true },
)

watch(committedText, (nextCommitted) => {
  if (recorder.isRecording.value && nextCommitted?.trim()) {
    recorder.recordPhrase(applyDictionary(nextCommitted, dictionary.value))
  }
})

watch([localWordsArray, isListening, isDemoRunning, isExiting], () => {
  broadcastState()
})

watch(rawSourceText, () => {
  resetAutoClearTimer()
})
</script>

<template>
  <!-- OVERLAY MODE (OBS / Streamlabs / TikTok Tautan & Capture) -->
  <main
    v-if="isOverlayMode"
    data-testid="stream-stage"
    class="relative w-screen h-screen flex flex-col overflow-hidden transition-colors duration-200"
    :class="[overlayPositionClass, showOverlayDock ? 'cursor-default' : 'cursor-none']"
    :style="overlayBackgroundStyle"
  >
    <!-- Hover-only Mini Overlay Controls -->
    <div
      data-testid="overlay-hover-dock"
      class="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-wrap items-center gap-2 rounded-2xl bg-zinc-950/90 border border-white/15 px-3 py-2 text-white shadow-2xl backdrop-blur-md transition-all duration-300"
      :class="
        showOverlayDock
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 -translate-y-3 pointer-events-none'
      "
    >
      <span
        class="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-zinc-200"
      >
        <span
          class="w-2 h-2 rounded-full"
          :class="syncStatus === 'connected' ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'"
        ></span>
        <span>{{ roomId }}</span>
      </span>

      <button
        type="button"
        data-testid="mic-toggle-btn"
        :disabled="!isSupported"
        class="rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer"
        :class="isListening ? 'bg-rose-500 text-white' : 'bg-[#39FF14] text-zinc-950'"
        @click="handleToggleMic"
      >
        {{ isListening ? 'Stop Mic' : 'Mulai Mic' }}
      </button>

      <button
        type="button"
        data-testid="bg-transparent-btn"
        class="rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
        :class="
          backgroundMode === BACKGROUND_MODES.TRANSPARENT
            ? 'bg-white text-zinc-950'
            : 'bg-white/10 text-zinc-200'
        "
        @click="handleSetBackground(BACKGROUND_MODES.TRANSPARENT)"
      >
        Transparan
      </button>

      <button
        type="button"
        data-testid="bg-chroma-btn"
        class="rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
        :class="
          backgroundMode === BACKGROUND_MODES.CHROMA
            ? 'bg-[#00FF00] text-zinc-950'
            : 'bg-white/10 text-zinc-200'
        "
        @click="handleSetBackground(BACKGROUND_MODES.CHROMA)"
      >
        Chroma
      </button>

      <button
        type="button"
        data-testid="dictionary-toggle-btn"
        class="rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-white/10 text-zinc-100 cursor-pointer"
        @click="isDictionaryOpen = true"
      >
        Kamus ({{ dictionary.length }})
      </button>

      <button
        type="button"
        data-testid="exit-overlay-btn"
        class="rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-[#ff6b1a] text-white cursor-pointer"
        @click="isOverlayMode = false"
      >
        Studio
      </button>
    </div>

    <SubtitleDisplay
      :words-array="wordsArray"
      :settings="studioSettings"
      :is-exiting="isExiting"
    />

    <DictionaryDrawer
      :open="isDictionaryOpen"
      :dictionary="dictionary"
      @close="isDictionaryOpen = false"
      @add-word="handleAddDictionaryRule"
      @remove-word="handleRemoveDictionaryRule"
      @merge-pack="handleMergeDictionaryPack"
      @clear-all="handleClearDictionary"
    />
  </main>

  <!-- STUDIO DASHBOARD MODE -->
  <div
    v-else
    data-testid="studio-dashboard"
    class="min-h-screen w-full bg-[#0d0f13] text-zinc-100 flex flex-col"
  >
    <!-- Studio Header -->
    <header class="border-b border-white/10 bg-[#12141a]/95 backdrop-blur-md sticky top-0 z-30">
      <div class="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div
            class="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff8a3d] to-[#ff5500] flex items-center justify-center shadow-[0_0_20px_rgba(255,107,26,0.4)] shrink-0"
          >
            <svg class="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2c.7 3.2-1.2 5.4-2.8 7.2C7.8 10.8 7 12.2 7 14a5 5 0 0 0 10 0c0-2.6-1.7-4.8-3.2-6.6-.4-.5-.8-1-1.1-1.6-.2-.5-.4-1.8-.7-3.8Z" />
            </svg>
          </div>

          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-sm sm:text-base font-extrabold tracking-tight text-white">
                Kinetic Subtitle Studio
              </h1>
              <span
                class="rounded-full bg-[#ff6b1a]/15 border border-[#ff6b1a]/40 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#ff8d4d]"
              >
                OBS • STREAMLABS • TIKTOK
              </span>
            </div>
            <p class="text-[11px] text-zinc-400">
              Anti-Sleep • Low-Latency • Auto-Translate • Session Recorder
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <span
            data-testid="header-sync-badge"
            class="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 border border-emerald-400/35 px-3 py-1 text-xs font-bold text-emerald-300"
            title="Live Room Sync menghubungkan Chrome ke Tautan TikTok / OBS"
          >
            <span
              class="w-2 h-2 rounded-full"
              :class="
                syncStatus === 'connected'
                  ? 'bg-emerald-400'
                  : syncStatus === 'offline'
                    ? 'bg-rose-400'
                    : 'bg-amber-400 animate-pulse'
              "
            ></span>
            <span>{{ syncStatus === 'connected' ? `Sync: ${roomId}` : 'Connecting Sync...' }}</span>
          </span>

          <span
            class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border"
            :class="
              isLiveOnAir
                ? 'bg-rose-500/15 border-rose-400/45 text-rose-200'
                : 'bg-white/5 border-white/10 text-zinc-300'
            "
          >
            <span
              class="w-2 h-2 rounded-full"
              :class="isLiveOnAir ? 'bg-rose-500 animate-pulse' : 'bg-zinc-500'"
            ></span>
            <span>{{ isLiveOnAir ? 'On-Air' : 'Standby' }}</span>
          </span>

          <a
            :href="overlayUrl"
            target="_blank"
            rel="noopener"
            data-testid="open-overlay-link"
            class="inline-flex items-center gap-1.5 rounded-full bg-white/8 hover:bg-[#ff6b1a] border border-white/15 hover:border-[#ff6b1a] px-3 py-1 text-xs font-bold text-zinc-100 transition-colors"
          >
            <span>/overlay</span>
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
        </div>
      </div>
    </header>

    <!-- Main Studio Grid -->
    <main class="flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-4 lg:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <!-- Left 8 Columns: Preview + Style + Typography -->
      <div class="lg:col-span-8 flex flex-col gap-4">
        <StudioPreview
          :words-array="wordsArray"
          :settings="studioSettings"
          :background-mode="backgroundMode"
          :alpha-grid="alphaGrid"
          :is-exiting="isExiting"
          @toggle-alpha-grid="alphaGrid = !alphaGrid"
          @set-background="handleSetBackground"
        />

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <StylePanel
            :settings="studioSettings"
            @update-settings="handleUpdateSettings"
            @apply-preset="handleApplyPreset"
            @reset-settings="handleResetSettings"
          />

          <TypographyPanel
            :settings="studioSettings"
            @update-settings="handleUpdateSettings"
          />
        </div>
      </div>

      <!-- Right 4 Columns: Mic Engine + Color/Output -->
      <div class="lg:col-span-4 flex flex-col gap-4">
        <MicEnginePanel
          :settings="studioSettings"
          :is-listening="isListening"
          :is-supported="isSupported"
          :status="status"
          :error-message="errorMessage"
          :is-wake-lock-active="isWakeLockActive"
          :is-recording="recorder.isRecording.value"
          :recorded-count="recorder.segmentCount.value"
          :is-demo-running="isDemoRunning"
          :dictionary-count="dictionary.length"
          @toggle-mic="handleToggleMic"
          @toggle-rec="recorder.toggleRecording"
          @export-srt="recorder.exportSrt"
          @export-txt="recorder.exportTxt"
          @update-settings="handleUpdateSettings"
          @toggle-demo="handleToggleDemo"
          @clear-subtitle="handleClearSubtitle"
          @send-test-text="handleSendTestText"
          @open-dictionary="isDictionaryOpen = true"
        />

        <OutputPanel
          :settings="studioSettings"
          :room-id="roomId"
          :sync-status="syncStatus"
          :remote-overlay-connected="remoteOverlayConnected"
          @update-settings="handleUpdateSettings"
          @copy-output-url="handleCopyOutputUrl"
          @regenerate-room="handleRegenerateRoom"
        />

        <p
          v-if="outputNotice"
          data-testid="output-notice"
          class="rounded-xl bg-[#ff6b1a]/15 border border-[#ff6b1a]/40 px-3 py-2 text-xs font-medium text-[#ffad7d]"
        >
          {{ outputNotice }}
        </p>
      </div>
    </main>

    <DictionaryDrawer
      :open="isDictionaryOpen"
      :dictionary="dictionary"
      @close="isDictionaryOpen = false"
      @add-word="handleAddDictionaryRule"
      @remove-word="handleRemoveDictionaryRule"
      @merge-pack="handleMergeDictionaryPack"
      @clear-all="handleClearDictionary"
    />
  </div>
</template>
