<script setup>
import { ref } from 'vue'
import { LANGUAGE_OPTIONS } from '../utils/studioConfig.js'

const props = defineProps({
  settings: {
    type: Object,
    required: true,
  },
  isListening: {
    type: Boolean,
    default: false,
  },
  isSupported: {
    type: Boolean,
    default: true,
  },
  status: {
    type: String,
    default: 'idle',
  },
  errorMessage: {
    type: String,
    default: '',
  },
  isWakeLockActive: {
    type: Boolean,
    default: false,
  },
  isRecording: {
    type: Boolean,
    default: false,
  },
  recordedCount: {
    type: Number,
    default: 0,
  },
  isDemoRunning: {
    type: Boolean,
    default: false,
  },
  dictionaryCount: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits([
  'toggle-mic',
  'toggle-rec',
  'export-srt',
  'export-txt',
  'update-settings',
  'toggle-demo',
  'clear-subtitle',
  'send-test-text',
  'open-dictionary',
])

const manualText = ref('')

function updateField(key, value) {
  emit('update-settings', { [key]: value })
}

function handleSendTestText() {
  const clean = manualText.value.trim()
  if (!clean) return
  emit('send-test-text', clean)
  manualText.value = ''
}
</script>

<template>
  <section class="rounded-2xl bg-[#161920] border border-white/10 p-4 flex flex-col gap-3 shadow-xl">
    <!-- Top Header -->
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span
          class="w-2 h-2 rounded-full"
          :class="isListening ? 'bg-[#39FF14] animate-pulse' : 'bg-[#ff6b1a]'"
        ></span>
        <h2 class="text-xs font-extrabold tracking-wider uppercase text-zinc-100">MIC ENGINE</h2>
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          data-testid="anti-sleep-btn"
          class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold border transition-colors cursor-pointer"
          :class="
            settings.antiSleep
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
              : 'bg-white/5 border-white/10 text-zinc-400'
          "
          :title="isWakeLockActive ? 'Screen Wake Lock aktif' : 'Aktifkan Anti-Sleep'"
          @click="updateField('antiSleep', !settings.antiSleep)"
        >
          <span>Anti-Sleep</span>
        </button>

        <select
          data-testid="lang-select"
          :value="settings.lang"
          class="rounded-full bg-rose-500/15 border border-rose-400/35 px-2 py-0.5 text-[10px] font-bold text-rose-200 focus:outline-none cursor-pointer"
          @change="updateField('lang', $event.target.value)"
        >
          <option v-for="lang in LANGUAGE_OPTIONS" :key="lang.code" :value="lang.code" class="bg-zinc-900">
            {{ lang.label }}
          </option>
        </select>
      </div>
    </div>

    <!-- Primary Mic + REC Buttons -->
    <div class="flex items-center gap-2">
      <button
        type="button"
        data-testid="mic-toggle-btn"
        :disabled="!isSupported"
        class="flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-xs sm:text-sm font-black tracking-wide transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        :class="
          isListening
            ? 'bg-gradient-to-r from-[#ff7a29] to-[#ff5c1a] text-white shadow-[0_0_24px_rgba(255,107,26,0.5)]'
            : 'bg-[#ff6b1a] hover:bg-[#ff7d36] text-white shadow-[0_6px_20px_rgba(255,107,26,0.35)]'
        "
        @click="emit('toggle-mic')"
      >
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" x2="12" y1="19" y2="22" />
        </svg>
        <span>{{ isListening ? 'STOP MIC' : 'MULAI MIC' }}</span>
      </button>

      <button
        type="button"
        data-testid="rec-toggle-btn"
        class="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-extrabold border transition-all cursor-pointer"
        :class="
          isRecording
            ? 'bg-rose-500/20 border-rose-400 text-rose-200 shadow-[0_0_14px_rgba(244,63,94,0.35)]'
            : 'bg-[#0e1015] border-white/12 text-zinc-200 hover:bg-white/8'
        "
        @click="emit('toggle-rec')"
      >
        <span
          class="w-2 h-2 rounded-full"
          :class="isRecording ? 'bg-rose-500 animate-pulse' : 'bg-rose-500/75'"
        ></span>
        <span>REC</span>
      </button>
    </div>

    <div class="flex items-center justify-between text-[11px] text-zinc-400">
      <span>
        {{ isListening ? (status === 'reconnecting' ? 'Menyambung ulang...' : 'Live') : 'Standby' }} •
        {{ settings.maxWords }} kata/layar
      </span>
      <div v-if="recordedCount > 0" class="flex items-center gap-1.5">
        <span class="text-zinc-300 font-semibold">{{ recordedCount }} klip</span>
        <button
          type="button"
          data-testid="export-srt-btn"
          class="rounded bg-white/10 hover:bg-white/20 px-1.5 py-0.5 text-[10px] font-bold text-zinc-100 cursor-pointer"
          @click="emit('export-srt')"
        >
          .SRT
        </button>
        <button
          type="button"
          data-testid="export-txt-btn"
          class="rounded bg-white/10 hover:bg-white/20 px-1.5 py-0.5 text-[10px] font-bold text-zinc-100 cursor-pointer"
          @click="emit('export-txt')"
        >
          .TXT
        </button>
      </div>
    </div>

    <p
      v-if="errorMessage"
      data-testid="speech-error-banner"
      class="rounded-xl bg-rose-950/70 border border-rose-400/35 px-3 py-1.5 text-[11px] text-rose-200"
    >
      {{ errorMessage }}
    </p>

    <!-- Auto Translate -->
    <div class="rounded-xl bg-[#0e1015] border border-white/10 px-3 py-2 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="text-xs font-semibold text-zinc-200">Auto Translate</span>
        <select
          v-if="settings.autoTranslate"
          :value="settings.translateTarget"
          class="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200 focus:outline-none"
          @change="updateField('translateTarget', $event.target.value)"
        >
          <option value="en" class="bg-zinc-900">→ EN</option>
          <option value="id" class="bg-zinc-900">→ ID</option>
          <option value="ja" class="bg-zinc-900">→ JA</option>
        </select>
      </div>
      <button
        type="button"
        role="switch"
        :aria-checked="settings.autoTranslate"
        data-testid="auto-translate-toggle"
        class="w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer"
        :class="settings.autoTranslate ? 'bg-[#ff6b1a]' : 'bg-zinc-700'"
        @click="updateField('autoTranslate', !settings.autoTranslate)"
      >
        <span
          class="block w-4 h-4 rounded-full bg-white transition-transform"
          :class="settings.autoTranslate ? 'translate-x-5' : 'translate-x-0'"
        ></span>
      </button>
    </div>

    <!-- Auto-Clear Slider -->
    <div class="rounded-xl bg-[#0e1015] border border-white/10 px-3 py-2 flex flex-col gap-1.5">
      <div class="flex items-center justify-between text-xs">
        <span class="font-semibold text-zinc-200">Auto-Clear</span>
        <span class="font-bold text-[#ff8d4d] tabular-nums">
          {{ settings.autoClearSeconds > 0 ? `${settings.autoClearSeconds.toFixed(1)}s` : 'Off' }}
        </span>
      </div>
      <input
        data-testid="auto-clear-slider"
        type="range"
        min="0"
        max="5"
        step="0.1"
        :value="settings.autoClearSeconds"
        class="w-full accent-[#ff6b1a] cursor-pointer"
        @input="updateField('autoClearSeconds', Number($event.target.value))"
      />
    </div>

    <!-- Test Animasi, Bersihkan, Kamus -->
    <div class="grid grid-cols-3 gap-2">
      <button
        type="button"
        data-testid="demo-toggle-btn"
        class="rounded-xl py-2 px-2 text-xs font-semibold border transition-colors cursor-pointer"
        :class="
          isDemoRunning
            ? 'bg-[#ff6b1a]/20 border-[#ff6b1a] text-[#ff9357]'
            : 'bg-[#0e1015] border-white/12 text-zinc-200 hover:bg-white/8'
        "
        @click="emit('toggle-demo')"
      >
        {{ isDemoRunning ? 'Stop Tes' : 'Test Animasi' }}
      </button>

      <button
        type="button"
        data-testid="clear-subtitle-btn"
        class="rounded-xl py-2 px-2 text-xs font-semibold bg-[#0e1015] border border-white/12 text-zinc-200 hover:bg-white/8 transition-colors cursor-pointer"
        @click="emit('clear-subtitle')"
      >
        Bersihkan
      </button>

      <button
        type="button"
        data-testid="dictionary-toggle-btn"
        class="rounded-xl py-2 px-2 text-xs font-semibold bg-[#0e1015] border border-white/12 text-zinc-200 hover:bg-white/8 transition-colors cursor-pointer"
        @click="emit('open-dictionary')"
      >
        Kamus ({{ dictionaryCount }})
      </button>
    </div>

    <!-- Manual Test Text Input -->
    <form data-testid="manual-test-form" class="flex items-center gap-2" @submit.prevent="handleSendTestText">
      <input
        v-model="manualText"
        data-testid="manual-test-input"
        type="text"
        placeholder="Ketik teks tes..."
        class="flex-1 min-w-0 rounded-xl bg-[#0e1015] border border-white/12 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#ff6b1a]"
      />
      <button
        type="submit"
        data-testid="manual-test-send-btn"
        aria-label="Kirim teks tes"
        class="rounded-xl bg-white/10 hover:bg-[#ff6b1a] text-zinc-200 hover:text-white p-2 transition-colors cursor-pointer"
      >
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="22" y1="2" x2="11" y2="13" />
          <polygon points="22 2 15 22 11 13 2 9 22 2" />
        </svg>
      </button>
    </form>
  </section>
</template>
